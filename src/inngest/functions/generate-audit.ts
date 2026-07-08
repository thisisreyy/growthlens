import * as Sentry from "@sentry/nextjs";
import type { Prisma } from "@prisma/client";
import { getAIProvider } from "@/lib/ai";
import { auditAiOutputSchema } from "@/lib/ai/types";
import { trackEvent } from "@/lib/analytics";
import { buildAuditInput, buildProjection, loadAuditData } from "@/lib/audit/engine";
import { mergeScores } from "@/lib/audit/metrics";
import { db } from "@/lib/db";
import { sendAuditCompleteEmail, sendAuditFailedEmail } from "@/lib/email";
import { isStorageConfigured } from "@/lib/env";
import { consumeAuditEntitlement, getAuditEntitlement, type AuditSource } from "@/lib/entitlements";
import { logger } from "@/lib/logger";
import { auditPdfFileName, renderAuditPdf } from "@/lib/pdf/audit-pdf";
import { publicUrlFor, uploadBuffer } from "@/lib/storage";
import { EVENTS, inngest } from "../client";

/**
 * audit.generate background job (build brief §20).
 * Steps are idempotent: Inngest retries a failed step without re-running
 * completed ones. Entitlement is consumed only after the report succeeds,
 * so failed audits never cost the user usage.
 */
export const generateAudit = inngest.createFunction(
  {
    id: "audit-generate",
    retries: 2,
    triggers: [{ event: EVENTS.auditGenerate }],
    onFailure: async ({ event, error }) => {
      const auditId = event.data.event.data.auditId as string;
      const audit = await db.auditReport.update({
        where: { id: auditId },
        data: { status: "FAILED", errorMessage: String(error.message ?? error).slice(0, 2000) },
        include: { user: true, creatorProfile: true },
      });
      logger.error("Audit generation failed", { auditId, userId: audit.userId, error: String(error) });
      Sentry.captureException(error, { tags: { job: "audit.generate" }, extra: { auditId, userId: audit.userId } });
      trackEvent(audit.userId, "audit_failed", { auditId });
      await sendAuditFailedEmail({ to: audit.user.email, creatorHandle: audit.creatorProfile.handle });
    },
  },
  async ({ event, step }) => {
    const auditId = event.data.auditId as string;

    const audit = await step.run("mark-processing", async () => {
      const found = await db.auditReport.findUnique({ where: { id: auditId } });
      if (!found) throw new Error(`Audit ${auditId} not found.`);
      if (found.status === "COMPLETED" || found.status === "CANCELLED") {
        return { ...found, skip: true };
      }
      const updated = await db.auditReport.update({
        where: { id: auditId },
        data: { status: "PROCESSING", startedAt: new Date(), errorMessage: null },
      });
      logger.info("Audit generation started", { auditId, userId: updated.userId, route: "job:audit.generate" });
      return { ...updated, skip: false };
    });
    if (audit.skip) return { auditId, skipped: true };

    // Re-check entitlement inside the job (brief §20 step 5).
    const entitlement = await step.run("check-entitlement", async () => {
      const decision = await getAuditEntitlement(audit.userId, audit.auditType);
      if (!decision.allowed) throw new Error(`Entitlement check failed: ${decision.reason}`);
      return decision;
    });

    const generated = await step.run("generate-report", async () => {
      const bundle = await loadAuditData(audit.creatorProfileId, audit.growthGoalId);
      const input = buildAuditInput(bundle, audit.auditType);
      const rawAiOutput = await getAIProvider().generateAudit(input);

      // Defence in depth: validate even if the provider claims structure.
      const ai = auditAiOutputSchema.parse(rawAiOutput);
      const scores = mergeScores(bundle.computed, ai.scores);
      const projection = buildProjection(bundle, ai.scenarioAssumptions);

      await db.auditReport.update({
        where: { id: auditId },
        data: {
          overallScore: scores.overall,
          contentConsistencyScore: scores.contentConsistency,
          engagementQualityScore: scores.engagementQuality,
          reelsPerformanceScore: scores.reelsPerformance,
          profileConversionScore: scores.profileConversion,
          nicheClarityScore: scores.nicheClarity,
          monetisationReadinessScore: scores.monetisationReadiness,
          executiveSummary: ai.executiveSummary,
          diagnosis: ai.diagnosis,
          strengths: ai.strengths,
          weaknesses: ai.weaknesses,
          bottlenecks: ai.bottlenecks as unknown as Prisma.InputJsonValue,
          contentPatterns: {
            top: ai.topContentPatterns,
            weak: ai.weakContentPatterns,
          } as Prisma.InputJsonValue,
          contentPillars: ai.recommendedContentPillars as unknown as Prisma.InputJsonValue,
          timelineProjection: (projection ?? undefined) as Prisma.InputJsonValue | undefined,
          actionPlan14Days: ai.actionPlan14Days as unknown as Prisma.InputJsonValue,
          contentExamples: ai.contentExamples as unknown as Prisma.InputJsonValue,
          aiStudioPrompts: ai.aiStudioPrompts as unknown as Prisma.InputJsonValue,
          computedMetrics: bundle.computed as Prisma.InputJsonValue,
          rawAiOutput: ai as unknown as Prisma.InputJsonValue,
        },
      });
      return { ai, projection };
    });

    await step.run("render-pdf", async () => {
      if (!isStorageConfigured()) {
        logger.warn("Object storage not configured; skipping PDF upload", { auditId });
        return;
      }
      const [current, profile] = await Promise.all([
        db.auditReport.findUniqueOrThrow({ where: { id: auditId } }),
        db.creatorProfile.findUniqueOrThrow({ where: { id: audit.creatorProfileId } }),
      ]);
      const generatedAt = new Date();
      const pdf = await renderAuditPdf({
        audit: current,
        profile,
        ai: generated.ai,
        projection: generated.projection,
        generatedAt,
      });
      const key = `audit_pdf/${audit.userId}/${auditId}/${auditPdfFileName(profile.handle, generatedAt)}`;
      await uploadBuffer({ key, body: pdf, contentType: "application/pdf" });
      await db.auditReport.update({
        where: { id: auditId },
        data: { pdfKey: key, pdfUrl: publicUrlFor(key) },
      });
      logger.info("Audit PDF generated", { auditId, key });
    });

    await step.run("finalise", async () => {
      const completed = await db.$transaction(async (tx) => {
        await consumeAuditEntitlement(tx, audit.userId, entitlement.source as AuditSource, {
          auditId,
          auditType: audit.auditType,
        });
        return tx.auditReport.update({
          where: { id: auditId },
          data: { status: "COMPLETED", completedAt: new Date() },
          include: { user: true, creatorProfile: true },
        });
      });
      trackEvent(audit.userId, "audit_completed", { auditId, auditType: audit.auditType });
      logger.info("Audit generation completed", { auditId, userId: audit.userId });
      await sendAuditCompleteEmail({
        to: completed.user.email,
        creatorHandle: completed.creatorProfile.handle,
        auditId,
      });
    });

    return { auditId, status: "COMPLETED" };
  },
);
