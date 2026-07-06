/** Page + component views: search box, results list, track card, error/empty states. */

import type { FC } from "hono/jsx";
import { Layout } from "./layout.tsx";
import { compactCount, formatDuration } from "../format.ts";
import type { ScoredTrack } from "../ranking.ts";
import type { Track } from "../soundcloud/types.ts";

const SEARCH_PLACEHOLDER = "Search tracks, artists, genres…";

/** The reusable search form. `q` prefills it on the results page. */
const SearchForm: FC<{ q?: string; autofocus?: boolean }> = ({ q = "", autofocus = false }) => (
  <form class="search" action="/search" method="get" role="search">
    <input
      type="search"
      name="q"
      value={q}
      placeholder={SEARCH_PLACEHOLDER}
      aria-label="Search SoundCloud"
      autocomplete="off"
      // hono/jsx renders boolean attrs; only include when true.
      {...(autofocus ? { autofocus: true } : {})}
      required
    />
    <button type="submit">Search</button>
  </form>
);

/** Landing / search page. */
export const HomePage: FC<{ mode: "live" | "mock" }> = ({ mode }) => (
  <Layout title="SearchPlus for SoundCloud" mode={mode}>
    <section class="hero">
      <h1>Find the tracks that actually landed</h1>
      <p>
        Search SoundCloud, then let engagement decide the order. Results are reranked by plays,
        likes, reposts, and comments — so the tracks people loved rise to the top.
      </p>
    </section>
    <SearchForm autofocus />
    <p class="controls" style="margin-top:16px">
      Try <a href="/search?q=lofi" style="color:var(--sc-orange-soft)">lofi</a>,{" "}
      <a href="/search?q=synthwave" style="color:var(--sc-orange-soft)">synthwave</a>, or{" "}
      <a href="/search?q=house" style="color:var(--sc-orange-soft)">house</a>.
    </p>
  </Layout>
);

/** Metric chip. */
const Metric: FC<{ label: string; value: number; className?: string }> = ({ label, value, className }) => (
  <span class={`metric${className ? " " + className : ""}`}>
    <strong>{compactCount(value)}</strong> {label}
  </span>
);

/**
 * Embedded official SoundCloud HTML5 widget. This is both the player and the
 * required attribution/link-back to the original work.
 * src form (per widget docs):
 *   https://w.soundcloud.com/player/?url=<encoded track permalink>&<params>
 */
const Player: FC<{ track: Track }> = ({ track }) => {
  const params = new URLSearchParams({
    url: track.permalinkUrl,
    color: "ff5500",
    auto_play: "false",
    hide_related: "true",
    show_comments: "false",
    show_user: "true",
    show_reposts: "false",
    show_teaser: "false",
    visual: "false",
  });
  const src = `https://w.soundcloud.com/player/?${params.toString()}`;
  return (
    <div class="widget">
      <iframe
        width="100%"
        height="120"
        scrolling="no"
        frameborder="no"
        allow="autoplay"
        loading="lazy"
        title={`SoundCloud player: ${track.title}`}
        src={src}
      />
    </div>
  );
};

/** A single ranked result. */
const TrackCard: FC<{ scored: ScoredTrack; rank: number }> = ({ scored, rank }) => {
  const { track, score } = scored;
  return (
    <li class="track">
      <div class="rank">{rank}</div>
      <div class="track-body">
        <a class="track-title" href={track.permalinkUrl} target="_blank" rel="noopener noreferrer">
          {track.title}
        </a>
        <p class="track-artist">
          by{" "}
          {track.artist.profileUrl ? (
            <a href={track.artist.profileUrl} target="_blank" rel="noopener noreferrer">
              {track.artist.name}
            </a>
          ) : (
            track.artist.name
          )}
          {track.durationMs > 0 ? ` · ${formatDuration(track.durationMs)}` : ""}
        </p>

        <div class="metrics">
          <Metric label="plays" value={track.metrics.plays} />
          <Metric label="likes" value={track.metrics.likes} />
          <Metric label="reposts" value={track.metrics.reposts} />
          <Metric label="comments" value={track.metrics.comments} />
          <span class="metric score" title="Weighted engagement score used for ranking">
            score <strong>{score.toFixed(2)}</strong>
          </span>
          {track.genre ? <span class="genre-chip">{track.genre}</span> : null}
          {track.statsHidden ? (
            <span class="badge-hidden" title="Uploader hid stats; deprioritized in ranking">
              stats hidden
            </span>
          ) : null}
        </div>

        <Player track={track} />
      </div>
    </li>
  );
};

interface ResultsProps {
  mode: "live" | "mock";
  query: string;
  results: ScoredTrack[];
}

/** Results page: search box on top, then the reranked list. */
export const ResultsPage: FC<ResultsProps> = ({ mode, query, results }) => (
  <Layout title={`“${query}” — SearchPlus for SoundCloud`} mode={mode}>
    <SearchForm q={query} />
    {results.length === 0 ? (
      <div class="empty">
        No tracks found for <strong>“{query}”</strong>. Try a different search.
      </div>
    ) : (
      <>
        <div class="result-meta">
          <span>
            <strong>{results.length}</strong> tracks for <strong>“{query}”</strong>
          </span>
          <span>ranked by engagement (plays · likes · reposts · comments)</span>
        </div>
        <ol class="results">
          {results.map((scored, i) => (
            <TrackCard scored={scored} rank={i + 1} />
          ))}
        </ol>
      </>
    )}
  </Layout>
);

/** Error page shown when the provider fails (e.g. API 4xx/5xx). */
export const ErrorPage: FC<{ mode: "live" | "mock"; query: string; message: string }> = ({
  mode,
  query,
  message,
}) => (
  <Layout title="Something went wrong — SearchPlus" mode={mode}>
    <SearchForm q={query} />
    <div class="error">
      <p style="font-weight:700;margin:0 0 6px">Couldn’t complete that search.</p>
      <p style="margin:0">{message}</p>
    </div>
  </Layout>
);
