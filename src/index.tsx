/**
 * SearchPlus for SoundCloud — Hono app entry.
 *
 * Routes:
 *   GET /            → search page
 *   GET /search?q=   → fetch tracks, rerank by engagement, render results
 *   GET /healthz     → liveness probe (also reports current mode)
 *
 * The SoundCloud client_secret and OAuth token never leave the server; the
 * browser only ever sees rendered HTML and the public SoundCloud widget iframes.
 */

import { Hono } from "hono";
import { logger } from "hono/logger";
import { loadConfig } from "./config.ts";
import { createProvider } from "./soundcloud/index.ts";
import { rerank } from "./ranking.ts";
import { ProviderError } from "./soundcloud/types.ts";
import { HomePage, ResultsPage, ErrorPage } from "./views/pages.tsx";

const config = loadConfig();
const provider = createProvider(config);

const app = new Hono();
app.use("*", logger());

app.get("/", (c) => c.html(<HomePage mode={config.mode} />));

app.get("/healthz", (c) => c.json({ ok: true, mode: config.mode }));

app.get("/search", async (c) => {
  const query = (c.req.query("q") ?? "").trim();

  // Empty query → send them back to the landing page rather than erroring.
  if (query === "") return c.redirect("/");

  try {
    const { tracks } = await provider.search(query, config.fetchLimit);
    const results = rerank(tracks, config.weights);
    return c.html(<ResultsPage mode={config.mode} query={query} results={results} />);
  } catch (err) {
    const status = err instanceof ProviderError ? err.status : 500;
    const message =
      err instanceof ProviderError
        ? err.message
        : "Unexpected error while contacting SoundCloud.";
    console.error(`[search] "${query}" failed:`, err);
    c.status(status >= 400 && status < 600 ? (status as never) : 500);
    return c.html(<ErrorPage mode={config.mode} query={query} message={message} />);
  }
});

const banner =
  config.mode === "live"
    ? "🎵 SearchPlus running in LIVE mode (SoundCloud API)"
    : "🎧 SearchPlus running in DEMO mode — set SOUNDCLOUD_CLIENT_ID/SECRET for live data";
console.log(`${banner}\n→ http://localhost:${config.port}`);

export default {
  port: config.port,
  fetch: app.fetch,
};
