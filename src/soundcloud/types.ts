/**
 * SoundCloud API types and normalization.
 *
 * Field names below are taken verbatim from the SoundCloud public OpenAPI spec
 * (openapi/api.yaml). Key facts baked in here:
 *   - Engagement metrics: playback_count, favoritings_count, reposts_count,
 *     comment_count. There is NO `likes_count` on Track (that's Playlist only).
 *   - A Track is identified by `urn` (string); there is no numeric `id`.
 *   - No Track field is declared `required`, so every metric may be absent/null
 *     and `reveal_stats`/`reveal_comments` may suppress counts. Normalization
 *     therefore coerces every metric to a number and defaults to 0.
 */

/** The `user` object embedded in a Track (subset we display). */
export interface ScUser {
  urn?: string | null;
  username?: string | null;
  permalink_url?: string | null;
  avatar_url?: string | null;
}

/** Raw Track as returned by the SoundCloud API (subset we consume). */
export interface ScTrack {
  urn?: string;
  title?: string;
  permalink_url?: string;
  artwork_url?: string | null;
  duration?: number;
  genre?: string | null;
  created_at?: string;
  access?: "playable" | "preview" | "blocked" | null;
  playback_count?: number | null;
  favoritings_count?: number | null;
  reposts_count?: number | null;
  comment_count?: number | null;
  /** When false, the uploader has hidden engagement stats for this track. */
  reveal_stats?: boolean | null;
  reveal_comments?: boolean | null;
  user?: ScUser | null;
}

/** Paginated collection response (`linked_partitioning=true`). */
export interface ScTracksPage {
  collection?: ScTrack[];
  next_href?: string | null;
}

/**
 * Normalized track used throughout the app. All metrics are guaranteed numbers,
 * so ranking/formatting never has to null-check.
 */
export interface Track {
  urn: string;
  title: string;
  permalinkUrl: string;
  artworkUrl: string | null;
  durationMs: number;
  genre: string | null;
  access: "playable" | "preview" | "blocked" | null;
  metrics: {
    plays: number;
    likes: number;
    reposts: number;
    comments: number;
  };
  /** True when the uploader has hidden stats — metrics are unreliable/zeroed. */
  statsHidden: boolean;
  artist: {
    name: string;
    profileUrl: string | null;
    avatarUrl: string | null;
  };
}

function nonNegInt(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** Coerce a raw API track into our normalized shape. Never throws. */
export function normalizeTrack(raw: ScTrack): Track {
  const statsHidden = raw.reveal_stats === false;
  return {
    urn: raw.urn ?? "",
    title: (raw.title ?? "").trim() || "Untitled",
    permalinkUrl: raw.permalink_url ?? "",
    artworkUrl: raw.artwork_url ?? null,
    durationMs: nonNegInt(raw.duration),
    genre: raw.genre?.trim() || null,
    access: raw.access ?? null,
    metrics: {
      plays: nonNegInt(raw.playback_count),
      likes: nonNegInt(raw.favoritings_count),
      reposts: nonNegInt(raw.reposts_count),
      comments: nonNegInt(raw.comment_count),
    },
    statsHidden,
    artist: {
      name: (raw.user?.username ?? "").trim() || "Unknown artist",
      profileUrl: raw.user?.permalink_url ?? null,
      avatarUrl: raw.user?.avatar_url ?? null,
    },
  };
}

/** Only tracks with a usable permalink can be linked/embedded, so we drop the rest. */
export function normalizePage(page: ScTracksPage): Track[] {
  const items = page.collection ?? [];
  return items.map(normalizeTrack).filter((t) => t.urn !== "" && t.permalinkUrl !== "");
}

/** Error carrying an HTTP-ish status so the route layer can respond sensibly. */
export class ProviderError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryable = false,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}
