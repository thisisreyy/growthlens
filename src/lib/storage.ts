import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env, isStorageConfigured } from "./env";
import { ApiError } from "./errors";

/**
 * Object storage on any S3-compatible backend (Cloudflare R2 by default).
 * All access is via short-lived signed URLs; nothing is public unless the
 * bucket is deliberately fronted by a CDN via R2_PUBLIC_URL.
 */

export const ALLOWED_UPLOAD_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "application/pdf": "pdf",
  "text/csv": "csv",
};

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export type FilePurpose = "PROFILE_SCREENSHOT" | "INSIGHTS_SCREENSHOT" | "POST_SCREENSHOT" | "AUDIT_PDF";

let client: S3Client | null = null;

function getClient(): S3Client {
  if (!isStorageConfigured()) {
    throw new ApiError("FILE_UPLOAD_ERROR", "File storage is not configured.", { status: 503 });
  }
  client ??= new S3Client({
    region: "auto",
    endpoint: env.r2Endpoint!,
    credentials: {
      accessKeyId: env.r2AccessKeyId!,
      secretAccessKey: env.r2SecretAccessKey!,
    },
  });
  return client;
}

export function buildObjectKey(opts: {
  userId: string;
  purpose: FilePurpose;
  fileName: string;
}): string {
  const safeName = opts.fileName.toLowerCase().replace(/[^a-z0-9._-]/g, "-").slice(0, 80);
  return `${opts.purpose.toLowerCase()}/${opts.userId}/${crypto.randomUUID()}-${safeName}`;
}

export async function createSignedUploadUrl(opts: {
  key: string;
  contentType: string;
  sizeBytes: number;
}): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: env.r2BucketName!,
    Key: opts.key,
    ContentType: opts.contentType,
    ContentLength: opts.sizeBytes,
  });
  return getSignedUrl(getClient(), command, { expiresIn: 10 * 60 });
}

export async function createSignedDownloadUrl(key: string, expiresInSeconds = 60 * 15): Promise<string> {
  const command = new GetObjectCommand({ Bucket: env.r2BucketName!, Key: key });
  return getSignedUrl(getClient(), command, { expiresIn: expiresInSeconds });
}

export async function uploadBuffer(opts: {
  key: string;
  body: Buffer;
  contentType: string;
}): Promise<void> {
  await getClient().send(
    new PutObjectCommand({
      Bucket: env.r2BucketName!,
      Key: opts.key,
      Body: opts.body,
      ContentType: opts.contentType,
    }),
  );
}

export function publicUrlFor(key: string): string | null {
  return env.r2PublicUrl ? `${env.r2PublicUrl.replace(/\/$/, "")}/${key}` : null;
}
