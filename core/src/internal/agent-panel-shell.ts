"use client";

import { useLayoutEffect } from "react";

export const PANEL_WIDTH = 400;
export const ASK_AI_ENTRY_CLASS = "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full border-[1.5px] border-transparent px-4 text-sm font-medium tracking-fg text-fg-black transition [background:linear-gradient(var(--background),var(--background))_padding-box,linear-gradient(120deg,var(--fg-blue-500),var(--fg-cyan-500),var(--fg-green-500))_border-box]";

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
