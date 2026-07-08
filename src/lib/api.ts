import { NextRequest, NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { ZodError, type ZodType } from "zod";
import { ApiError, toErrorResponse } from "./errors";
import { logger, newRequestId } from "./logger";

/**
 * Route handler wrapper: assigns a request ID, logs, converts thrown
 * errors into the standard error envelope and reports unexpected ones
 * to Sentry.
 */

export type ApiContext<P = undefined> = {
  requestId: string;
  params: P;
};

type RouteHandler<P> = (req: NextRequest, ctx: ApiContext<P>) => Promise<NextResponse>;

export function withApi<P = undefined>(route: string, handler: RouteHandler<P>) {
  return async (req: NextRequest, routeCtx?: { params: Promise<unknown> }): Promise<NextResponse> => {
    const requestId = newRequestId();
    try {
      const params = routeCtx?.params ? ((await routeCtx.params) as P) : (undefined as P);
      const res = await handler(req, { requestId, params });
      res.headers.set("x-request-id", requestId);
      return res;
    } catch (err) {
      if (err instanceof ApiError) {
        logger.info("Request rejected", { requestId, route, code: err.code, message: err.message });
      } else if (err instanceof ZodError) {
        logger.info("Request validation failed", { requestId, route });
      } else {
        logger.error("Unhandled API error", { requestId, route, error: String(err) });
        Sentry.captureException(err, { tags: { route }, extra: { requestId } });
      }
      const res = toErrorResponse(err, requestId);
      res.headers.set("x-request-id", requestId);
      return res;
    }
  };
}

/** Parse and validate a JSON body against a schema. */
export async function parseBody<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new ApiError("VALIDATION_ERROR", "Request body must be valid JSON.");
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    throw new ApiError("VALIDATION_ERROR", "Invalid request.", {
      details: result.error.flatten(),
    });
  }
  return result.data;
}

export function json(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status });
}
