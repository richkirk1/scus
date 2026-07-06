# SearchPlus for SoundCloud

A small TypeScript web app that **enhances SoundCloud track search by reranking results on engagement**. SoundCloud's search returns tracks in relevance order; this app re-sorts them so tracks with more **plays, likes, reposts, and comments** rise to the top. There's a search page and a results page that renders the reranked list with an embedded, playable SoundCloud widget for each track.

Built with **[Hono](https://hono.dev)** (server-rendered JSX) on the **[Bun](https://bun.sh)** runtime.

---

## Why this architecture

- **Server-side proxy, not a browser SPA.** SoundCloud's OAuth 2.1 treats every client as *confidential*, so the `client_secret` must stay on the server. Hono runs as a thin proxy that holds the secret + cached OAuth token, calls SoundCloud, reranks, and returns HTML. The browser never sees credentials — only rendered markup and the public SoundCloud player iframes. (Hono lists "proxy of backend servers" as a first-class use case.)
- **Server-rendered JSX, minimal client JS.** The whole UI ships as one HTML document with inline CSS — no build step, no client framework. Fast and simple.
- **Runs with zero credentials.** New SoundCloud API app registration has historically been gated. So the app ships a **demo mode** with realistic fixtures and flips to **live mode** automatically the moment you provide credentials — you can see and demo the entire flow immediately.

```
Browser ──GET /search?q=…──▶ Hono (Bun)
                              ├─ TokenManager  (cached client_credentials token)
                              ├─ Provider      (live SoundCloud client │ mock fixtures)
                              ├─ rerank()       (engagement score → sorted)
                              └─ JSX views      → HTML + SoundCloud widget iframes
```

## Quick start

```bash
bun install
bun run dev          # http://localhost:3000  (hot reload)
```

With no credentials set, it runs in **demo mode**. Try searches like `lofi`, `synthwave`, `house`.

### Go live against the real API

1. Register an app to get a Client ID + Secret — see the [SoundCloud API guide](https://developers.soundcloud.com/docs/api/guide). *(Registration may be gated; if you can't get keys, demo mode still works.)*
2. Copy the env template and fill it in:
   ```bash
   cp .env.example .env
   # set SOUNDCLOUD_CLIENT_ID and SOUNDCLOUD_CLIENT_SECRET
   ```
3. `bun run dev` — the mode badge in the header will read **Live API**.

## How the reranking works

Each track gets a weighted engagement score (`src/ranking.ts`):

```
score = wₚ·ln(1+plays) + wₗ·ln(1+likes) + wᵣ·ln(1+reposts) + w_c·ln(1+comments)
```

- **Log compression (`log1p`)** stops one viral metric (plays often span millions) from turning the ranking into a plain sort-by-plays — likes, reposts, and comments still matter.
- **Weights** (defaults: plays 1.0, likes 1.6, reposts 2.0, comments 1.2) reward higher-intent signals. Tunable via `WEIGHT_*` env vars.
- **Defensive by design.** SoundCloud declares no track field as required, so every metric is coerced to a number (missing → 0). Tracks whose uploader hid stats (`reveal_stats: false`) are scored but **deprioritized**, since their counts are unreliable — rather than dropped, to preserve recall.
- **Stable sort** — tracks with equal scores keep SoundCloud's original relevance order.

## SoundCloud API notes (baked into the code)

- **Auth:** `client_credentials` grant. Token from `POST secure.soundcloud.com/oauth/token` (HTTP Basic). API calls use `Authorization: OAuth <token>` (**not** `Bearer`). Token issuance is rate-limited, so `TokenManager` caches and reuses one token and refreshes just before expiry.
- **Search:** `GET api.soundcloud.com/tracks?q=…&limit=…&linked_partitioning=true&access=playable,preview`.
- **Metric fields** (verbatim from the OpenAPI spec): `playback_count`, `favoritings_count` (**not** `likes_count` — that only exists on playlists), `reposts_count`, `comment_count`.
- **Attribution:** Per SoundCloud's Buttons & Logos guidance, the app credits the uploader, credits SoundCloud, and links back to each track. Playback uses the official HTML5 widget, which is the recommended attribution method. Before shipping publicly, review the [Buttons & Logos](https://developers.soundcloud.com/docs/api/buttons-logos) and [Terms of Use](https://developers.soundcloud.com/docs/api/terms-of-use) pages.

## Configuration

| Env var | Default | Purpose |
|---|---|---|
| `SOUNDCLOUD_CLIENT_ID` / `SOUNDCLOUD_CLIENT_SECRET` | — | Credentials; presence enables live mode |
| `APP_MODE` | inferred | Force `live` or `mock` |
| `PORT` | `3000` | HTTP port |
| `FETCH_LIMIT` | `100` | Tracks fetched before reranking (max 200) |
| `WEIGHT_PLAYS` / `WEIGHT_LIKES` / `WEIGHT_REPOSTS` / `WEIGHT_COMMENTS` | `1` / `1.6` / `2` / `1.2` | Ranking weights |

## Scripts

```bash
bun run dev         # hot-reloading dev server
bun run start       # production server
bun test            # ranking + normalization unit tests
bun run typecheck   # tsc --noEmit
```

## Project layout

```
src/
  index.tsx            Hono app + routes (/ , /search , /healthz)
  config.ts            env → typed config; live/mock resolution
  ranking.ts           pure engagement-scoring + rerank (unit-tested)
  format.ts            compact count / duration formatters
  soundcloud/
    types.ts           raw API types + normalization (field names, defensive coercion)
    auth.ts            cached client_credentials token manager
    client.ts          live SoundCloud provider (search + auth retry)
    mock.ts            fixture provider for demo mode
    index.ts           provider factory
  fixtures/tracks.ts   synthetic demo tracks
  views/               layout, styles, JSX pages
test/ranking.test.ts   unit tests
```

## Attribution

This product uses the SoundCloud API. SoundCloud is a trademark of SoundCloud Global Limited & Co. KG. Track data, artwork, and audio belong to their respective creators.
