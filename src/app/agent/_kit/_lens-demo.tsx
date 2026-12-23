"use client";

import { ToolCallLens } from "@aideui/core";
import { lensCalls, lensEnd } from "./_lens-data";

export function ToolCallLensDemo({ preview = false }: { preview?: boolean } = {}) {
  const lens = <ToolCallLens agent="客服助手" end={lensEnd} calls={lensCalls} motion={preview ? "none" : "auto"} />;
  return preview ? <div inert className="w-full min-w-0 max-w-[728px] [&_*]:animate-none! [&_*]:transition-none!">{lens}</div> : lens;
}
