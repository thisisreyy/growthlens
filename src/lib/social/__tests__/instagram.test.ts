import { createHmac } from "crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createOauthState, verifyOauthState, GraphInstagramProvider } from "../instagram";

describe("Instagram OAuth state", () => {
  beforeEach(() => {
    process.env.AUTH_SECRET = "test-secret-for-hmac";
  });
  afterEach(() => {
    delete process.env.AUTH_SECRET;
  });

  it("round-trips userId and profileId", () => {
    const state = createOauthState("user_1", "profile_1");
    const decoded = verifyOauthState(state);
    expect(decoded.userId).toBe("user_1");
    expect(decoded.profileId).toBe("profile_1");
    expect(decoded.exp).toBeGreaterThan(Date.now());
  });

  it("rejects tampered payloads", () => {
    const state = createOauthState("user_1", "profile_1");
    const [, sig] = state.split(".");
    const forged = Buffer.from(JSON.stringify({ userId: "attacker", profileId: "profile_1", exp: Date.now() + 60000 }))
      .toString("base64url");
    expect(() => verifyOauthState(`${forged}.${sig}`)).toThrow(/signature/i);
  });

  it("rejects garbage and missing signatures", () => {
    expect(() => verifyOauthState("not-a-state")).toThrow();
    expect(() => verifyOauthState("a.b.c")).toThrow();
  });

  it("rejects expired states", () => {
    const expiredPayload = Buffer.from(
      JSON.stringify({ userId: "user_1", profileId: "profile_1", exp: Date.now() - 1000 }),
    ).toString("base64url");
    const sig = createHmac("sha256", "test-secret-for-hmac").update(expiredPayload).digest("base64url");
    expect(() => verifyOauthState(`${expiredPayload}.${sig}`)).toThrow(/expired/i);
  });
});

describe("GraphInstagramProvider.getAuthorizationUrl", () => {
  it("builds the instagram.com authorize URL with scopes and state", () => {
    const provider = new GraphInstagramProvider("app123", "secret", "https://example.com/api/social/instagram/callback");
    const url = new URL(provider.getAuthorizationUrl("mystate"));
    expect(url.origin + url.pathname).toBe("https://www.instagram.com/oauth/authorize");
    expect(url.searchParams.get("client_id")).toBe("app123");
    expect(url.searchParams.get("redirect_uri")).toBe("https://example.com/api/social/instagram/callback");
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("state")).toBe("mystate");
    expect(url.searchParams.get("scope")).toContain("instagram_business_basic");
    expect(url.searchParams.get("scope")).toContain("instagram_business_manage_insights");
  });
});
