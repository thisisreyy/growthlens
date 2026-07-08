import { describe, expect, it } from "vitest";
import { ApiError } from "../errors";
import {
  hashRequest,
  withIdempotency,
  UniqueKeyViolation,
  type IdempotencyRecord,
  type IdempotencyStore,
} from "../idempotency";

function makeStore(): IdempotencyStore & { rows: Map<string, IdempotencyRecord> } {
  const rows = new Map<string, IdempotencyRecord>();
  return {
    rows,
    async findByKey(key) {
      return rows.get(key) ?? null;
    },
    async create(data) {
      if (rows.has(data.key)) throw new UniqueKeyViolation();
      rows.set(data.key, {
        key: data.key,
        scope: data.scope,
        requestHash: data.requestHash,
        responseBody: null,
        statusCode: null,
        lockedUntil: data.lockedUntil,
      });
    },
    async saveResponse(key, statusCode, responseBody) {
      const row = rows.get(key)!;
      rows.set(key, { ...row, statusCode, responseBody, lockedUntil: null });
    },
    async relock(key, lockedUntil) {
      const row = rows.get(key)!;
      rows.set(key, { ...row, lockedUntil });
    },
    async remove(key) {
      rows.delete(key);
    },
  };
}

const baseOpts = { key: "idem-1", scope: "audit.generate", userId: "user_1", body: { a: 1 } };

describe("withIdempotency", () => {
  it("runs the handler once and replays the stored response", async () => {
    const store = makeStore();
    let calls = 0;
    const handler = async () => {
      calls += 1;
      return { status: 202, body: { auditId: "audit_1" } };
    };

    const first = await withIdempotency({ ...baseOpts, store }, handler);
    const second = await withIdempotency({ ...baseOpts, store }, handler);

    expect(calls).toBe(1);
    expect(first).toEqual({ status: 202, body: { auditId: "audit_1" } });
    expect(second).toEqual(first);
  });

  it("rejects the same key with a different body (409)", async () => {
    const store = makeStore();
    await withIdempotency({ ...baseOpts, store }, async () => ({ status: 200, body: {} }));

    await expect(
      withIdempotency({ ...baseOpts, body: { a: 2 }, store }, async () => ({ status: 200, body: {} })),
    ).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
  });

  it("rejects the same key used in a different scope", async () => {
    const store = makeStore();
    await withIdempotency({ ...baseOpts, store }, async () => ({ status: 200, body: {} }));
    await expect(
      withIdempotency({ ...baseOpts, scope: "studio.generate", store }, async () => ({ status: 200, body: {} })),
    ).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
  });

  it("rejects while a request with the same key is still processing", async () => {
    const store = makeStore();
    // Simulate an in-flight request: locked, no stored response.
    await store.create({
      key: baseOpts.key,
      scope: baseOpts.scope,
      userId: baseOpts.userId,
      requestHash: hashRequest(baseOpts.scope, baseOpts.userId, baseOpts.body),
      lockedUntil: new Date(Date.now() + 60_000),
      expiresAt: new Date(Date.now() + 86_400_000),
    });

    await expect(
      withIdempotency({ ...baseOpts, store }, async () => ({ status: 200, body: {} })),
    ).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
  });

  it("takes over an expired lock with no stored response", async () => {
    const store = makeStore();
    await store.create({
      key: baseOpts.key,
      scope: baseOpts.scope,
      userId: baseOpts.userId,
      requestHash: hashRequest(baseOpts.scope, baseOpts.userId, baseOpts.body),
      lockedUntil: new Date(Date.now() - 1000),
      expiresAt: new Date(Date.now() + 86_400_000),
    });

    const result = await withIdempotency({ ...baseOpts, store }, async () => ({ status: 201, body: { ok: true } }));
    expect(result.status).toBe(201);
  });

  it("releases the key when the handler fails so a retry can succeed", async () => {
    const store = makeStore();
    await expect(
      withIdempotency({ ...baseOpts, store }, async () => {
        throw new ApiError("AI_PROVIDER_ERROR", "boom");
      }),
    ).rejects.toMatchObject({ code: "AI_PROVIDER_ERROR" });

    const retry = await withIdempotency({ ...baseOpts, store }, async () => ({ status: 200, body: { ok: true } }));
    expect(retry.status).toBe(200);
  });
});

describe("hashRequest", () => {
  it("changes with scope, user and body", () => {
    const a = hashRequest("s", "u", { x: 1 });
    expect(hashRequest("s", "u", { x: 1 })).toBe(a);
    expect(hashRequest("s2", "u", { x: 1 })).not.toBe(a);
    expect(hashRequest("s", "u2", { x: 1 })).not.toBe(a);
    expect(hashRequest("s", "u", { x: 2 })).not.toBe(a);
  });
});
