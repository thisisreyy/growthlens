import { auth } from "./auth";
import { db } from "./db";
import { ApiError } from "./errors";

/**
 * Session and ownership guards. Every data access must go through an
 * ownership check - client-supplied user IDs are never trusted.
 */

export type SessionUser = { id: string; email: string; role: "USER" | "ADMIN" };

export async function requireUser(): Promise<SessionUser> {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    throw new ApiError("UNAUTHENTICATED", "You must be signed in.");
  }
  return { id: session.user.id, email: session.user.email, role: session.user.role ?? "USER" };
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") {
    throw new ApiError("FORBIDDEN", "Admin access required.");
  }
  return user;
}

/** Load a creator profile the user owns, or throw NOT_FOUND. */
export async function requireOwnedProfile(profileId: string, userId: string) {
  const profile = await db.creatorProfile.findFirst({
    where: { id: profileId, userId },
  });
  if (!profile) {
    // NOT_FOUND (not FORBIDDEN) so we don't leak which IDs exist.
    throw new ApiError("NOT_FOUND", "Creator profile not found.");
  }
  return profile;
}

export async function requireOwnedPost(postId: string, userId: string) {
  const post = await db.contentPerformance.findFirst({
    where: { id: postId, creatorProfile: { userId } },
  });
  if (!post) throw new ApiError("NOT_FOUND", "Post not found.");
  return post;
}

export async function requireOwnedGoal(goalId: string, userId: string) {
  const goal = await db.growthGoal.findFirst({
    where: { id: goalId, creatorProfile: { userId } },
  });
  if (!goal) throw new ApiError("NOT_FOUND", "Goal not found.");
  return goal;
}

/** Audits are visible to their owner and to admins. */
export async function requireAuditAccess(auditId: string, user: SessionUser) {
  const audit = await db.auditReport.findFirst({
    where: user.role === "ADMIN" ? { id: auditId } : { id: auditId, userId: user.id },
  });
  if (!audit) throw new ApiError("NOT_FOUND", "Audit not found.");
  return audit;
}
