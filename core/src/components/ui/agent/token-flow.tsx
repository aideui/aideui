"use client";

import { useState, useEffect, useRef, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";
import { useReducedMotion } from "../../../internal/motion";

export type TokenRoute = { source: string; model: string; outcome: string; tokens: number; pricePerK: number };
export type TokenFlowProps = { title: ReactNode; routes: TokenRoute[]; locale?: AgentLocale; className?: string };
const fields = ["source", "model", "outcome"] as const;
const colors = ["text-fg-violet-400", "text-fg-blue-400", "text-fg-green-500", "text-fg-yellow-500"];
const usd = (n: number) => "$" + n.toFixed(4);
const format = (n: number, money: boolean) => (money ? usd(n) : Math.round(n).toLocaleString("en-US"));

function Amount({ value, money }: { value: number; money: boolean }) {
  const [shown, set] = useState(value);
  const last = useRef(value);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || last.current === value) return;
    const start = performance.now(),
      from = last.current;
    let frame = 0;
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / 360));
      last.current = from + (value - from) * (1 - (1 - t) ** 3);
      set(last.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);
  return (
    <span className="inline-block overflow-hidden align-bottom">
      <span className="block motion-safe:animate-[forge-fade-up_360ms_ease-out]">
        {format(reduced ? value : shown, money)}
      </span>
    </span>
  );
}

export function TokenFlow({ title, routes, locale = "zh", className }: TokenFlowProps) {
  const [money, switchUnit] = useState(false);
  const [hover, highlight] = useState<string>();
  const [open, expand] = useState<string>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const key = (i: number, label: string) => i + "-" + label;
  const includes = (r: TokenRoute, id?: string) => fields.some((f, i) => key(i, r[f]) === id);
  const active = hover ?? open;
  const selected = routes.filter((r) => includes(r, open));
  const related = routes.filter((r) => !active || includes(r, active));
  const sum = (rows: TokenRoute[], cost = money) =>
    rows.reduce((s, r) => s + r.tokens * (cost ? r.pricePerK / 1000 : 1), 0);
  const total = sum(routes);
  const cols = fields.map((field) => [...new Set(routes.map((r) => r[field]))]);
  const height = Math.max(1, ...cols.map((c) => c.length)) * 78;
  const y = (i: number, j: number) => height / 2 + (j - (cols[i].length - 1) / 2) * 78;
  return (
    <AgentCard
      title={title}
      className={cn("w-full", className)}
      action={
        <div className="flex rounded-lg bg-fg-grey-50 p-1 text-xs">
          {["Tokens", "USD"].map((unit, i) => (
            <button
              key={unit}
              type="button"
              className="cursor-pointer rounded px-2 py-1 aria-pressed:bg-background aria-pressed:text-fg-blue"
              aria-pressed={money === !!i}
              onClick={() => switchUnit(!!i)}
            >
              {unit}
            </button>
          ))}
        </div>
      }
    >
      <output className="text-sm tabular-nums">
        <strong className="text-lg">
          <Amount key={String(money)} value={total} money={money} />
        </strong>{" "}
        {money ? "USD" : "tokens"} · {format(sum(routes, !money), !money)}
        {money ? " tokens" : ""}
      </output>
      <div className="overflow-x-auto py-2">
        <div className="relative mx-auto" style={{ width: 624, height }}>
          <svg aria-hidden className="absolute size-full">
            {[0, 1].flatMap((i) =>
              cols[i].flatMap((a, j) =>
                cols[i + 1].map((b, k) => {
                  const links = routes.filter((r) => r[fields[i]] === a && r[fields[i + 1]] === b);
                  if (!links.length) return null;
                  const x = i * 234 + 154;
                  const amount = sum(links);
                  const lit = links.some((r) => related.includes(r));
                  return (
                    <path
                      key={i + "-" + j + "-" + k}
                      d={`M${x} ${y(i, j)} C${x + 42} ${y(i, j)} ${x + 38} ${y(i + 1, k)} ${x + 80} ${y(i + 1, k)}`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={total && amount ? 2 + (48 * amount) / total : 0}
                      opacity={lit ? (active ? 0.82 : 0.38) : 0.06}
                      className={cn(
                        "motion-safe:transition-all motion-safe:duration-500",
                        colors[(i ? j : k) % colors.length],
                      )}
                    />
                  );
                }),
              ),
            )}
          </svg>
          {cols.map((col, i) =>
            col.map((name, j) => {
              const id = key(i, name),
                rows = routes.filter((r) => includes(r, id)),
                amount = sum(rows);
              return (
                <button
                  key={id}
                  type="button"
                  aria-expanded={id === open}
                  aria-label={name}
                  className={cn(
                    "absolute cursor-pointer rounded-lg border border-fg-grey-200 bg-background px-2 text-left text-xs tabular-nums transition-opacity focus-visible:outline-offset-[-2px]",
                    !related.some((r) => includes(r, id)) && "opacity-30",
                    open === id && "border-fg-blue",
                  )}
                  style={{ left: i * 234, top: y(i, j) - 34, width: 156, height: 68 }}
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
                  <strong className="block truncate">{name}</strong>
                  <span className="block truncate">
                    <Amount key={String(money)} value={amount} money={money} /> ·{" "}
                    {format(sum(rows, !money), !money)}
                  </span>
                  <span className="text-fg-grey-600">
                    {i === 1 && rows.every((r) => r.pricePerK === rows[0].pricePerK)
                      ? usd(rows[0].pricePerK) + " / 1K"
                      : (total ? Math.round((amount * 100) / total) : 0) + "%"}
                  </span>
                </button>
              );
            }),
          )}
        </div>
      </div>
      {!!selected.length && (
        <div role="status" className="mt-2 space-y-2 rounded-lg bg-fg-grey-50 p-3 text-xs">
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
    </AgentCard>
  );
}
