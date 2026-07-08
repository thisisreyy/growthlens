import { withApi, json } from "@/lib/api";
import { requireUser, requireAuditAccess } from "@/lib/authz";

type Params = { auditId: string };

/** Lightweight polling endpoint for audit progress. */
export const GET = withApi<Params>("/api/audits/[auditId]/status", async (req, ctx) => {
  const user = await requireUser();
  const audit = await requireAuditAccess(ctx.params.auditId, user);
  return json({
    auditId: audit.id,
    status: audit.status,
    startedAt: audit.startedAt,
    completedAt: audit.completedAt,
    errorMessage: audit.status === "FAILED" ? audit.errorMessage : undefined,
  });
});
