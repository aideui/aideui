"use client";

import { useState, useEffect, useLayoutEffect, useRef, useId, type ReactNode } from "react";
import {
  BoxLinear, ChatRoundLineLinear, CheckCircleLinear, CloseCircleLinear, CloudDownloadLinear, CodeLinear,
  DocumentTextLinear, RefreshLinear, SettingsBoldDuotone, StarsLinear, UserLinear, WidgetLinear,
} from "../../../icons";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";
import { useReducedMotion } from "../../../internal/motion";

export type TokenRoute = { source: string; model: string; outcome: string; tokens: number; pricePerK: number };
const icons = {
  system: SettingsBoldDuotone, user: UserLinear, turns: ChatRoundLineLinear, tools: CodeLinear,
  files: DocumentTextLinear, memory: CloudDownloadLinear, model: StarsLinear, box: BoxLinear,
  delivered: CheckCircleLinear, retried: RefreshLinear, cancelled: CloseCircleLinear,
};
export type TokenFlowProps = {
  title: ReactNode;
  routes: TokenRoute[];
  /** Optional comparison with a previous run, using USD for cost. */
  previous?: { tokens: number; cost: number };
  nodeIcons?: Record<string, keyof typeof icons>;
  /** Count up and draw the routes on mount unless reduced motion is enabled. */
  animate?: boolean;
  locale?: AgentLocale;
  className?: string;
};
const fields = ["source", "model", "outcome"] as const;
const sources = ["text-fg-violet-700", "text-fg-grey-700", "text-fg-grey-800", "text-fg-green-700", "text-fg-yellow-700", "text-fg-grey-600"];
const ease = "cubic-bezier(.32,.72,.24,1)";
const usd = (n: number) => "$" + n.toFixed(4);
const format = (n: number, money: boolean) => money ? usd(n) : n >= 1e6 ? (n / 1e6).toFixed(1) + "M"
  : n >= 1000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1) + "K" : String(Math.round(n));
const cardAmount = (n: number, money: boolean) => money ? n > 0 && n < 0.01 ? "<$0.01" : "$" + n.toFixed(2) : format(n, false);
const left = [0, 268, 560];
const widths = [164, 188, 164];

// Split each card edge into adjacent bands in the order of the opposite column.
function bands(matrix: number[][], total: number, col: number, y: (col: number, row: number) => number) {
  if (!total || !matrix.length) return [];
  const scale = 26 / total;
  const sourceY = matrix.map((row, j) => y(col,j) - row.reduce((n,w) => n+w,0) * scale / 2);
  const targetY = matrix[0].map((_, k) => y(col+1,k) - matrix.reduce((n,row) => n+row[k],0) * scale / 2);
  const x = left[col] + widths[col] - 10, end = left[col+1] + 10, mid = (x+end)/2;
  return matrix.flatMap((row,j) => row.flatMap((amount,k) => {
    if (!(amount > 0)) return [];
    const a = sourceY[j], b = targetY[k], h = amount * scale;
    sourceY[j] += h;
    targetY[k] += h;
    return [{
      j, k,
      path: `M${x} ${a}C${mid} ${a} ${mid} ${b} ${end} ${b}V${b+h}C${mid} ${b+h} ${mid} ${a+h} ${x} ${a+h}Z`,
    }];
  }));
}

function FlowMark({ busy }: { busy: boolean }) {
  const mark = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!busy || !mark.current?.animate) return;
    const effects = Array.from(mark.current.children, (pixel,i) => pixel.animate(
      [1,.2,1].map(opacity => ({ opacity, easing:"ease-in-out" })),
      { duration: 1200, delay: (Math.floor(i/3)+i%3)*120, iterations: Infinity, fill:"both" }
    ));
    return () => effects.forEach(effect => effect.cancel());
  }, [busy]);
  return <span ref={mark} aria-hidden className="grid size-4 shrink-0 grid-cols-3 gap-[1.5px]">
    {Array.from("010101101", (bit,i) => <span key={i} className={bit==="1" ? "rounded-[.5px] bg-current" : undefined} />)}
  </span>;
}

function Amount({ value, money, animate, compact }: { value: number; money: boolean; animate: boolean; compact?: boolean }) {
  const [shown, set] = useState(animate ? 0 : value);
  const last = useRef(shown);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || last.current === value) return;
    const start = performance.now(),
      from = last.current;
    const duration = animate && !from ? 1800 : 360;
    let frame = 0;
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      last.current = from + (value - from) * (1 - (1 - t) ** 3);
      set(last.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced, animate]);
  return (
    <span className="inline-block min-w-0 overflow-hidden align-bottom">
      <span className="block">
        {(compact ? cardAmount : format)(reduced ? value : shown, money)}
      </span>
    </span>
  );
}

export function TokenFlow({ title, routes, previous, nodeIcons, animate = false, locale = "zh", className }: TokenFlowProps) {
  const chartId = useId();
  const reduced = useReducedMotion();
  const moving = animate && !reduced;
  const diagram = useRef<SVGSVGElement>(null);
  const delta = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!moving || !diagram.current?.animate) return;
    const effects = Array.from(diagram.current.querySelectorAll("[data-lane]"), lane => lane.animate(
      [{ clipPath:"inset(-2px 100% -2px 0)", opacity:.3 }, { clipPath:"inset(-2px 0)", opacity:1 }],
      { duration: 1100, easing: ease, fill:"backwards" }
    ));
    return () => effects.forEach(effect => effect.cancel());
  }, [moving]);
  const [money, switchUnit] = useState(false);
  const [initial, setInitial] = useState(true);
  useLayoutEffect(() => {
    if (!moving || !delta.current?.animate) return;
    const effect = delta.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: "ease" });
    return () => effect.cancel();
  }, [moving, money]);
  const [hover, highlight] = useState<string>();
  const [open, expand] = useState<string>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const key = (i: number, label: string) => i + "-" + label;
  const includes = (r: TokenRoute, id?: string) => fields.some((f, i) => key(i, r[f]) === id);
  const candidate = hover ?? open;
  const active = candidate && routes.some(r => includes(r, candidate)) ? candidate : undefined;
  const selected = routes.filter((r) => includes(r, open));
  const related = routes.filter((r) => !active || includes(r, active));
  const sum = (rows: TokenRoute[], cost = money) =>
    rows.reduce((s, r) => s + r.tokens * (cost ? r.pricePerK / 1000 : 1), 0);
  const total = sum(routes);
  const cols = fields.map((field) => [...new Set(routes.map((r) => r[field]))]);
  const outcomeColor = (name: string) => {
    const kind = nodeIcons?.[name];
    return kind === "cancelled" ? "text-fg-red" : kind === "retried" ? "text-fg-yellow-700" :
      kind === "delivered" ? "text-fg-green-700" : "text-fg-grey-700";
  };
  const height = Math.max(1, ...cols.map((col, i) => col.length * (i === 1 ? 80 : 72))) + 4;
  const y = (i: number, j: number) => height / 2 + (j - (cols[i].length - 1) / 2) * (i === 1 ? 80 : 72);
  return (
    <section aria-labelledby={chartId} className={cn("w-full min-w-0 max-w-[756px] rounded-[10px] px-4 pt-3.5 pb-3 text-[13px] leading-5 text-fg-black", className)}>
      <header className="flex min-h-7 items-center gap-2">
        <FlowMark busy={moving} />
        <h3 dir="auto" id={chartId} className={cn("min-w-0 flex-1 font-medium [overflow-wrap:anywhere]",labelTracking(title))}>{title}</h3>
        <div role="group" aria-label={text("计量单位", "Unit")} className="flex gap-0.5 text-xs leading-6">
          {["Tokens", "USD"].map((unit, i) => (
            <button key={unit} type="button" aria-label={unit}
              className="h-6 cursor-pointer rounded-md px-2 text-fg-grey-700 motion-safe:transition-colors motion-safe:duration-[160ms] hover:text-fg-black aria-pressed:bg-fg-grey-100 aria-pressed:font-medium aria-pressed:text-fg-black"
              aria-pressed={money === !!i}
              onKeyDown={event => {
                if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
                event.preventDefault();
                const next = event.key === "Home" ? false : event.key === "End" ? true : !i;
                setInitial(false);
                switchUnit(next);
                event.currentTarget.parentElement?.querySelectorAll("button")[Number(next)]?.focus();
              }}
              onClick={() => { setInitial(false); switchUnit(!!i); }}>
              {i ? "$" : unit}
            </button>
          ))}
        </div>
      </header>
      <output aria-live={moving && initial ? "off" : "polite"} className="mt-1.5 text-xs leading-5 flex min-h-[30px] flex-wrap items-baseline gap-x-2 gap-y-1 text-fg-grey-700 tabular-nums">
        <strong className="text-[22px] leading-[30px] font-medium text-fg-black">
          <Amount key={String(money)} value={total} money={money} animate={animate && initial} />
        </strong>
        {money ? "USD" : "tokens"}
        <span className="border-l border-fg-grey-200 pl-2"><Amount key={String(money)} value={sum(routes,!money)} money={!money} animate={animate && initial} />{money ? " tokens" : ""}</span>
        {previous && <span ref={delta} className="self-center rounded bg-fg-grey-100 px-1.5">{text("上次 ", "Last run ")}{format(money ? previous.cost : previous.tokens, money)}</span>}
      </output>
      <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label={text("用量流向", "Usage flow")}>
        <div className="relative mx-auto" style={{ width: 724, height }}>
          <svg ref={diagram} aria-hidden className="pointer-events-none absolute size-full" viewBox={`0 0 724 ${height}`}>
            <defs>
              {[0,1].map(col => <linearGradient key={col} id={chartId+"-flow-"+col} x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="white" stopOpacity={col ? .6 : 1} />
                <stop offset="1" stopColor="white" stopOpacity={col ? 1 : .6} />
              </linearGradient>)}
              {[0,1].map(col => <mask key={col} id={chartId+"-edge-"+col} maskUnits="userSpaceOnUse" x={left[col]+widths[col]-10} y="0" width="124" height={height}>
                <rect x={left[col]+widths[col]-10} y="0" width="124" height={height} fill={`url(#${chartId}-flow-${col})`}/>
              </mask>)}
              {moving && <>
                <linearGradient id={chartId+"-front"} x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0" stopColor="white" stopOpacity="0" />
                  <stop offset=".55" stopColor="white" />
                  <stop offset="1" stopColor="white" stopOpacity="0" />
                </linearGradient>
                <mask id={chartId+"-wave"} maskUnits="userSpaceOnUse" width="724" height={height} x="0" y="0">
                  {["0s","-1.9s"].map(begin => <rect key={begin} x="-304" y="0" width="304" height={height} fill={`url(#${chartId}-front)`}>
                    <animate attributeName="x" from="-304" to="724" dur="3.8s" begin={begin} repeatCount="indefinite" />
                  </rect>)}
                </mask>
              </>}
            </defs>
            {[0,1].map(i => {
              const groups = cols[i].map(a => cols[i+1].map(b => routes.filter(r => r[fields[i]] === a && r[fields[i+1]] === b)));
              const matrix = groups.map(row => row.map(links => sum(links)));
              return <g key={i} mask={`url(#${chartId}-edge-${i})`}>
                {bands(matrix,total,i,y).map(({j,k,path}) => {
                  const lit = groups[j][k].some(r => related.includes(r));
                  const color = !i ? sources[j%sources.length] : outcomeColor(cols[i+1][k]);
                  return <g key={j+"-"+k} data-lane="" className={cn("[transform-box:fill-box]",color)}>
                    <path d={path} fill="currentColor" stroke="currentColor" strokeWidth=".9" fillOpacity={lit ? active ? .6 : .26 : .05}
                      strokeOpacity={lit ? .45 : .06} className="motion-safe:transition-[fill-opacity,stroke-opacity] motion-safe:duration-[220ms]" />
                    {moving && lit && <path d={path} fill="currentColor" fillOpacity=".26" mask={`url(#${chartId}-wave)`} />}
                  </g>;
                })}
              </g>;
            })}
          </svg>
          {cols.map((col, i) =>
            col.map((name, j) => {
              const id = key(i, name),
                rows = routes.filter((r) => includes(r, id)),
                amount = sum(rows);
              const share = total ? (amount * 100) / total : 0;
              const percent = share > 0 && share < 1 ? "<1%" : Math.round(share) + "%";
              const kind = nodeIcons?.[name];
              const Icon = kind && Object.hasOwn(icons, kind) ? icons[kind] : i === 1 ? StarsLinear : WidgetLinear;
              const rate = i === 1 && rows.every(r => r.pricePerK === rows[0].pricePerK) ? usd(rows[0].pricePerK) + " / 1K" : undefined;
              const adjacent = i === 2 ? "model" : fields[i + 1];
              const connections = [...new Set(rows.map(r => r[adjacent]))].map(label =>
                label + " " + format(sum(rows.filter(r => r[adjacent] === label)), money));
              return (
                <button
                  key={id}
                  type="button"
                  aria-expanded={id === open}
                  aria-label={name} title={name}
                  aria-describedby={`${chartId}-${i}-${j}`}
                  className={cn(
                    "absolute flex cursor-pointer items-center gap-2 rounded-[10px] bg-background text-left tabular-nums shadow-sm ring-1 ring-inset ring-fg-grey-200 motion-safe:transition-[opacity,box-shadow] motion-safe:duration-200 hover:ring-fg-grey-500 focus-visible:outline-offset-[-2px]",
                    i === 1 ? "px-3" : "px-2.5",
                    !related.some((r) => includes(r, id)) && "opacity-30",
                    open === id && "ring-foreground",
                  )}
                  style={{ left: left[i], top: y(i, j) - (i === 1 ? 36 : 32), width: widths[i], height: i === 1 ? 72 : 64 }}
                  onMouseEnter={() => highlight(id)}
                  onMouseLeave={() => highlight(undefined)}
                  onFocus={() => highlight(id)}
                  onBlur={() => highlight(undefined)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      expand(undefined);
                      highlight(undefined);
                    }
                  }}
                  onClick={() => expand(open === id ? undefined : id)}
                >
                  <span id={`${chartId}-${i}-${j}`} className="sr-only">{[`${sum(rows, false)} tokens`, usd(sum(rows, true)), percent, rate,
                    (i === 2 ? text("来自 ", "From ") : text("流向 ", "To ")) + connections.join(", ")].filter(Boolean).join(" · ")}</span>
                  <span aria-hidden className={cn("grid shrink-0 place-items-center",i === 1 ? "size-6 rounded-md ring-1 ring-inset ring-fg-grey-200" : "h-5 w-[18px]",
                    !i && sources[j%sources.length], kind === "cancelled" && "text-fg-red", kind === "delivered" && "text-fg-green-700", kind === "retried" && "text-fg-yellow-700")}>
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong dir="auto" className={cn("block truncate font-medium leading-[18px]",labelTracking(name))}>{name}</strong>
                    <span className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-xs leading-[18px] text-fg-grey-700">
                      <Amount key={String(money)} value={amount} money={money} animate={animate && initial} compact />
                      <span aria-hidden className="h-2.5 w-px shrink-0 bg-fg-grey-200" />
                      <Amount key={String(!money)} value={sum(rows,!money)} money={!money} animate={animate && initial} compact />
                    </span>
                    <span className="mt-0.5 flex items-center gap-2 text-xs leading-4 text-fg-grey-700">
                      <span aria-hidden className="flex h-1 flex-1 overflow-hidden rounded-sm bg-fg-grey-100">
                        {i === 1 ? cols[2].map(outcome => <span key={outcome} className={cn("basis-0 bg-current motion-safe:transition-[flex-grow] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.32,.72,.24,1)]", outcomeColor(outcome))}
                          style={{ flexGrow: amount ? sum(rows.filter(r => r.outcome === outcome))/amount : 0 }} />)
                          : <span className={cn("bg-current motion-safe:transition-[width] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.32,.72,.24,1)]", i ? outcomeColor(name) : sources[j%sources.length])} style={{ width: share + "%" }} />}
                      </span>
                      {rate ?? text("占比 " + percent, percent + " of all")}
                    </span>
                  </span>
                </button>
              );
            }),
          )}
        </div>
      </div>
      {!!selected.length && (
        <div role="status" className="mt-2 space-y-2 rounded-lg bg-fg-grey-50 p-3 [overflow-wrap:anywhere]">
          <strong>
            {text("费用明细", "Cost breakdown")} · {usd(sum(selected, true))}
          </strong>
          {selected.map((r, i) => (
            <div key={i}>
              {r.source} → {r.model} → {r.outcome}
              <br />
              {r.tokens} × {usd(r.pricePerK)} / 1K = {usd(sum([r], true))}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
