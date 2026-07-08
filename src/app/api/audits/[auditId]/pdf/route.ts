import { NextResponse } from "next/server";
import { withApi } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { requireUser, requireAuditAccess } from "@/lib/authz";
import { ApiError } from "@/lib/errors";
import { createSignedDownloadUrl } from "@/lib/storage";

type Params = { auditId: string };

/** Redirects to a short-lived signed URL for the stored audit PDF. */
export const GET = withApi<Params>("/api/audits/[auditId]/pdf", async (req, ctx) => {
  const user = await requireUser();
  const audit = await requireAuditAccess(ctx.params.auditId, user);
  if (!audit.pdfKey) {
    throw new ApiError("NOT_FOUND", "No PDF has been generated for this audit.");
  }
  const url = await createSignedDownloadUrl(audit.pdfKey);
  trackEvent(user.id, "pdf_downloaded", { auditId: audit.id });
  return NextResponse.redirect(url, 302);
});
