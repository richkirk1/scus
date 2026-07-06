/**
 * OAuth 2.1 client_credentials token manager.
 *
 * SoundCloud treats every client as confidential, so the client_secret must
 * stay server-side (this is the whole reason the app is a server proxy, not a
 * browser SPA). Token issuance is tightly rate-limited (docs: ~50 tokens / 12h
 * per app, 30 / 1h per IP), so we MUST cache and reuse a single access token
 * rather than minting one per request.
 *
 * Token flow (from the OpenAPI spec / API guide):
 *   POST https://secure.soundcloud.com/oauth/token
 *   Authorization: Basic base64(client_id:client_secret)
 *   Content-Type: application/x-www-form-urlencoded
 *   body: grant_type=client_credentials
 * API calls then use header:  Authorization: OAuth <access_token>   (not Bearer)
 */

import { ProviderError } from "./types.ts";

interface TokenResponse {
  access_token: string;
  expires_in?: number;
  token_type?: string;
}

/** Seconds of slack subtracted from expiry so we refresh before it lapses. */
const EXPIRY_SKEW_SECONDS = 60;

export class TokenManager {
  private token: string | null = null;
  private expiresAtMs = 0;
  /** De-dupes concurrent refreshes so a burst of requests mints one token. */
  private inflight: Promise<string> | null = null;

  constructor(
    private readonly clientId: string,
    private readonly clientSecret: string,
    private readonly tokenUrl: string,
    private readonly fetchImpl: typeof fetch = fetch,
    /** Injectable clock for tests. */
    private readonly now: () => number = () => Date.now(),
  ) {}

  /** Returns a valid access token, reusing the cached one until it nears expiry. */
  async getToken(): Promise<string> {
    if (this.token && this.now() < this.expiresAtMs) return this.token;
    if (this.inflight) return this.inflight;

    this.inflight = this.refresh().finally(() => {
      this.inflight = null;
    });
    return this.inflight;
  }

  /** Forcibly drop the cached token (e.g. after a 401 from the API). */
  invalidate(): void {
    this.token = null;
    this.expiresAtMs = 0;
  }

  private async refresh(): Promise<string> {
    const basic = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString("base64");

    let res: Response;
    try {
      res = await this.fetchImpl(this.tokenUrl, {
        method: "POST",
        headers: {
          Authorization: `Basic ${basic}`,
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: new URLSearchParams({ grant_type: "client_credentials" }).toString(),
      });
    } catch (cause) {
      throw new ProviderError(`Could not reach SoundCloud token endpoint: ${String(cause)}`, 502, true);
    }

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      const retryable = res.status === 429 || res.status >= 500;
      throw new ProviderError(
        `SoundCloud token request failed (${res.status}). ${body.slice(0, 200)}`,
        res.status,
        retryable,
      );
    }

    const data = (await res.json()) as TokenResponse;
    if (!data.access_token) {
      throw new ProviderError("SoundCloud token response missing access_token", 502, false);
    }

    const ttlSeconds = Math.max(0, (data.expires_in ?? 3600) - EXPIRY_SKEW_SECONDS);
    this.token = data.access_token;
    this.expiresAtMs = this.now() + ttlSeconds * 1000;
    return this.token;
  }
}
