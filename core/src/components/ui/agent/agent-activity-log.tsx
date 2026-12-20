"use client";

import { AgentCard, SoftBadge, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import { pick, type AgentLocale } from "./agent-utils";

export type AgentLogEntry = {
  id: string;
  /** Earlier event IDs. Use multiple parents to merge branches. Defaults to the preceding entry. */
  parents?: string[];
  lane: number;
  phase?: string;
  agent: string;
  text: string;
  time: string;
  chip?: { label: string; href?: string };
  decision?: "pending" | "approved" | "deferred";
};

export type AgentActivityLogProps = {
  title: string;
  entries: AgentLogEntry[];
  onDecision?: (id: string, choice: "approved" | "deferred") => void;
  locale?: AgentLocale;
  className?: string;
};

const tones = ["text-fg-blue-500", "text-fg-violet-500", "text-fg-cyan-500", "text-fg-green-500"];

/** Ordered run events with explicit forks, merges and inline decisions. */
export function AgentActivityLog({ title, entries, onDecision, locale = "zh", className }: AgentActivityLogProps) {
  const lanes = Math.max(0, ...entries.map(entry => entry.lane));
  const positions = new Map(entries.map(entry => [entry.id, entry.lane]));
  const edges = entries.flatMap((entry, index) => {
    const parents = entry.parents ?? (index ? [entries[index - 1].id] : []);
    return parents.filter(from => positions.has(from)).map(from => ({
      from, to: entry.id, color: tones[(entry.lane || positions.get(from) || 0) % tones.length], revision: entry.id,
    }));
  });
  const t = (zh: string, en: string) => pick(locale, zh, en);
  return (
    <AgentCard title={title} className={className} action={<SoftBadge>{entries.length} {t("条动态", "events")}</SoftBadge>}>
      <div className="relative">
        <AgentLinks edges={edges} rail />
        <ol aria-live="polite" className="space-y-4">
          {entries.map(entry => {
            const tone = tones[entry.lane % tones.length];
            const spacing = Math.min(14, 64 / Math.max(1, lanes));
            return (
              <li key={entry.id} className="relative text-sm leading-6 text-fg-black motion-safe:animate-[sd-forge-answer-blur_400ms_ease-out]" style={{ paddingLeft: 22 + lanes * spacing }}>
                {entry.phase && <p className="mb-1 text-xs font-medium text-fg-grey-700">{entry.phase}</p>}
                <div className="relative flex flex-wrap items-start justify-between gap-x-2">
                  <span data-link-node={entry.id} aria-hidden="true" className={cn("absolute top-2 size-2 rounded-full bg-current ring-2 ring-background", tone)}
                    style={{ left: -20 - (lanes - entry.lane) * spacing }} />
                  <p className="min-w-0 flex-1 basis-36 [overflow-wrap:anywhere]"><strong className="font-medium">{entry.agent}</strong> {entry.text}{" "}
                    {entry.chip && (entry.chip.href
                      ? <a href={entry.chip.href} className="rounded-md bg-fg-grey-100 px-1.5 py-0.5 text-xs text-fg-black hover:underline">{entry.chip.label}</a>
                      : <span className="rounded-md bg-fg-grey-100 px-1.5 py-0.5 text-xs">{entry.chip.label}</span>)}
                  </p>
                  <span className="text-xs leading-6 tabular-nums text-fg-grey-500">{entry.time}</span>
                </div>
                {entry.decision === "pending" && <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className="rounded-full bg-fg-black px-3 py-1 text-xs text-white disabled:opacity-40" disabled={!onDecision} onClick={() => onDecision?.(entry.id, "approved")}>{t("批准", "Approve")}</button>
                  <button type="button" className={rowAction} disabled={!onDecision} onClick={() => onDecision?.(entry.id, "deferred")}>{t("暂不处理", "Not now")}</button>
                </div>}
                {entry.decision && entry.decision !== "pending" && <SoftBadge tone={entry.decision === "approved" ? "green" : "grey"}>{entry.decision === "approved" ? t("已批准", "Approved") : t("已暂缓", "Deferred")}</SoftBadge>}
              </li>
            );
          })}
        </ol>
      </div>
    </AgentCard>
  );
}
