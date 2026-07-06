/**
 * Mock provider used when no SoundCloud credentials are configured. It filters
 * the fixture set by a naive substring match so the search box does something,
 * then returns normalized tracks through the same path as the live client.
 */

import type { TrackProvider, SearchResult } from "./provider.ts";
import { normalizePage } from "./types.ts";
import { MOCK_TRACKS } from "../fixtures/tracks.ts";

export class MockProvider implements TrackProvider {
  readonly source = "mock" as const;

  async search(query: string, limit: number): Promise<SearchResult> {
    const q = query.trim().toLowerCase();
    const matched = MOCK_TRACKS.filter((t) => {
      if (q === "") return true;
      const haystack = `${t.title ?? ""} ${t.genre ?? ""} ${t.user?.username ?? ""}`.toLowerCase();
      return haystack.includes(q);
    });

    // Fall back to the full set if nothing matched, so the demo always shows results.
    const chosen = (matched.length > 0 ? matched : MOCK_TRACKS).slice(0, limit);
    return { tracks: normalizePage({ collection: chosen }), source: this.source };
  }
}
