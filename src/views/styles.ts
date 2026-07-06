/**
 * Inline CSS for the app. Kept as a single string so the whole UI ships in one
 * server-rendered document with zero build step and no external stylesheet.
 * Modern, minimal: system font stack, dark theme, CSS grid, a bit of SoundCloud
 * orange for accents.
 */

export const STYLES = /* css */ `
  :root {
    --sc-orange: #ff5500;
    --sc-orange-soft: #ff7733;
    --bg: #0e0f12;
    --bg-elev: #17191f;
    --bg-elev-2: #1e2129;
    --border: #2a2e38;
    --text: #eef0f4;
    --text-dim: #9aa1ad;
    --radius: 14px;
    --shadow: 0 6px 24px rgba(0, 0, 0, 0.35);
  }

  * { box-sizing: border-box; }

  body {
    margin: 0;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    background: radial-gradient(1200px 600px at 70% -10%, #241a16 0%, var(--bg) 55%);
    color: var(--text);
    line-height: 1.5;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }

  a { color: inherit; }

  .site-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 24px;
    border-bottom: 1px solid var(--border);
    position: sticky;
    top: 0;
    background: rgba(14, 15, 18, 0.8);
    backdrop-filter: blur(8px);
    z-index: 10;
  }

  .brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    text-decoration: none;
    font-size: 18px;
  }
  .brand-mark {
    width: 22px; height: 22px; border-radius: 6px;
    background: linear-gradient(135deg, var(--sc-orange), var(--sc-orange-soft));
    box-shadow: 0 0 16px rgba(255, 85, 0, 0.5);
  }
  .brand-text strong { color: var(--sc-orange); font-weight: 800; }
  .brand-sub { color: var(--text-dim); font-weight: 500; font-size: 14px; }

  .mode-badge {
    font-size: 12px; font-weight: 600;
    padding: 4px 10px; border-radius: 999px;
    border: 1px solid var(--border);
  }
  .mode-live { color: #7ee2a8; border-color: #2f6b48; background: #12261b; }
  .mode-mock { color: var(--sc-orange-soft); border-color: #5a3320; background: #241612; }

  .container {
    width: 100%;
    max-width: 880px;
    margin: 0 auto;
    padding: 32px 20px 48px;
    flex: 1;
  }

  .hero { text-align: center; margin: 24px 0 28px; }
  .hero h1 { font-size: clamp(28px, 5vw, 40px); margin: 0 0 8px; letter-spacing: -0.02em; }
  .hero p { color: var(--text-dim); margin: 0 auto; max-width: 560px; }

  form.search {
    display: flex;
    gap: 10px;
    margin: 0 auto 12px;
    max-width: 640px;
  }
  form.search input[type="search"] {
    flex: 1;
    padding: 14px 16px;
    font-size: 16px;
    color: var(--text);
    background: var(--bg-elev);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    outline: none;
    transition: border-color 0.15s, box-shadow 0.15s;
  }
  form.search input[type="search"]:focus {
    border-color: var(--sc-orange);
    box-shadow: 0 0 0 3px rgba(255, 85, 0, 0.18);
  }
  form.search button {
    padding: 14px 22px;
    font-size: 16px; font-weight: 700;
    color: #1a0f08;
    background: linear-gradient(135deg, var(--sc-orange), var(--sc-orange-soft));
    border: none;
    border-radius: var(--radius);
    cursor: pointer;
    transition: filter 0.15s, transform 0.05s;
  }
  form.search button:hover { filter: brightness(1.08); }
  form.search button:active { transform: translateY(1px); }

  .controls {
    display: flex; flex-wrap: wrap; gap: 8px 16px;
    justify-content: center; align-items: center;
    color: var(--text-dim); font-size: 13px;
    margin-bottom: 8px;
  }
  .controls label { display: inline-flex; align-items: center; gap: 6px; }

  .result-meta {
    color: var(--text-dim);
    font-size: 14px;
    margin: 20px 4px 12px;
    display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px;
  }
  .result-meta strong { color: var(--text); }

  ol.results { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }

  .track {
    background: var(--bg-elev);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 16px;
    box-shadow: var(--shadow);
    display: grid;
    grid-template-columns: 40px 1fr;
    gap: 14px;
    align-items: start;
  }
  .rank {
    font-size: 20px; font-weight: 800; color: var(--sc-orange);
    text-align: center; padding-top: 2px;
  }
  .track-body { min-width: 0; }
  .track-title {
    font-size: 17px; font-weight: 700; margin: 0 0 2px;
    text-decoration: none;
  }
  .track-title:hover { color: var(--sc-orange-soft); text-decoration: underline; }
  .track-artist { color: var(--text-dim); font-size: 14px; margin: 0 0 10px; }
  .track-artist a { text-decoration: none; }
  .track-artist a:hover { color: var(--text); }

  .metrics { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
  .metric {
    display: inline-flex; align-items: center; gap: 6px;
    font-size: 13px; color: var(--text-dim);
    background: var(--bg-elev-2);
    border: 1px solid var(--border);
    border-radius: 999px;
    padding: 4px 10px;
  }
  .metric strong { color: var(--text); font-weight: 600; }
  .metric.score { color: var(--sc-orange-soft); border-color: #5a3320; }
  .badge-hidden {
    font-size: 11px; color: var(--text-dim);
    border: 1px dashed var(--border); border-radius: 999px; padding: 3px 8px;
  }
  .genre-chip {
    font-size: 12px; color: var(--text-dim);
    background: transparent; border: 1px solid var(--border);
    border-radius: 999px; padding: 3px 9px;
  }

  .widget { margin-top: 6px; border-radius: 10px; overflow: hidden; border: 1px solid var(--border); }
  .widget iframe { display: block; }

  .empty, .error {
    text-align: center; padding: 40px 20px; color: var(--text-dim);
    background: var(--bg-elev); border: 1px solid var(--border); border-radius: var(--radius);
  }
  .error { border-color: #5a2020; color: #f0a3a3; }

  .site-footer {
    border-top: 1px solid var(--border);
    padding: 20px 24px;
    color: var(--text-dim);
    font-size: 13px;
    text-align: center;
  }
  .site-footer a { color: var(--sc-orange-soft); text-decoration: none; }
  .site-footer a:hover { text-decoration: underline; }

  @media (max-width: 520px) {
    form.search { flex-direction: column; }
    .track { grid-template-columns: 28px 1fr; gap: 10px; padding: 14px; }
  }
`;
