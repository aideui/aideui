// What the AskAi header entry needs before its panel exists. Keep this module free of static
// imports into the agent kit: PageHeader and AppLayout load AskAi even when AI is off.

import type { AskAiPanel } from "./ask-ai-panel";

export type AskAiPanelComponent = typeof AskAiPanel;

// A literal specifier so bundlers split the panel into its own chunk.
const importPanel = (): Promise<AskAiPanelComponent> => import("./ask-ai-panel").then((module) => module.AskAiPanel);

let load = importPanel;
let pending: Promise<AskAiPanelComponent> | null = null;
let loaded: AskAiPanelComponent | null = null;

/** The panel if it has already loaded in this page. */
export function loadedAskAiPanel(): AskAiPanelComponent | null {
  return loaded;
}

/** Shared by every AskAi on the page; a failed load is forgotten so the next call retries. */
export function loadAskAiPanel(): Promise<AskAiPanelComponent> {
  pending ??= load().then(
    (component) => {
      loaded = component;
      return component;
    },
    (error: unknown) => {
      pending = null;
      throw error;
    },
  );
  return pending;
}

/** Test seam: swap the importer and reset the cache. Pass nothing to restore the real import. */
export function setAskAiPanelImporter(next: () => Promise<AskAiPanelComponent> = importPanel) {
  load = next;
  pending = null;
  loaded = null;
}
