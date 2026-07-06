/**
 * Engagement-based reranking.
 *
 * SoundCloud's search returns tracks in relevance order, but relevance ignores
 * how much a track actually resonated. We recompute an order that rewards
 * engagement (plays, likes, reposts, comments) while keeping the sort stable and
 * resistant to a single runaway metric.
 *
 * Design choices:
 *   - Log-compress each raw count with log1p. Play counts span many orders of
 *     magnitude; without compression a single viral track dwarfs everything and
 *     the ranking degenerates into "sort by plays". log1p keeps big hits on top
 *     while letting likes/reposts/comments meaningfully influence the order.
 *   - Weight each (already compressed) signal, then combine. Reposts and likes
 *     are weighted a touch higher than a raw play because they signal stronger
 *     intent than a passive play.
 *   - Tracks with hidden stats can't be judged on engagement, so they are scored
 *     but gently deprioritized rather than dropped, preserving relevance recall.
 */

import type { Track } from "./soundcloud/types.ts";
import type { RankingWeights } from "./config.ts";

export interface ScoredTrack {
  track: Track;
  score: number;
  /** Per-signal contributions, for optional UI transparency. */
  breakdown: {
    plays: number;
    likes: number;
    reposts: number;
    comments: number;
  };
}

/** Weight applied to tracks whose uploader hid engagement stats (0..1). */
const HIDDEN_STATS_PENALTY = 0.5;

export function scoreTrack(track: Track, weights: RankingWeights): ScoredTrack {
  const { plays, likes, reposts, comments } = track.metrics;

  const breakdown = {
    plays: weights.plays * Math.log1p(plays),
    likes: weights.likes * Math.log1p(likes),
    reposts: weights.reposts * Math.log1p(reposts),
    comments: weights.comments * Math.log1p(comments),
  };

  let score = breakdown.plays + breakdown.likes + breakdown.reposts + breakdown.comments;
  if (track.statsHidden) score *= HIDDEN_STATS_PENALTY;

  return { track, score, breakdown };
}

/**
 * Rerank tracks by engagement score, descending. The sort is stable via an
 * explicit index tiebreaker, so equal-scored tracks keep SoundCloud's original
 * relevance order — important when many tracks have zero/hidden metrics.
 */
export function rerank(tracks: Track[], weights: RankingWeights): ScoredTrack[] {
  const scored = tracks.map((track, index) => ({ ...scoreTrack(track, weights), index }));
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.map(({ track, score, breakdown }) => ({ track, score, breakdown }));
}
