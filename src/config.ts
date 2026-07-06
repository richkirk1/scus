/**
 * Runtime configuration, resolved once from the environment.
 *
 * The app runs in one of two modes:
 *   - "live": real SoundCloud credentials are present, so we hit the API.
 *   - "mock": no credentials, so we serve deterministic fixture data. This lets
 *     the whole app be demoed end-to-end without an (historically gated)
 *     SoundCloud API app registration.
 */

export interface RankingWeights {
  plays: number;
  likes: number;
  reposts: number;
  comments: number;
}

export interface AppConfig {
  mode: "live" | "mock";
  port: number;
  soundcloud: {
    clientId: string;
    clientSecret: string;
    /** OAuth token endpoint. Note: auth host differs from the API host. */
    tokenUrl: string;
    /** API base, e.g. https://api.soundcloud.com */
    apiBase: string;
  };
  /** How many results we fetch from SoundCloud before reranking (max 200). */
  fetchLimit: number;
  /** Default weights for the engagement score. */
  weights: RankingWeights;
}

function num(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function loadConfig(env: Record<string, string | undefined> = process.env): AppConfig {
  const clientId = env.SOUNDCLOUD_CLIENT_ID?.trim() ?? "";
  const clientSecret = env.SOUNDCLOUD_CLIENT_SECRET?.trim() ?? "";
  const hasCreds = clientId !== "" && clientSecret !== "";

  // Explicit override wins; otherwise infer from credential presence.
  const forced = env.APP_MODE?.trim().toLowerCase();
  const mode: AppConfig["mode"] =
    forced === "mock" || forced === "live" ? forced : hasCreds ? "live" : "mock";

  return {
    mode,
    port: num(env.PORT, 3000),
    soundcloud: {
      clientId,
      clientSecret,
      tokenUrl: env.SOUNDCLOUD_TOKEN_URL?.trim() || "https://secure.soundcloud.com/oauth/token",
      apiBase: env.SOUNDCLOUD_API_BASE?.trim() || "https://api.soundcloud.com",
    },
    fetchLimit: Math.min(200, Math.max(1, num(env.FETCH_LIMIT, 100))),
    weights: {
      plays: num(env.WEIGHT_PLAYS, 1),
      likes: num(env.WEIGHT_LIKES, 1.6),
      reposts: num(env.WEIGHT_REPOSTS, 2),
      comments: num(env.WEIGHT_COMMENTS, 1.2),
    },
  };
}
