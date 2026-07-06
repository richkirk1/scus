/** Provider factory: pick live vs mock based on resolved config. */

import type { AppConfig } from "../config.ts";
import type { TrackProvider } from "./provider.ts";
import { SoundCloudClient } from "./client.ts";
import { MockProvider } from "./mock.ts";

export function createProvider(config: AppConfig): TrackProvider {
  return config.mode === "live" ? new SoundCloudClient(config) : new MockProvider();
}

export type { TrackProvider, SearchResult } from "./provider.ts";
