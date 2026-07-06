/**
 * Live SoundCloud provider: authenticates, calls the track search endpoint, and
 * normalizes the response.
 *
 * Endpoint (from OpenAPI spec):
 *   GET https://api.soundcloud.com/tracks?q=...&limit=...&linked_partitioning=true
 *   Authorization: OAuth <access_token>
 * Response: { collection: Track[], next_href: string|null }
 */

import type { AppConfig } from "../config.ts";
import type { TrackProvider, SearchResult } from "./provider.ts";
import { TokenManager } from "./auth.ts";
import { normalizePage, ProviderError, type ScTracksPage } from "./types.ts";

export class SoundCloudClient implements TrackProvider {
  readonly source = "live" as const;
  private readonly tokens: TokenManager;

  constructor(
    private readonly config: AppConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    this.tokens = new TokenManager(
      config.soundcloud.clientId,
      config.soundcloud.clientSecret,
      config.soundcloud.tokenUrl,
      fetchImpl,
    );
  }

  async search(query: string, limit: number): Promise<SearchResult> {
    const url = new URL("/tracks", this.config.soundcloud.apiBase);
    url.searchParams.set("q", query);
    url.searchParams.set("limit", String(Math.min(200, Math.max(1, limit))));
    url.searchParams.set("linked_partitioning", "true");
    // Only fully/partly listenable tracks so every result can be embedded/played.
    url.searchParams.set("access", "playable,preview");

    const page = await this.getJson(url.toString());
    return { tracks: normalizePage(page), source: this.source };
  }

  /** GET with auth; retries once on 401 by refreshing the token. */
  private async getJson(url: string, isRetry = false): Promise<ScTracksPage> {
    const token = await this.tokens.getToken();

    let res: Response;
    try {
      res = await this.fetchImpl(url, {
        headers: { Authorization: `OAuth ${token}`, Accept: "application/json" },
      });
    } catch (cause) {
      throw new ProviderError(`Could not reach SoundCloud API: ${String(cause)}`, 502, true);
    }

    if (res.status === 401 && !isRetry) {
      this.tokens.invalidate();
      return this.getJson(url, true);
    }
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      const retryable = res.status === 429 || res.status >= 500;
      throw new ProviderError(
        `SoundCloud API error (${res.status}). ${body.slice(0, 200)}`,
        res.status,
        retryable,
      );
    }

    return (await res.json()) as ScTracksPage;
  }
}
