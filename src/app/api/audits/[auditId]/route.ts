import { withApi, json } from "@/lib/api";
import { requireUser, requireAuditAccess } from "@/lib/authz";

type Params = { auditId: string };

export const GET = withApi<Params>("/api/audits/[auditId]", async (req, ctx) => {
  const user = await requireUser();
  const audit = await requireAuditAccess(ctx.params.auditId, user);
  return json({ audit });
});
