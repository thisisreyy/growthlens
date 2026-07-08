import { env } from "../env";

/**
 * Instagram Graph API provider abstraction (build brief §3.4).
 * The MVP ships with the integration disabled behind ENABLE_INSTAGRAM_OAUTH;
 * this interface is the seam where the real implementation plugs in.
 * No unofficial scraping — only the official Meta Graph API.
 */

export type InstagramTokens = {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  platformAccountId: string;
  scopes: string[];
};

export type InstagramMediaInsight = {
  mediaId: string;
  mediaType: string;
  permalink?: string;
  caption?: string;
  timestamp?: string;
  reach?: number;
  impressions?: number;
  likes?: number;
  comments?: number;
  saves?: number;
  shares?: number;
};

export interface InstagramProvider {
  getAuthorizationUrl(state: string): string;
  exchangeCodeForTokens(code: string): Promise<InstagramTokens>;
  refreshTokens(refreshToken: string): Promise<InstagramTokens>;
  fetchAccountInsights(accessToken: string, accountId: string): Promise<Record<string, number>>;
  fetchRecentMedia(accessToken: string, accountId: string): Promise<InstagramMediaInsight[]>;
}

/** Placeholder used while the feature flag is off. */
export class DisabledInstagramProvider implements InstagramProvider {
  getAuthorizationUrl(): string {
    throw new Error("Instagram OAuth is not enabled in this environment.");
  }
  async exchangeCodeForTokens(): Promise<InstagramTokens> {
    throw new Error("Instagram OAuth is not enabled in this environment.");
  }
  async refreshTokens(): Promise<InstagramTokens> {
    throw new Error("Instagram OAuth is not enabled in this environment.");
  }
  async fetchAccountInsights(): Promise<Record<string, number>> {
    throw new Error("Instagram OAuth is not enabled in this environment.");
  }
  async fetchRecentMedia(): Promise<InstagramMediaInsight[]> {
    throw new Error("Instagram OAuth is not enabled in this environment.");
  }
}

export function getInstagramProvider(): InstagramProvider {
  // When the real provider lands it will be selected here based on
  // META_APP_ID / META_APP_SECRET / META_REDIRECT_URI.
  void env.metaAppId;
  return new DisabledInstagramProvider();
}
