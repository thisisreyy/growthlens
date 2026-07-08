import { withApi, parseBody, json } from "@/lib/api";
import { requireUser, requireOwnedProfile } from "@/lib/authz";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { enforceRateLimit } from "@/lib/rate-limit";
import { buildObjectKey, createSignedUploadUrl, publicUrlFor } from "@/lib/storage";
import { presignSchema } from "@/lib/validation";

/**
 * Signed direct-to-storage uploads. File type and size are allowlisted by
 * the schema (PNG/JPG/PDF/CSV, max 10 MB) and enforced again by the signed
 * PUT (content type + length are part of the signature).
 */
export const POST = withApi("/api/files/presign", async (req, ctx) => {
  const user = await requireUser();
  await enforceRateLimit("filePresign", user.id);
  const body = await parseBody(req, presignSchema);

  if (body.creatorProfileId) {
    await requireOwnedProfile(body.creatorProfileId, user.id);
  }

  const key = buildObjectKey({ userId: user.id, purpose: body.purpose, fileName: body.fileName });
  const uploadUrl = await createSignedUploadUrl({
    key,
    contentType: body.contentType,
    sizeBytes: body.sizeBytes,
  });

  const file = await db.fileObject.create({
    data: {
      userId: user.id,
      creatorProfileId: body.creatorProfileId,
      key,
      url: publicUrlFor(key) ?? `r2://${key}`,
      fileName: body.fileName,
      contentType: body.contentType,
      sizeBytes: body.sizeBytes,
      purpose: body.purpose,
    },
  });

  logger.info("Upload URL issued", {
    requestId: ctx.requestId,
    userId: user.id,
    fileId: file.id,
    purpose: body.purpose,
    route: "/api/files/presign",
  });
  return json({ fileId: file.id, key, uploadUrl, url: file.url }, 201);
});
