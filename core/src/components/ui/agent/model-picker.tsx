"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LightbulbLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ModelChoice = {
  id: string;
  name: string;
  description: string;
  /** Speed, quality and cost on a one-to-five scale. Omit for automatic routing. */
  ratings?: { speed: number; quality: number; cost: number };
  firstToken?: string;
  price?: string;
};

export type ModelEffort = "low" | "medium" | "high";

export type ModelPickerProps = {
  models: ModelChoice[];
  value: string;
  onChange: (id: string) => void;
  effort?: ModelEffort | null;
  onEffortChange?: (value: ModelEffort | null) => void;
  webSearch?: boolean;
  onWebSearchChange?: (enabled: boolean) => void;
  locale?: AgentLocale;
  className?: string;
};

function ModelSetting({ label, checked, change, children }: {
  label: string;
  checked: boolean;
  change: (enabled: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => change(!checked)}
      className="group flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left hover:bg-fg-black/[0.04]">
      <span aria-hidden="true" className="grid w-5 place-items-center text-fg-grey-700 group-aria-checked:text-fg-black motion-safe:transition-colors motion-safe:duration-200">{children}</span>
      <span className={cn("flex-1", labelTracking(label))}>{label}</span>
      <span aria-hidden="true" className="h-4 w-[26px] rounded-[5px] bg-fg-grey-200 p-0.5 group-aria-checked:bg-fg-black motion-safe:transition-colors motion-safe:duration-[220ms]">
        <span className="block size-3 rounded-[3px] bg-white shadow-sm group-aria-checked:translate-x-2.5 group-aria-checked:bg-background motion-safe:transition-transform motion-safe:duration-[220ms] motion-safe:ease-[cubic-bezier(.32,.72,.24,1)]" />
      </span>
    </button>
  );
}

/** A model comparison panel for a composer. Hover or focus previews without selecting. */
export function ModelPicker({ models, value, onChange, effort, onEffortChange, webSearch, onWebSearchChange, locale = "zh", className }: ModelPickerProps) {
  const [preview, setPreview] = useState<string>();
  const list = useId();
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const selected = models.find(model => model.id === value);
  const current = models.find(model => model.id === preview) ?? selected ?? models[0];
  const panel = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || !panel.current?.animate) return;
    const easing = "cubic-bezier(.32,.72,.24,1)";
    const animations: Animation[] = [];
    panel.current.querySelectorAll<HTMLElement>("[data-fill]").forEach(segment => {
      animations.push(segment.animate([
        { transform: "scaleY(1)", easing },
        { transform: "scaleY(1.6)", offset: 0.45, easing },
        { transform: "scaleY(1)" },
      ], { duration: 360, delay: Number(segment.dataset.fill) }));
    });
    return () => animations.forEach(animation => animation.cancel());
  }, [current?.id, reduced]);
  const columns = [
    ["speed", pick(locale, "速度", "Speed")],
    ["quality", pick(locale, "质量", "Quality")],
    ["cost", pick(locale, "成本", "Cost")],
  ] as const;
  const [price, ...units] = current?.price?.split(" / ") ?? [];
  const grid = "grid w-full grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,40px))] items-center gap-2 px-2 @max-[292px]:grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,14%))]";
  const thinking = pick(locale, "扩展思考", "Extended thinking");
  const search = pick(locale, "联网搜索", "Web search");
  const variable = pick(locale, "动态", "Varies");
  return (
    <section ref={panel} className={cn("forge-surface-card @container w-full max-w-[320px] origin-top-left rounded-[10px] bg-background p-1 text-[13px] leading-5 text-fg-black shadow-[0_12px_24px_-6px_rgb(0_0_0/0.10),0_2px_4px_rgb(0_0_0/0.04)] ring-1 ring-fg-black/10", className)}>
      <div className={cn(grid, "h-7 pt-1 text-[10px] leading-4 font-medium tracking-wider text-fg-grey-700 uppercase")}>
        <span id={list}>{pick(locale, "模型", "Model")}</span>
        {columns.map(([key, label]) => <span key={key} className="text-center">{label}</span>)}
      </div>
      <div role="listbox" aria-labelledby={list} onMouseLeave={() => setPreview(undefined)}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPreview(undefined); }}>
        {models.map((model, index) => {
          const active = model === current;
          const ratings = model.ratings;
          return (
            <button type="button" key={model.id} ref={node => { buttons.current[index] = node; }}
              role="option" aria-selected={value === model.id} tabIndex={model === selected || (!selected && index === 0) ? 0 : -1}
              className={cn(grid, locale === "zh" ? "h-[54px]" : "h-12", "rounded-md text-left motion-safe:transition-colors motion-safe:duration-[90ms] motion-safe:ease-out hover:bg-fg-black/[0.04] focus-visible:bg-fg-black/[0.04]")}
              onMouseEnter={() => setPreview(model.id)} onFocus={() => setPreview(model.id)}
              onClick={() => onChange(model.id)}
              onKeyDown={event => {
                if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
                event.preventDefault();
                buttons.current[event.key === "Home" ? 0 : event.key === "End" ? models.length - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + models.length) % models.length]?.focus();
              }}>
              <span className="flex min-w-0 items-center gap-2.5">
                <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-[5px] text-[10px] leading-none font-medium ring-1 ring-fg-black/10">{ratings ? model.name.slice(0,1) : "✦"}</span>
                <span className="min-w-0">
                <span className="flex items-center gap-1 font-medium"><span className={cn("truncate", labelTracking(model.name))}>{model.name}</span>{model.id === value && <svg aria-hidden="true" className="size-3 shrink-0 motion-safe:transition-[opacity,scale] motion-safe:duration-[320ms] motion-safe:ease-[cubic-bezier(.32,.72,.24,1)] starting:scale-60 starting:opacity-0" viewBox="0 0 12 12"><path d="m2 6 2.7 2.7L10 3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>}</span>
                <span className={cn("block truncate text-xs text-fg-grey-700", locale === "zh" && "mt-0.5 leading-[18px]", labelTracking(model.description))}>{model.description}</span>
                </span>
              </span>
              {ratings ? columns.map(([key, label], column) => (
                <span key={key} className="flex gap-[2px]">
                  <span className="sr-only">{label} {ratings[key]}/5</span>
                  {Array.from({ length: 5 }, (_, i) => {
                    const delay = column * 70 + i * 45;
                    const filled = i < ratings[key];
                    return <span key={i} aria-hidden="true" data-fill={active && filled ? delay : undefined}
                      className={cn("h-1 flex-1 rounded-[1px] motion-safe:transition-colors motion-safe:duration-[180ms] motion-safe:ease-[ease]", filled ? active ? "bg-fg-black" : "bg-fg-black/20" : "bg-fg-black/[0.06]")}
                      style={{ transitionDelay: delay + "ms" }} />;
                  })}
                </span>
              )) : <span className="col-span-3 text-center text-xs text-fg-grey-700">{variable}</span>}
            </button>
          );
        })}
      </div>
      {!current && <p className="py-3 text-center text-sm text-fg-grey-700">{pick(locale, "暂无可用模型", "No models available")}</p>}
      {(onEffortChange || onWebSearchChange) && <div className="-mx-1 mt-1 border-t border-fg-black/[0.06] px-1 pt-1">
        {onEffortChange && <>
          <ModelSetting label={thinking} checked={!!effort} change={enabled => onEffortChange(enabled ? "medium" : null)}><LightbulbLinear size={16} /></ModelSetting>
          <div inert={!effort} className={cn("grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-[420ms,320ms] motion-safe:ease-[cubic-bezier(.32,.72,.24,1),ease]", effort ? "grid-rows-[1fr] opacity-100 motion-safe:delay-[0ms,100ms]" : "grid-rows-[0fr] opacity-0")}>
            <div className="min-h-0 overflow-hidden">
              <div role="radiogroup" aria-label={pick(locale, "思考强度", "Effort")} className="flex h-[30px] items-start gap-1 pt-0.5 pr-2 pl-[38px] @max-[250px]:pl-2">
                <span className="mr-auto leading-[22px] text-fg-grey-700">{pick(locale, "思考强度", "Effort")}</span>
                {(["low", "medium", "high"] as const).map((key, i) => (
                  <button key={key} type="button" role="radio" aria-checked={effort === key} tabIndex={effort === key ? 0 : -1}
                    className="h-[22px] rounded-[5px] px-[7px] text-xs font-medium text-fg-grey-700 ring-1 ring-fg-black/[0.06] ring-inset hover:bg-fg-black/[0.04] aria-checked:bg-fg-black/[0.06] aria-checked:text-fg-black"
                    onKeyDown={event => {
                      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
                      event.preventDefault();
                      const next = (i + (["ArrowLeft", "ArrowUp"].includes(event.key) ? 2 : 1)) % 3;
                      onEffortChange((["low","medium","high"] as const)[next]);
                      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
                    }} onClick={() => onEffortChange(key)}>{pick(locale, ["低", "中", "高"][i], key)}</button>
                ))}
              </div>
            </div>
          </div>
        </>}
        {onWebSearchChange && <ModelSetting label={search} checked={!!webSearch} change={onWebSearchChange}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25">
            <circle cx="8" cy="8" r="6" /><ellipse cx="8" cy="8" rx="2.4" ry="6" /><path d="M2 8h12" />
          </svg>
        </ModelSetting>}
      </div>}
      {current && <footer className="-mx-1 mt-1 -mb-1 flex min-h-9 items-center justify-between gap-2 border-t border-fg-black/[0.06] pr-2 pl-3 text-xs text-fg-grey-700">
        <span aria-live="polite" aria-atomic="true" className="min-w-0 tabular-nums">
          <span key={current.id} className="inline-block motion-safe:transition-opacity motion-safe:duration-[320ms] starting:opacity-0">
            {current.firstToken && "~"}<b className="font-medium text-fg-black">{current.firstToken ?? variable}</b> {pick(locale, "首词元", "first token")} ·{" "}
            <b className="font-medium text-fg-black">{price ?? variable}</b>{units.length > 0 && " / " + units.join(" / ")}
          </span>
        </span>
        <span aria-hidden="true" className="flex shrink-0 gap-0.5 [&_kbd]:rounded-[5px] [&_kbd]:px-1 [&_kbd]:font-sans [&_kbd]:leading-5 [&_kbd]:ring-1 [&_kbd]:ring-fg-black/10 [&_kbd]:ring-inset"><kbd>↑↓</kbd><kbd>↵</kbd></span>
      </footer>}
    </section>
  );
}
