"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type ModelProfile = {
  id: string;
  name: string;
  /** Estimated total runtime memory in GB by quantization. */
  requirements: Partial<Record<string, number>>;
};
export type ModelFitProps = {
  title: ReactNode;
  total: number;
  available: number;
  models: ModelProfile[];
  quantizations: string[];
  initialQuantization?: string;
  onQuantizationChange?: (value: string) => void;
  locale?: AgentLocale;
  className?: string;
};

export function ModelFit({ title, total, available, models, quantizations, initialQuantization, onQuantizationChange, locale = "zh", className }: ModelFitProps) {
  const [selection, select] = useState(initialQuantization);
  const quant = selection && quantizations.includes(selection) ? selection : quantizations[0];
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const memory = Math.max(0, total);
  const free = Math.max(0, Math.min(memory, available));
  const required = (model: ModelProfile) => {
    const n = model.requirements[quant];
    return n !== undefined && Number.isFinite(n) && n > 0 ? n : undefined;
  };
  const fits = models.filter(m => (required(m) ?? Infinity) <= free).length;
  return <AgentCard className={cn("@container w-full", className)} title={title} subtitle={memory + text(" GB 内存", " GB memory")}>
    <div className="mb-4 flex flex-wrap justify-end gap-1 text-xs">{quantizations.map(q =>
      <button key={q} type="button" className="cursor-pointer rounded-md px-2 py-1 aria-pressed:bg-fg-grey-100" aria-pressed={quant === q}
        onClick={() => { select(q); onQuantizationChange?.(q); }}>{q}</button>)}</div>
    <ul className="grid gap-5 text-xs @[28rem]:grid-cols-2">
      {models.map(m => {
        const size = required(m);
        const enough = size !== undefined && size <= free;
        const near = enough && size > free * .8;
        return <li key={m.id} className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <strong>{m.name}</strong><span className="tabular-nums">{size ?? "—"} / {free} GB</span>
          </div>
          <div className="relative h-1.5 rounded-full bg-fg-grey-100">
            {size !== undefined && <div className={cn("h-full rounded-full motion-safe:transition-[width]", !enough ? "bg-fg-red-400" : near ? "bg-fg-yellow-400" : "bg-fg-green-500")}
              style={{ width: (memory ? Math.min(100, size / memory * 100) : 100) + "%" }} />}
            {memory > 0 && <span className="absolute -top-1 h-3.5 border-l border-fg-grey-700" style={{ left: free / memory * 100 + "%" }} />}
          </div>
          <p className={cn("text-fg-grey-600", size !== undefined && !enough && "text-fg-red")}>
            {size === undefined ? text("暂无估算", "Unknown") : !enough ? text("内存不足", "Insufficient") : near ? text("余量较少", "Tight fit") : text("可运行", "Fits")}
          </p>
        </li>;
      })}
    </ul>
    <output className="mt-4 flex flex-wrap justify-between gap-2 rounded-lg bg-fg-grey-50 p-3 text-xs">
      <span>{quant} · {fits}/{models.length} {text("满足内存要求", "fit")}</span><span>{text("可用 ", "Available ")}{free} GB</span>
    </output>
  </AgentCard>;
}
