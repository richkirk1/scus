import { describe, expect, it } from "bun:test";
import { rerank, scoreTrack } from "../src/ranking.ts";
import { normalizeTrack, type ScTrack } from "../src/soundcloud/types.ts";
import type { RankingWeights } from "../src/config.ts";

const WEIGHTS: RankingWeights = { plays: 1, likes: 1.6, reposts: 2, comments: 1.2 };

function track(partial: ScTrack): ReturnType<typeof normalizeTrack> {
  return normalizeTrack({ urn: "soundcloud:tracks:x", permalink_url: "https://soundcloud.com/x", ...partial });
}

describe("normalizeTrack", () => {
  it("coerces missing/null metrics to 0", () => {
    const t = track({ playback_count: null, favoritings_count: undefined });
    expect(t.metrics.plays).toBe(0);
    expect(t.metrics.likes).toBe(0);
    expect(t.metrics.reposts).toBe(0);
    expect(t.metrics.comments).toBe(0);
  });

  it("reads the correct SoundCloud field names (favoritings_count, not likes_count)", () => {
    const t = track({ favoritings_count: 42, playback_count: 100, reposts_count: 5, comment_count: 3 });
    expect(t.metrics.likes).toBe(42);
    expect(t.metrics.plays).toBe(100);
    expect(t.metrics.reposts).toBe(5);
    expect(t.metrics.comments).toBe(3);
  });

  it("flags hidden stats when reveal_stats is false", () => {
    expect(track({ reveal_stats: false }).statsHidden).toBe(true);
    expect(track({ reveal_stats: true }).statsHidden).toBe(false);
    expect(track({}).statsHidden).toBe(false);
  });

  it("clamps negative or non-finite counts to 0", () => {
    const t = track({ playback_count: -5, favoritings_count: Number.NaN });
    expect(t.metrics.plays).toBe(0);
    expect(t.metrics.likes).toBe(0);
  });
});

describe("scoreTrack", () => {
  it("gives a higher score to a more-engaged track", () => {
    const big = scoreTrack(track({ playback_count: 1_000_000, favoritings_count: 50_000 }), WEIGHTS);
    const small = scoreTrack(track({ playback_count: 100, favoritings_count: 2 }), WEIGHTS);
    expect(big.score).toBeGreaterThan(small.score);
  });

  it("penalizes tracks with hidden stats", () => {
    const shown = scoreTrack(track({ playback_count: 1000, reveal_stats: true }), WEIGHTS);
    const hidden = scoreTrack(track({ playback_count: 1000, reveal_stats: false }), WEIGHTS);
    expect(hidden.score).toBeLessThan(shown.score);
  });

  it("log-compresses so one viral metric can't fully dominate", () => {
    // A track with 10x the plays should NOT get 10x the score.
    const a = scoreTrack(track({ playback_count: 1_000 }), WEIGHTS);
    const b = scoreTrack(track({ playback_count: 10_000 }), WEIGHTS);
    expect(b.score / a.score).toBeLessThan(2);
  });
});

describe("rerank", () => {
  it("orders tracks by descending engagement score", () => {
    const tracks = [
      track({ title: "low", playback_count: 100 }),
      track({ title: "high", playback_count: 5_000_000, favoritings_count: 100_000 }),
      track({ title: "mid", playback_count: 50_000, favoritings_count: 1_000 }),
    ];
    const ranked = rerank(tracks, WEIGHTS);
    expect(ranked.map((r) => r.track.title)).toEqual(["high", "mid", "low"]);
  });

  it("is stable for equal scores (preserves original relevance order)", () => {
    const tracks = [
      track({ title: "first", playback_count: 0 }),
      track({ title: "second", playback_count: 0 }),
      track({ title: "third", playback_count: 0 }),
    ];
    const ranked = rerank(tracks, WEIGHTS);
    expect(ranked.map((r) => r.track.title)).toEqual(["first", "second", "third"]);
  });

  it("does not mutate the input array", () => {
    const tracks = [track({ title: "a", playback_count: 1 }), track({ title: "b", playback_count: 999 })];
    const before = tracks.map((t) => t.title);
    rerank(tracks, WEIGHTS);
    expect(tracks.map((t) => t.title)).toEqual(before);
  });
});
