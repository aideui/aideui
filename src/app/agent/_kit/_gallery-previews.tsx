"use client";

import type { ReactNode } from "react";
import { ThinkingIndicatorDemo } from "./_kit-demos";

// Gallery thumbnails drawn at card width, for components whose full demo does not read when
// shrunk: a panel that opens on a button, a block that starts folded, a stream that waits for a click.
export const GALLERY_PREVIEWS: Partial<Record<string, () => ReactNode>> = {
  "thinking-indicator": () => <ThinkingIndicatorDemo preview />,
};
