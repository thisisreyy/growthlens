import { hash } from "bcryptjs";
import { withApi, parseBody, json } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { enforceRateLimit } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validation";

export const POST = withApi("/api/auth/register", async (req, ctx) => {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  await enforceRateLimit("authRegister", ip);

  const body = await parseBody(req, registerSchema);
  const email = body.email.toLowerCase();

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError("VALIDATION_ERROR", "An account with this email already exists.", {
      status: 409,
    });
  }

  const passwordHash = await hash(body.password, 12);
  const user = await db.user.create({
    data: { email, passwordHash, name: body.name },
    select: { id: true, email: true },
  });

  logger.info("User signed up", { requestId: ctx.requestId, userId: user.id, route: "/api/auth/register" });
  trackEvent(user.id, "signed_up", {});

  return json({ id: user.id, email: user.email }, 201);
});
