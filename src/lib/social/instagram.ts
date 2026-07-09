import { createHmac, timingSafeEqual } from "crypto";
import { env } from "../env";
import { ApiError } from "../errors";
import { logger } from "../logger";

/**
 * Instagram integration using Meta's official "Instagram API with Instagram
 * Login" (graph.instagram.com). No Facebook Page required, no unofficial
 * scraping. Requires a professional (Business/Creator) Instagram account.
 *
 * Flow: /connect builds the authorize URL -> user approves on instagram.com
 * -> /callback exchanges the code for a short-lived token, upgrades it to a
 * long-lived (60 day) token, encrypts it into SocialConnection and queues a
 * sync job. The sync job refreshes tokens that are close to expiry.
 */

const IG_OAUTH_BASE = "https://www.instagram.com/oauth/authorize";
const IG_TOKEN_URL = "https://api.instagram.com/oauth/access_token";
const GRAPH_BASE = "https://graph.instagram.com";
const API_VERSION = "v23.0";

export const INSTAGRAM_SCOPES = ["instagram_business_basic", "instagram_business_manage_insights"];

export type InstagramTokens = {
  accessToken: string;
  expiresAt?: Date;
  platformAccountId: string;
  scopes: string[];
};

export type InstagramProfileInfo = {
  id: string;
  username?: string;
  name?: string;
  biography?: string;
  followersCount?: number;
  followsCount?: number;
  mediaCount?: number;
  profilePictureUrl?: string;
};

export type InstagramMediaInsight = {
  mediaId: string;
  mediaType: string;
  mediaProductType?: string;
  permalink?: string;
  caption?: string;
  timestamp?: string;
  reach?: number;
  views?: number;
  likes?: number;
  comments?: number;
  saves?: number;
  shares?: number;
};

export interface InstagramProvider {
  getAuthorizationUrl(state: string): string;
  exchangeCodeForTokens(code: string): Promise<InstagramTokens>;
  refreshAccessToken(accessToken: string): Promise<{ accessToken: string; expiresAt: Date }>;
  fetchProfile(accessToken: string): Promise<InstagramProfileInfo>;
  fetchAccountInsights(accessToken: string, accountId: string): Promise<Record<string, number>>;
  fetchRecentMedia(accessToken: string, accountId: string, limit?: number): Promise<InstagramMediaInsight[]>;
}

/** Thrown when Instagram reports the token is invalid/expired (OAuthException). */
export class InstagramAuthError extends Error {}

type GraphError = { error?: { message?: string; type?: string; code?: number } };

async function graphFetch<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  const body = (await res.json().catch(() => ({}))) as T & GraphError;
  if (!res.ok) {
    const err = body.error;
    const message = err?.message ?? `Instagram API request failed with ${res.status}`;
    if (res.status === 401 || err?.type === "OAuthException" || err?.code === 190) {
      throw new InstagramAuthError(message);
    }
    throw new Error(message);
  }
  return body;
}

export class GraphInstagramProvider implements InstagramProvider {
  constructor(
    private readonly appId: string,
    private readonly appSecret: string,
    private readonly redirectUri: string,
  ) {}

  getAuthorizationUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.appId,
      redirect_uri: this.redirectUri,
      response_type: "code",
      scope: INSTAGRAM_SCOPES.join(","),
      state,
    });
    return `${IG_OAUTH_BASE}?${params.toString()}`;
  }

  async exchangeCodeForTokens(code: string): Promise<InstagramTokens> {
    // Step 1: authorization code -> short-lived token (valid ~1 hour).
    const form = new URLSearchParams({
      client_id: this.appId,
      client_secret: this.appSecret,
      grant_type: "authorization_code",
      redirect_uri: this.redirectUri,
      code,
    });
    const res = await fetch(IG_TOKEN_URL, { method: "POST", body: form });
    const shortLived = (await res.json().catch(() => ({}))) as {
      access_token?: string;
      user_id?: string | number;
      permissions?: string[] | string;
      error_message?: string;
    } & GraphError;
    if (!res.ok || !shortLived.access_token || !shortLived.user_id) {
      throw new ApiError(
        "VALIDATION_ERROR",
        shortLived.error_message ?? shortLived.error?.message ?? "Instagram rejected the authorization code.",
      );
    }

    // Step 2: short-lived -> long-lived token (valid ~60 days).
    const exchange = await graphFetch<{ access_token: string; expires_in: number }>(
      `${GRAPH_BASE}/access_token?grant_type=ig_exchange_token&client_secret=${encodeURIComponent(this.appSecret)}&access_token=${encodeURIComponent(shortLived.access_token)}`,
    );

    const scopes = Array.isArray(shortLived.permissions)
      ? shortLived.permissions
      : typeof shortLived.permissions === "string"
        ? shortLived.permissions.split(",")
        : INSTAGRAM_SCOPES;

    return {
      accessToken: exchange.access_token,
      expiresAt: new Date(Date.now() + exchange.expires_in * 1000),
      platformAccountId: String(shortLived.user_id),
      scopes,
    };
  }

  async refreshAccessToken(accessToken: string): Promise<{ accessToken: string; expiresAt: Date }> {
    const data = await graphFetch<{ access_token: string; expires_in: number }>(
      `${GRAPH_BASE}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(accessToken)}`,
    );
    return { accessToken: data.access_token, expiresAt: new Date(Date.now() + data.expires_in * 1000) };
  }

  async fetchProfile(accessToken: string): Promise<InstagramProfileInfo> {
    const fields = "user_id,username,name,biography,followers_count,follows_count,media_count,profile_picture_url";
    const me = await graphFetch<{
      id?: string;
      user_id?: string | number;
      username?: string;
      name?: string;
      biography?: string;
      followers_count?: number;
      follows_count?: number;
      media_count?: number;
      profile_picture_url?: string;
    }>(`${GRAPH_BASE}/${API_VERSION}/me?fields=${fields}&access_token=${encodeURIComponent(accessToken)}`);
    return {
      id: String(me.user_id ?? me.id),
      username: me.username,
      name: me.name,
      biography: me.biography,
      followersCount: me.followers_count,
      followsCount: me.follows_count,
      mediaCount: me.media_count,
      profilePictureUrl: me.profile_picture_url,
    };
  }

  /**
   * Account-level insights over the last 28 days. Metric availability varies
   * by account type and age, so fetching is tolerant: a metric that errors
   * is skipped rather than failing the whole sync.
   */
  async fetchAccountInsights(accessToken: string, accountId: string): Promise<Record<string, number>> {
    const results: Record<string, number> = {};
    const metrics = [
      "reach",
      "accounts_engaged",
      "profile_views",
      "likes",
      "comments",
      "saves",
      "shares",
      "total_interactions",
    ];

    const fetchMetric = async (metric: string) => {
      const url =
        `${GRAPH_BASE}/${API_VERSION}/${accountId}/insights` +
        `?metric=${metric}&period=days_28&metric_type=total_value&access_token=${encodeURIComponent(accessToken)}`;
      const data = await graphFetch<{
        data?: { name: string; total_value?: { value?: number }; values?: { value?: number }[] }[];
      }>(url);
      for (const row of data.data ?? []) {
        const value = row.total_value?.value ?? row.values?.at(-1)?.value;
        if (typeof value === "number") results[row.name] = value;
      }
    };

    try {
      await fetchMetric(metrics.join(","));
    } catch (error) {
      if (error instanceof InstagramAuthError) throw error;
      // Batch failed (a metric this account doesn't support) - retry one by one.
      for (const metric of metrics) {
        try {
          await fetchMetric(metric);
        } catch (inner) {
          if (inner instanceof InstagramAuthError) throw inner;
          logger.info("Instagram metric unavailable, skipping", { metric });
        }
      }
    }
    return results;
  }

  async fetchRecentMedia(accessToken: string, accountId: string, limit = 20): Promise<InstagramMediaInsight[]> {
    const fields = "id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count";
    const media = await graphFetch<{
      data?: {
        id: string;
        caption?: string;
        media_type?: string;
        media_product_type?: string;
        permalink?: string;
        timestamp?: string;
        like_count?: number;
        comments_count?: number;
      }[];
    }>(
      `${GRAPH_BASE}/${API_VERSION}/${accountId}/media?fields=${fields}&limit=${limit}&access_token=${encodeURIComponent(accessToken)}`,
    );

    const items: InstagramMediaInsight[] = [];
    for (const m of media.data ?? []) {
      const item: InstagramMediaInsight = {
        mediaId: m.id,
        mediaType: m.media_type ?? "IMAGE",
        mediaProductType: m.media_product_type,
        permalink: m.permalink,
        caption: m.caption,
        timestamp: m.timestamp,
        likes: m.like_count,
        comments: m.comments_count,
      };
      // Per-media insights; unsupported metrics (older posts, some types) are skipped.
      try {
        const insights = await graphFetch<{ data?: { name: string; values?: { value?: number }[] }[] }>(
          `${GRAPH_BASE}/${API_VERSION}/${m.id}/insights?metric=reach,saved,shares,views&access_token=${encodeURIComponent(accessToken)}`,
        );
        for (const row of insights.data ?? []) {
          const value = row.values?.at(-1)?.value;
          if (typeof value !== "number") continue;
          if (row.name === "reach") item.reach = value;
          if (row.name === "saved") item.saves = value;
          if (row.name === "shares") item.shares = value;
          if (row.name === "views") item.views = value;
        }
      } catch (error) {
        if (error instanceof InstagramAuthError) throw error;
        logger.info("Media insights unavailable, keeping base fields", { mediaId: m.id });
      }
      items.push(item);
    }
    return items;
  }
}

/** Placeholder used while env vars are missing. */
export class DisabledInstagramProvider implements InstagramProvider {
  private fail(): never {
    throw new ApiError(
      "VALIDATION_ERROR",
      "Instagram connection is not configured. Set META_APP_ID, META_APP_SECRET and META_REDIRECT_URI.",
    );
  }
  getAuthorizationUrl(): string {
    this.fail();
  }
  async exchangeCodeForTokens(): Promise<InstagramTokens> {
    this.fail();
  }
  async refreshAccessToken(): Promise<{ accessToken: string; expiresAt: Date }> {
    this.fail();
  }
  async fetchProfile(): Promise<InstagramProfileInfo> {
    this.fail();
  }
  async fetchAccountInsights(): Promise<Record<string, number>> {
    this.fail();
  }
  async fetchRecentMedia(): Promise<InstagramMediaInsight[]> {
    this.fail();
  }
}

export function isInstagramConfigured(): boolean {
  return Boolean(env.metaAppId && env.metaAppSecret && env.metaRedirectUri);
}

export function getInstagramProvider(): InstagramProvider {
  if (isInstagramConfigured()) {
    return new GraphInstagramProvider(env.metaAppId!, env.metaAppSecret!, env.metaRedirectUri!);
  }
  return new DisabledInstagramProvider();
}

/* ---------- OAuth state: HMAC-signed, stateless, 15 minute TTL ---------- */

type StatePayload = { userId: string; profileId: string; exp: number };

function sign(payload: string): string {
  const secret = env.authSecret;
  if (!secret) throw new ApiError("INTERNAL_SERVER_ERROR", "AUTH_SECRET is required for the Instagram OAuth flow.");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createOauthState(userId: string, profileId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ userId, profileId, exp: Date.now() + 15 * 60 * 1000 } satisfies StatePayload),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifyOauthState(state: string): StatePayload {
  const [payload, signature] = state.split(".");
  if (!payload || !signature) throw new ApiError("VALIDATION_ERROR", "Invalid OAuth state.");
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new ApiError("VALIDATION_ERROR", "OAuth state signature mismatch.");
  }
  const decoded = JSON.parse(Buffer.from(payload, "base64url").toString()) as StatePayload;
  if (decoded.exp < Date.now()) throw new ApiError("VALIDATION_ERROR", "OAuth state expired. Please try again.");
  return decoded;
}
