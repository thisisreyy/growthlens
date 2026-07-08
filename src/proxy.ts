import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

/**
 * Redirects unauthenticated visitors away from protected areas.
 * This is a first line of defence only — every server action, route
 * handler and layout re-checks the session and resource ownership.
 */
const { auth } = NextAuth(authConfig);

export default auth;

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};
