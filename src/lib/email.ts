import { Resend } from "resend";
import { env, isResendConfigured } from "./env";
import { logger } from "./logger";

let resend: Resend | null = null;

function getClient(): Resend | null {
  if (!isResendConfigured()) return null;
  resend ??= new Resend(env.resendApiKey!);
  return resend;
}

export async function sendAuditCompleteEmail(opts: {
  to: string;
  creatorHandle: string;
  auditId: string;
}): Promise<void> {
  const client = getClient();
  if (!client) {
    logger.info("Email skipped (Resend not configured)", { template: "audit_complete" });
    return;
  }
  const url = `${env.appUrl}/dashboard/audits/${opts.auditId}`;
  try {
    await client.emails.send({
      from: env.emailFrom,
      to: opts.to,
      subject: `Your GrowthLens audit for @${opts.creatorHandle} is ready`,
      html: [
        `<p>Your Instagram growth audit for <strong>@${opts.creatorHandle}</strong> has finished processing.</p>`,
        `<p><a href="${url}">View your audit report</a></p>`,
        `<p style="color:#667">GrowthLens provides analytics, estimates and content recommendations. It does not guarantee follower growth, revenue, brand deals, platform reach, or account performance.</p>`,
      ].join("\n"),
    });
  } catch (e) {
    logger.warn("Failed to send audit complete email", { error: String(e) });
  }
}

export async function sendAuditFailedEmail(opts: { to: string; creatorHandle: string }): Promise<void> {
  const client = getClient();
  if (!client) return;
  try {
    await client.emails.send({
      from: env.emailFrom,
      to: opts.to,
      subject: `Your GrowthLens audit for @${opts.creatorHandle} needs another try`,
      html: [
        `<p>Something went wrong while generating your audit for <strong>@${opts.creatorHandle}</strong>.</p>`,
        `<p>Your usage was not charged. Please retry from your dashboard - if it keeps failing, reply to this email and we will take a look.</p>`,
      ].join("\n"),
    });
  } catch (e) {
    logger.warn("Failed to send audit failed email", { error: String(e) });
  }
}
