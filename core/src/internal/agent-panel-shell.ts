"use client";

import { useLayoutEffect } from "react";

export const PANEL_WIDTH = 400;
export const ASK_AI_ENTRY_CLASS = "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-foreground px-4 text-sm font-medium tracking-fg text-background transition-colors hover:bg-foreground/85 focus-visible:ring-2 focus-visible:ring-fg-grey-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background";

// Reserve the same space during first load and after the conversation has mounted.
export function usePanelInset(open: boolean) {
  useLayoutEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const viewport = matchMedia("(min-width: 1024px)");
    const previous = root.style.marginRight;
    const wasOpen = root.hasAttribute("data-forge-agent-open");
    function update() {
      root.style.marginRight = viewport.matches ? `${PANEL_WIDTH}px` : previous;
      root.toggleAttribute("data-forge-agent-open", viewport.matches || wasOpen);
    }
    update();
    viewport.addEventListener?.("change", update);
    return () => {
      viewport.removeEventListener?.("change", update);
      root.style.marginRight = previous;
      root.toggleAttribute("data-forge-agent-open", wasOpen);
    };
  }, [open]);
}
