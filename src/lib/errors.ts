import { NextResponse } from "next/server";
import { ZodError } from "zod";

export type ApiErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "PAYMENT_REQUIRED"
  | "IDEMPOTENCY_CONFLICT"
  | "AI_PROVIDER_ERROR"
  | "PDF_GENERATION_ERROR"
  | "FILE_UPLOAD_ERROR"
  | "INTERNAL_SERVER_ERROR";

const DEFAULT_STATUS: Record<ApiErrorCode, number> = {
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION_ERROR: 400,
  RATE_LIMITED: 429,
  PAYMENT_REQUIRED: 402,
  IDEMPOTENCY_CONFLICT: 409,
  AI_PROVIDER_ERROR: 502,
  PDF_GENERATION_ERROR: 500,
  FILE_UPLOAD_ERROR: 400,
  INTERNAL_SERVER_ERROR: 500,
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: ApiErrorCode, message: string, options?: { status?: number; details?: unknown }) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = options?.status ?? DEFAULT_STATUS[code];
    this.details = options?.details;
  }
}

export function errorBody(code: ApiErrorCode, message: string, requestId: string, details?: unknown) {
  return {
    error: { code, message, ...(details !== undefined ? { details } : {}) },
    requestId,
  };
}

/** Map any thrown value to the standard API error response shape. */
export function toErrorResponse(err: unknown, requestId: string): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json(errorBody(err.code, err.message, requestId, err.details), { status: err.status });
  }
  if (err instanceof ZodError) {
    return NextResponse.json(
      errorBody("VALIDATION_ERROR", "Invalid request.", requestId, err.flatten()),
      { status: 400 },
    );
  }
  return NextResponse.json(
    errorBody("INTERNAL_SERVER_ERROR", "Something went wrong. Please try again.", requestId),
    { status: 500 },
  );
}
