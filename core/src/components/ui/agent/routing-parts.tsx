"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";

export const panel = "rounded-xl bg-background text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-inset ring-fg-grey-200";
export const well = "rounded-lg bg-fg-black/[0.04] ring-1 ring-inset ring-fg-grey-200";
export const tones = ["text-fg-blue-500", "text-fg-violet-600", "text-fg-red-500", "text-fg-green-700"];
export const percent = (value: number, total: number) => total ? Math.round(value * 100 / total) + "%" : "—";

export function Pixels({ index, busy }: { index?: number; busy?: boolean }) {
  return <span aria-hidden="true" className={cn("grid size-4 shrink-0 grid-cols-3 gap-[2px]", index === undefined ? "text-fg-black" : tones[index % tones.length])}>
    {Array.from(!index ? "111010101" : index === 1 ? "101111101" : "111111111", (bit, i) =>
      <span key={i} style={{ animationDelay: i * 75 + "ms" }} className={cn("rounded-[1px]", bit === "1" && "bg-current", busy && "motion-safe:animate-pulse")} />)}
  </span>;
}

export function Roll({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const animation = ref.current?.animate?.([{ transform: "translateY(35%)", opacity: 0.4 }, { transform: "none", opacity: 1 }], { duration: 240, easing: "ease-out" });
    return () => animation?.cancel();
  }, [children, reduced]);
  return <span dir="ltr" className="inline-block tabular-nums" ref={ref}>{children}</span>;
}

export function Stat({ label, value, comparison }: { label: string; value: string; comparison?: string }) {
  return <div className="flex min-h-[58px] min-w-0 flex-col justify-center rounded-lg px-2.5 ring-1 ring-inset ring-fg-grey-200">
    <span className="truncate text-xs text-fg-grey-700" title={label}>{label}</span>
    <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1 text-[15px] font-medium"><Roll>{value}</Roll>
      {comparison && <span className="text-xs font-normal text-fg-grey-700">{comparison}</span>}
    </div>
  </div>;
}

export function Identity({ icon, name, description, children }: { icon: ReactNode; name: string; description: string; children?: ReactNode }) {
  return <div className="flex min-h-10 items-center gap-2 px-2">
    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-fg-black/[0.04]">{icon}</span>
    <div className="min-w-0 flex-1">
      <div className="truncate font-medium leading-4" title={name}>{name}</div>
      <div className="truncate text-xs text-fg-grey-700" title={description}>{description}</div>
    </div>{children}
  </div>;
}

export type RoutingInput = { id: string; source: string; title: string; text: string; output: string; icon?: ReactNode };

export function Incoming({ item, icon, badge, caption }: { item?: RoutingInput; icon: ReactNode; badge: string; caption: string }) {
  return <div className={cn(panel, "flex h-[200px] min-w-0 flex-col gap-2 p-1.5")} data-link-node="input">
    <Identity icon={item?.icon ?? icon} name={item?.source ?? "—"} description={caption} />
    <div className={cn(well, "flex h-24 flex-col justify-center gap-1 px-3 text-xs leading-[18px]")}>
      <div key={item?.id} className="motion-safe:animate-[forge-fade-up_240ms_ease-out]">
        <p className="truncate font-medium" title={item?.title}>{item?.title ?? "—"}</p>
        <p className="mt-1 line-clamp-3 text-fg-grey-700">{item?.text}</p>
      </div>
    </div>
    <div key={item?.id + "-output"} className="flex h-9 items-center gap-2 rounded-lg border border-fg-grey-200 px-2.5 motion-safe:animate-[forge-fade-up_320ms_ease-out]">
      <Pixels busy={!!item} /><code className="min-w-0 flex-1 truncate text-xs" title={item?.output}>{item?.output}</code>
      <span className="max-w-[42%] truncate rounded bg-fg-blue-50 px-1.5 text-xs text-fg-blue-800">{badge}</span>
    </div>
  </div>;
}
