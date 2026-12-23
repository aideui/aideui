"use client";

import { useRef, useState, type ReactNode } from "react";
import { AltArrowDownLinear } from "../../../icons";
import { AgentCard } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type BreakdownRecord = {
  dimensions: Record<string, string>;
  /** Non-negative measures keyed by their display labels. */
  measures: Record<string, number>;
};

export type BreakdownChartProps = {
  title: ReactNode;
  records: BreakdownRecord[];
  /** Optional marks keyed by dimension and then value. */
  icons?: Record<string, Record<string, ReactNode>>;
  defaultMeasure?: string;
  defaultSlice?: string;
  /** Use "none" for unstacked totals. */
  defaultSegment?: string;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const colors = [
  "bg-fg-red-500",
  "bg-fg-yellow-600 [[data-theme=dark]_&]:bg-fg-yellow-500",
  "bg-[color-mix(in_oklch,var(--fg-blue-500)_55%,var(--fg-cyan-500))]",
  "bg-[color-mix(in_srgb,var(--fg-blue-100),var(--fg-cyan-200))] [[data-theme=dark]_&]:bg-[color-mix(in_srgb,var(--fg-blue-900),var(--fg-cyan-800))]",
  "bg-fg-grey-300 [[data-theme=dark]_&]:bg-fg-grey-900",
  "bg-fg-violet-400",
  "bg-fg-black",
];
const morph = "520ms cubic-bezier(.22,1,.36,1)";

export function BreakdownChart({ title, records, icons, defaultMeasure = "", defaultSlice = "", defaultSegment = "", locale = "zh", motion = "auto", className }: BreakdownChartProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const [metric, setMetric] = useState(defaultMeasure);
  const [sliceBy, setSlice] = useState(defaultSlice);
  const [segmentBy, setSegment] = useState<string | null>(defaultSegment);
  const firstLegend = useRef<HTMLButtonElement>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [active, setActive] = useState<string>();
  const measures = Array.from(new Set(records.flatMap(row => Object.keys(row.measures))));
  const dimensions = Array.from(new Set(records.flatMap(row => Object.keys(row.dimensions))));
  const measure = measures.includes(metric) ? metric : measures[0];
  const slice = dimensions.includes(sliceBy) ? sliceBy : dimensions[0];
  const unstacked = (segmentBy === "none" && !dimensions.includes("none")) || segmentBy === null || dimensions.length === 1;
  const segment = unstacked ? "" : segmentBy !== null && dimensions.includes(segmentBy) && segmentBy !== slice ? segmentBy : dimensions.find(key => key !== slice) ?? "";
  if (!measure || !slice) return <AgentCard className={className} title={title}>{text("需要一个指标和一个维度", "Provide a measure and a dimension")}</AgentCard>;
  const buckets = new Map<string, Map<string, number>>();
  const labels = new Set<string>();
  for (const record of records) {
    const key = record.dimensions[slice] ?? "—";
    const group = unstacked ? measure : record.dimensions[segment] ?? "—";
    const value = record.measures[measure];
    labels.add(group);
    const bucket = buckets.get(key) ?? new Map<string, number>();
    bucket.set(group, (bucket.get(group) ?? 0) + (Number.isFinite(value) && value > 0 ? value : 0));
    buckets.set(key, bucket);
  }
  const groups = Array.from(labels);
  const rows = Array.from(buckets, ([name, bucket]) => {
    const original = groups.map(group => bucket.get(group) ?? 0);
    const values = original.map((value, i) => !unstacked && hidden.includes(groups[i]) ? 0 : value);
    return { name, original, values, count: values.filter(v => v > 0).length, sum: values.reduce((a, b) => a + b, 0) };
  });
  const plotHeight = 196;
  const peak = Math.max(1, ...rows.map(row => row.sum));
  const power = 10 ** Math.floor(Math.log10(peak / 5));
  const step = ([1, 2, 2.5, 5, 10].find(n => n * power >= peak / 5) ?? 10) * power;
  const ticks = Math.ceil(peak / step);
  const max = ticks * step;
  const total = rows.reduce((sum, row) => sum + row.sum, 0);
  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const selected = rows.find(row => row.name === active);
  const describe = (row: typeof rows[number]) => [row.name, measure + " " + fmt.format(row.sum), ...groups.flatMap((g, i) => unstacked || hidden.includes(g) ? [] : [g + " " + fmt.format(row.values[i])])].join(" · ");
  function selector(label: string, options: string[], value: string, change: (next: string) => void, allowNone = false) {
    return <label className="relative grid min-w-0 gap-1 text-xs leading-4 text-fg-grey-700">
      <span className={cn("pl-0.5",labelTracking(label))}>{label}</span>
      <select aria-label={label} value={value} onChange={e => { setActive(undefined); change(e.target.value); }}
        className={cn("h-7 min-w-0 cursor-pointer appearance-none truncate rounded-md bg-background pr-6 pl-2.5 text-[13px] font-medium text-fg-black shadow-xs ring-1 ring-inset ring-fg-grey-200 motion-safe:transition-[background-color,box-shadow] motion-safe:duration-[160ms] hover:bg-fg-grey-50 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-1 pointer-coarse:min-h-10",labelTracking(value || text("不分段","None")))}>
        {allowNone && <option value="">{text("不分段", "None")}</option>}
        {options.map(name => <option key={name}>{name}</option>)}
      </select>
      <AltArrowDownLinear aria-hidden size={13} className="pointer-events-none absolute right-2 bottom-2 pointer-coarse:bottom-3.5" />
    </label>;
  }
  const swatch = (i: number) => <i aria-hidden className={cn("inline-block size-2 shrink-0 rounded-[2px]", colors[i % colors.length])} />;
  return <section className={cn("w-full max-w-[560px] min-w-0 rounded-[10px] bg-background text-[13px] shadow-xs text-fg-black tabular-nums ring-1 ring-fg-grey-200 ring-inset", className)}>
    <div className="flex items-center gap-3 px-4 pt-3.5 text-[15px] leading-6">
      <strong className={cn("min-w-0 flex-1 truncate font-medium",labelTracking(title))}>{title}</strong>
      <span role="status" className="max-w-[60%] truncate font-medium">{fmt.format(total)} <span className={cn("text-xs font-normal text-fg-grey-700",labelTracking(measure))}>{measure}</span></span>
    </div>
    <div className="grid grid-cols-3 gap-2 px-4 pt-3">
      {selector(text("指标", "Measure"), measures, measure, setMetric)}
      {selector(text("分组", "Slice"), dimensions, slice, next => {
        if (!unstacked) {
          setSegment(next === segment ? slice : segment);
          if (next === segment) setHidden([]);
        }
        setSlice(next);
      })}
      {selector(text("分段", "Segment"), dimensions.length > 1 ? dimensions : [], unstacked ? "" : segment, next => {
        if (next === slice && dimensions.length > 1) setSlice(segment || dimensions.find(key => key !== next)!);
        setSegment(next || null);
        setHidden([]);
      }, true)}
    </div>
    <div className="relative mx-4">
      <div className="overflow-x-auto pt-5 pb-2.5">
        <div role="group" aria-label={slice+" · "+measure} className="relative flex gap-1 pr-7" style={{ minWidth: rows.length * 38 + 28 }}>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[196px]">
            {Array.from({ length: ticks + 1 }, (_, i) => <div key={i} style={{ bottom: i / ticks * 100 + "%" }} className="absolute inset-x-0 flex items-center gap-1 pr-7">
              <span className="h-px flex-1 bg-fg-grey-100 opacity-75" /><span className="absolute right-0 bg-background pl-1 text-right text-[11px] leading-4 text-fg-grey-700">{fmt.format(i * step)}</span>
            </div>)}
          </div>
          {rows.map((row,index) => <button key={row.name} type="button" aria-label={describe(row)}
            onFocus={() => setActive(row.name)} onBlur={() => setActive(undefined)}
            onMouseEnter={() => setActive(row.name)} onMouseLeave={() => setActive(undefined)}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
              if (e.key === "Escape" && active !== undefined) {
                e.stopPropagation();
                setActive(undefined);
                return;
              }
              const next = {ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:rows.length-1}[e.key];
              if (next === undefined || !rows[next]) return;
              e.preventDefault();
              e.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
            }}
            onClick={() => setActive(row.name)}
            className={cn("relative flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-2 rounded-md motion-safe:transition-opacity motion-safe:duration-[160ms] focus-visible:outline-2 focus-visible:-outline-offset-2", selected && active !== row.name && "opacity-50")}>
            <span className="relative flex w-3 items-end" style={{ height: plotHeight }}>
              <span aria-hidden className={cn("absolute inset-x-0 top-0 rounded-t-[3px] bg-fg-grey-100",active !== row.name && "opacity-0")}
                style={{bottom:row.sum / max * plotHeight,transition:reduced ? undefined : "bottom "+morph+", opacity 160ms ease"}}/>
              <span className="relative flex w-full flex-col-reverse overflow-hidden rounded-t-[3px]" style={{
                height: row.sum / max * plotHeight,
                gap: Math.min(1, row.sum / max * plotHeight / (3 * row.count || 1)),
                transition: reduced ? undefined : "height "+morph,
                transformOrigin: "bottom",
                animation: reduced ? undefined : "forge-activity-grow "+morph,
              }}>
                {groups.map((group, i) => row.values[i] > 0 && <i key={group} className={unstacked ? "bg-fg-black" : colors[i % colors.length]}
                  style={{ flex: row.values[i] + " 1 0%", minHeight: Math.min(2, row.sum / max * plotHeight * 2 / (3 * row.count)), transition: reduced ? undefined : "flex-grow "+morph+", opacity 300ms" }} />)}
              </span>
            </span>
            <span className="flex h-6 max-w-full items-center text-xs">{icons?.[slice]?.[row.name] ?? <span className={cn("truncate",labelTracking(row.name))}>{row.name}</span>}</span>
          </button>)}
        </div>
      </div>
      {selected && <span role="tooltip" className="pointer-events-none absolute inset-x-0 top-1 z-10 mx-auto w-fit max-w-full rounded-lg bg-background px-2 py-1.5 text-xs leading-[18px] shadow-md ring-1 ring-fg-grey-200 [overflow-wrap:anywhere]">{describe(selected)}</span>}
    </div>
    <div role="region" aria-label={text("分组明细","Breakdown details")} tabIndex={0} className="overflow-x-auto border-t border-fg-grey-100 focus-visible:outline-2 focus-visible:-outline-offset-2">
      <table aria-label={slice + " · " + measure} className="w-full text-right leading-5 whitespace-nowrap">
        <thead className="text-[11px] leading-4 text-fg-grey-700 uppercase"><tr className="h-8 [&>th]:px-2 [&>th]:font-medium [&>th:first-child]:pl-4 [&>th:last-child]:pr-4">
          <th scope="col" className={cn("text-left",labelTracking(slice))}>{slice}</th><th scope="col" className={labelTracking(measure)}>{measure}</th>
          {!unstacked && groups.map((group, i) => <th scope="col" key={group} className={hidden.includes(group) ? "opacity-40" : undefined}>{hidden.includes(group) && <span className="sr-only">{text("未计入合计：", "Excluded from total: ")}</span>}<span className={cn("inline-flex items-center gap-1.5",labelTracking(group))}>{swatch(i)}{group}</span></th>)}
        </tr></thead>
        <tbody>{rows.map(row => <tr key={row.name} onMouseEnter={() => setActive(row.name)} onMouseLeave={() => setActive(undefined)}
          className={cn("h-9 border-t border-fg-grey-100 [&>td]:px-2 [&>td:last-child]:pr-4", active === row.name && "bg-fg-grey-100")}>
          <th scope="row" className="pr-3 pl-4 text-left font-normal"><span className={cn("flex items-center gap-2",labelTracking(row.name))}>{icons?.[slice]?.[row.name]}{row.name}</span></th>
          <td className="font-medium">{fmt.format(row.sum)}</td>
          {!unstacked && row.original.map((value, i) => <td className={cn("text-fg-grey-700", hidden.includes(groups[i]) && "opacity-40")} key={groups[i]}>{fmt.format(value)}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
    {!unstacked && <div className="flex flex-wrap border-t border-fg-grey-100 p-2">
      {groups.map((group, i) => <button type="button" key={group} ref={i === 0 ? firstLegend : undefined} aria-pressed={!hidden.includes(group)}
        onClick={() => {
          setActive(undefined);
          setHidden(list => list.includes(group) ? list.filter(g => g !== group) : [...list, group]);
        }}
        className={cn("inline-flex min-h-7 max-w-full cursor-pointer motion-safe:transition-[opacity,color,background-color] motion-safe:duration-[160ms,140ms,140ms] pointer-coarse:min-h-10 items-center gap-1.5 rounded-md px-2 text-xs text-fg-grey-800 hover:bg-fg-grey-100 hover:text-fg-black focus-visible:outline-2", hidden.includes(group) && "opacity-50")}>
        {swatch(i)}<span className={cn("truncate",labelTracking(group))}>{group}</span>
      </button>)}
      {groups.some(group => hidden.includes(group)) && <button type="button" className={cn("ml-auto min-h-7 cursor-pointer rounded-md px-2 text-xs font-medium hover:bg-fg-grey-100 focus-visible:outline-2 pointer-coarse:min-h-10",labelTracking(text("全部显示","Show all")),!reduced && "motion-safe:animate-[forge-checklist-pop_160ms_ease-out]")}
        onClick={() => { setHidden([]); firstLegend.current?.focus(); }}>{text("全部显示", "Show all")}</button>}
    </div>}
  </section>;
}
