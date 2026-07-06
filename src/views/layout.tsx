/** Shared HTML shell: <head>, inline CSS, header, and footer attribution. */

import type { FC, PropsWithChildren } from "hono/jsx";
import { STYLES } from "./styles.ts";

/** SoundCloud brand orange, per SoundCloud's visual identity. */
export const SC_ORANGE = "#ff5500";

interface LayoutProps {
  title: string;
  /** Shown as a small badge so it's obvious whether data is live or demo. */
  mode: "live" | "mock";
}

export const Layout: FC<PropsWithChildren<LayoutProps>> = ({ title, mode, children }) => (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{title}</title>
      <meta
        name="description"
        content="Search SoundCloud and reorder results by engagement — plays, likes, reposts, and comments."
      />
      <link rel="preconnect" href="https://w.soundcloud.com" />
      <style dangerouslySetInnerHTML={{ __html: STYLES }} />
    </head>
    <body>
      <header class="site-header">
        <a class="brand" href="/">
          <span class="brand-mark" aria-hidden="true" />
          <span class="brand-text">
            Search<strong>Plus</strong> <span class="brand-sub">for SoundCloud</span>
          </span>
        </a>
        <span class={`mode-badge mode-${mode}`} title={modeTitle(mode)}>
          {mode === "live" ? "Live API" : "Demo data"}
        </span>
      </header>

      <main class="container">{children}</main>

      <footer class="site-footer">
        {/* Attribution: SoundCloud's Buttons & Logos page requires crediting
            SoundCloud as the source and linking back to soundcloud.com when an
            app is built on the API. */}
        <span>
          Powered by the{" "}
          <a href="https://soundcloud.com" target="_blank" rel="noopener noreferrer">
            SoundCloud
          </a>{" "}
          API. Track data, artwork, and playback belong to their respective creators.
        </span>
      </footer>
    </body>
  </html>
);

function modeTitle(mode: "live" | "mock"): string {
  return mode === "live"
    ? "Connected to the real SoundCloud API."
    : "No SoundCloud credentials set — showing demo fixtures. Set SOUNDCLOUD_CLIENT_ID/SECRET to go live.";
}
