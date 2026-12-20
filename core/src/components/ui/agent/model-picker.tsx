"use client";

import { useId, useRef, useState } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { Toggle } from "../forms/selection-control";
import { pick, type AgentLocale } from "./agent-utils";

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

/** A model comparison panel for a composer. Hover or focus previews without selecting. */
export function ModelPicker({ models, value, onChange, effort, onEffortChange, webSearch, onWebSearchChange, locale = "zh", className }: ModelPickerProps) {
  const [preview, setPreview] = useState<string>();
  const list = useId();
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const selected = models.find(model => model.id === value);
  const current = models.find(model => model.id === preview) ?? selected ?? models[0];
  const columns = [
    ["speed", pick(locale, "速度", "Speed")],
    ["quality", pick(locale, "质量", "Quality")],
    ["cost", pick(locale, "成本", "Cost")],
  ] as const;
  const grid = "grid w-full grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,15%))] items-center gap-2 px-2";
  const thinking = pick(locale, "扩展思考", "Extended thinking");
  const search = pick(locale, "联网搜索", "Web search");
  const variable = pick(locale, "动态", "Varies");
  return (
    <AgentCard size="sm" className={className} footer={current && <div className="flex flex-wrap justify-between gap-2 text-xs tabular-nums text-fg-grey-700">
      <span>{pick(locale, "首个词元", "First token")} · {current.firstToken ?? variable}</span>
      <span>{current.price ?? variable}</span>
    </div>}>
      <div className={cn(grid, "mb-1 text-xs text-fg-grey-700")}>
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
              className={cn(grid, "rounded-lg py-2 text-left text-sm text-fg-black", active && "bg-fg-grey-50")}
              onMouseEnter={() => setPreview(model.id)} onFocus={() => setPreview(model.id)}
              onClick={() => onChange(model.id)}
              onKeyDown={event => {
                if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                event.preventDefault();
                buttons.current[(index + (event.key === "ArrowDown" ? 1 : -1) + models.length) % models.length]?.focus();
              }}>
              <span className="min-w-0">
                <span className="flex items-center gap-1 font-medium"><span className="truncate">{model.name}</span>{model.id === value && <span aria-hidden="true" className="text-accent">✓</span>}</span>
                <span className="block truncate text-xs text-fg-grey-700">{model.description}</span>
              </span>
              {ratings ? columns.map(([key, label]) => (
                <span key={key} className="flex gap-px">
                  <span className="sr-only">{label} {ratings[key]}/5</span>
                  {Array.from({ length: 5 }, (_, i) => <span key={i} aria-hidden="true" className={cn("h-1 flex-1 rounded-full motion-safe:transition-colors", active && i < ratings[key] ? "bg-accent" : "bg-fg-grey-200")} style={{ transitionDelay: i * 45 + "ms" }} />)}
                </span>
              )) : <span className="col-span-3 text-center text-xs text-fg-grey-700">{variable}</span>}
            </button>
          );
        })}
      </div>
      {!current && <p className="py-3 text-center text-sm text-fg-grey-700">{pick(locale, "暂无可用模型", "No models available")}</p>}
      {(onEffortChange || onWebSearchChange) && <div className="mt-2 space-y-3 border-t border-fg-grey-200 px-2 pt-3 text-sm text-fg-black">
        {onEffortChange && <>
          <div className="flex items-center justify-between">{thinking}<Toggle size="sm" ariaLabel={thinking} checked={!!effort} onChange={enabled => onEffortChange(enabled ? "medium" : null)} /></div>
          {effort && <div role="group" aria-label={pick(locale, "思考强度", "Effort")} className="flex rounded-lg bg-fg-grey-100 p-1">
            {(["low", "medium", "high"] as const).map((key, i) => (
              <button key={key} type="button" aria-pressed={effort === key} className="flex-1 rounded-md py-1 text-xs aria-pressed:bg-background aria-pressed:shadow-sm" onClick={() => onEffortChange(key)}>{pick(locale, ["低", "中", "高"][i], key)}</button>
            ))}
          </div>}
        </>}
        {onWebSearchChange && <div className="flex items-center justify-between">{search}<Toggle size="sm" ariaLabel={search} checked={!!webSearch} onChange={onWebSearchChange} /></div>}
      </div>}
    </AgentCard>
  );
}
