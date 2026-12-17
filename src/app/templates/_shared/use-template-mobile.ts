"use client";

import { useSyncExternalStore } from "react";

function mediaHook(query: string) {
  const subscribe = (listener: () => void) => {
    const media = window.matchMedia(query);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  };

  return function useMedia() {
    return useSyncExternalStore(
      subscribe,
      () => window.matchMedia(query).matches,
      () => false,
    );
  };
}

export const useTemplateMobile = mediaHook("(max-width: 767px)");
export const useTemplateCompact = mediaHook("(width < 80rem)");
