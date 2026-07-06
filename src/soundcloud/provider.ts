/** Common interface implemented by both the live client and the mock. */

import type { Track } from "./types.ts";

export interface SearchResult {
  tracks: Track[];
  /** How the data was sourced, surfaced in the UI. */
  source: "live" | "mock";
}

export interface TrackProvider {
  search(query: string, limit: number): Promise<SearchResult>;
  readonly source: "live" | "mock";
}
