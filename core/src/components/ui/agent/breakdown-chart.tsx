"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type BreakdownRecord = {
  dimensions: Record<string, string>;
  /** Non-negative measures keyed by their display labels. */
  measures: Record<string, number>;
};

export type BreakdownChartProps = {
  title: ReactNode;
  records: BreakdownRecord[];
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const colors = ["bg-fg-red-400", "bg-fg-yellow-500", "bg-fg-blue-500", "bg-fg-blue-300", "bg-fg-grey-300", "bg-fg-violet-400", "bg-fg-green-400"];

export function BreakdownChart({ title, records, locale = "zh", motion = "auto", className }: BreakdownChartProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const [metric, setMetric] = useState("");
  const [sliceBy, setSlice] = useState("");
  const [segmentBy, setSegment] = useState("");
  const [hidden, setHidden] = useState<string[]>([]);
  const [active, setActive] = useState<string>();
  const measures = Array.from(new Set(records.flatMap(row => Object.keys(row.measures))));
  const dimensions = Array.from(new Set(records.flatMap(row => Object.keys(row.dimensions))));
  const measure = measures.includes(metric) ? metric : measures[0];
  const slice = dimensions.includes(sliceBy) ? sliceBy : dimensions[0];
  const segment = dimensions.includes(segmentBy) && segmentBy !== slice ? segmentBy : dimensions.find(key => key !== slice) ?? "";
  if (!measure || !slice || !segment) return <AgentCard className={className} title={title}>{text("需要一个指标和两个维度", "Provide a measure and two dimensions")}</AgentCard>;
  const buckets = new Map<string, Map<string, number>>();
  const labels = new Set<string>();
  for (const record of records) {
    const key = record.dimensions[slice] ?? "—";
    const group = record.dimensions[segment] ?? "—";
    const value = record.measures[measure];
    labels.add(group);
    const bucket = buckets.get(key) ?? new Map<string, number>();
    bucket.set(group, (bucket.get(group) ?? 0) + (Number.isFinite(value) && value > 0 ? value : 0));
    buckets.set(key, bucket);
  }
  const groups = Array.from(labels);
  const rows = Array.from(buckets, ([name, bucket]) => {
    const values = groups.map(group => hidden.includes(group) ? 0 : bucket.get(group) ?? 0);
    return { name, values, sum: values.reduce((a, b) => a + b, 0) };
  });
  const max = Math.max(1, ...rows.map(row => row.sum));
  const total = rows.reduce((sum, row) => sum + row.sum, 0);
  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const selected = rows.find(row => row.name === active);
  const describe = (row: typeof rows[number]) => [row.name, ...groups.flatMap((g, i) => hidden.includes(g) ? [] : [g + " " + fmt.format(row.values[i])])].join(" · ");
  function selector(label: string, options: string[], value: string, change: (next: string) => void) {
    return <label className="grid min-w-0 gap-1 text-xs text-fg-grey-700">{label}
      <select value={value} onChange={e => { setActive(undefined); change(e.target.value); }}
        className="min-w-0 rounded-lg border border-fg-grey-200 bg-background p-1.5 text-sm text-fg-black">
        {options.map(name => <option key={name}>{name}</option>)}
      </select>
    </label>;
  }
  return <AgentCard title={title} action={<span role="status">{fmt.format(total)} {measure}</span>} className={cn("w-full", className)}>
    <div className="grid min-w-0 grid-cols-1 gap-3 text-xs tabular-nums">
      <div className="grid grid-cols-3 gap-2">
        {selector(text("指标", "Measure"), measures, measure, setMetric)}
        {selector(text("分组", "Slice"), dimensions, slice, next => {
          setSegment(next === segment ? slice : segment);
          if (next === segment) setHidden([]);
          setSlice(next);
        })}
        {selector(text("分段", "Segment"), dimensions, segment, next => {
          if (next === slice) setSlice(segment);
          setSegment(next);
          setHidden([]);
        })}
      </div>
      <div className="overflow-x-auto">
        <div className="relative flex gap-1 pr-9" style={{ minWidth: rows.length * 38 + 36 }}>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40">
            {[1, .75, .5, .25, 0].map(ratio => <span key={ratio} style={{ bottom: ratio * 100 + "%" }} className="absolute inset-x-0 h-0 border-t border-fg-grey-100 text-right text-fg-grey-700">{fmt.format(ratio * max)}</span>)}
          </div>
          {rows.map(row => <button key={row.name} type="button" aria-label={describe(row)}
            onFocus={() => setActive(row.name)} onBlur={() => setActive(undefined)}
            onMouseEnter={() => setActive(row.name)} onMouseLeave={() => setActive(undefined)}
            onClick={() => setActive(row.name)}
            className={cn("relative flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-2", selected && active !== row.name && "opacity-50")}>
            <span className="flex h-40 w-4 flex-col-reverse overflow-hidden rounded-sm">
              {groups.map((group, i) => <i key={group} className={cn(colors[i % colors.length], !reduced && "transition-[height] duration-300")}
                style={{ transformOrigin: "bottom", height: row.values[i] / max * 100 + "%", animation: reduced ? undefined : "forge-activity-grow 320ms ease-out" }} />)}
            </span>
            <span className="max-w-full truncate">{row.name}</span>
          </button>)}
        </div>
      </div>
      <div className="min-h-5 text-fg-grey-700">{selected ? describe(selected) : text("聚焦柱形查看明细", "Focus a bar for details")}</div>
      <div className="flex flex-wrap gap-2">
        {groups.map((group, i) => <button type="button" key={group} aria-pressed={!hidden.includes(group)}
          onClick={() => setHidden(list => list.includes(group) ? list.filter(g => g !== group) : [...list, group])}
          className={cn("inline-flex cursor-pointer items-center gap-1 rounded px-1 py-1", hidden.includes(group) && "line-through opacity-60")}>
          <i className={cn("size-2 rounded-sm", colors[i % colors.length])} />{group}
        </button>)}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-right">
          <thead><tr><th className="text-left">{slice}</th><th>{measure}</th>{groups.map(group => !hidden.includes(group) && <th className="px-2" key={group}>{group}</th>)}</tr></thead>
          <tbody>{rows.map(row => <tr key={row.name} onMouseEnter={() => setActive(row.name)} onMouseLeave={() => setActive(undefined)}
            className={cn("border-t border-fg-grey-100", active === row.name && "bg-accent-soft")}>
            <th scope="row" className="py-2 pr-3 text-left font-normal">{row.name}</th><td>{fmt.format(row.sum)}</td>
            {row.values.map((value, i) => !hidden.includes(groups[i]) && <td key={groups[i]} className="px-2">{fmt.format(value)}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
    </div>
  </AgentCard>;
}
