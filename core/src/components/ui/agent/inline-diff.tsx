"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CheckCircleLinear, CloseCircleLinear, RestartCircleLinear } from "../../../icons";
import { AgentCard, CardActions, SoftBadge, accentButton } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { Button } from "../button";
import { pick, type AgentLocale } from "./agent-utils";

export type InlineDiffSegment =
  | { type: "same"; text: string }
  | { type: "change"; id: string; before: string; after: string; /** Why the agent changed it; shown on hover. */ reason?: string };

export type InlineDiffDecision = "pending" | "accepted" | "rejected";

export type InlineDiffProps = {
  segments: InlineDiffSegment[];
  title?: ReactNode;
  /** Called with the text that results from the current decisions. */
  onApply?: (text: string, decisions: Record<string, InlineDiffDecision>) => void;
  onDecisionsChange?: (decisions: Record<string, InlineDiffDecision>) => void;
  applyLabel?: string;
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};

/** The text the decisions produce: accepted changes take the new wording, the rest keep the old. */
export function resolveInlineDiff(segments: InlineDiffSegment[], decisions: Record<string, InlineDiffDecision>) {
  return segments.map(segment => (segment.type === "same" ? segment.text : decisions[segment.id] === "accepted" ? segment.after : segment.before)).join("");
}

/**
 * AI edits to prose shown in place: struck old words and new ones, each accepted or rejected on its
 * own (click, or A / R when focused), or all at once, then applied as the final text.
 */
export function InlineDiff({ segments, title, onApply, onDecisionsChange, applyLabel, locale = "zh", size = "md", className }: InlineDiffProps) {
  const changes = segments.filter((segment): segment is Extract<InlineDiffSegment, { type: "change" }> => segment.type === "change");
  const [decisions, setDecisions] = useState<Record<string, InlineDiffDecision>>({});
  const [history, setHistory] = useState<Record<string, InlineDiffDecision>[]>([]);
  const [announcement, announce] = useState("");
  const targets = useRef(new Map<string, HTMLSpanElement>());
  const cursor = useRef(-1);
  const paragraph = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const root = paragraph.current;
    if (!root) return;
    const place = () => {
      const bounds = root.getBoundingClientRect();
      for (const target of targets.current.values()) {
        const popup = target.nextElementSibling as HTMLElement | null;
        if (!popup) continue;
        const first = target.getClientRects()[0] ?? target.getBoundingClientRect();
        const start = first.left - bounds.left;
        popup.style.left = `${Math.max(0, Math.min(start, bounds.width - popup.offsetWidth))}px`;
        popup.style.top = `${first.top - bounds.top - popup.offsetHeight}px`;
      }
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(root);
    for (const target of targets.current.values()) {
      if (target.nextElementSibling) observer.observe(target.nextElementSibling);
    }
    return () => observer.disconnect();
  }, [decisions, segments, locale]);
  const jump = (step: number) => {
    if (!changes.length) return;
    const start = cursor.current < 0 && step < 0 ? 0 : cursor.current;
    const position = (start + step + changes.length) % changes.length;
    targets.current.get(changes[position].id)?.focus();
  };
  const decide = (next: Record<string, InlineDiffDecision>, message: string) => {
    setHistory(items => [...items, decisions]);
    setDecisions(next);
    onDecisionsChange?.(next);
    announce(message);
  };
  const undo = () => {
    const previous = history.at(-1);
    if (!previous) return;
    setHistory(items => items.slice(0, -1));
    setDecisions(previous);
    onDecisionsChange?.(previous);
    announce(pick(locale, "已撤销上一步", "Last action undone"));
  };
  const set = (id: string, decision: InlineDiffDecision) => {
    const position = changes.findIndex(item => item.id === id) + 1;
    const next = decisions[id] === decision ? "pending" : decision;
    const label = next === "accepted" ? pick(locale, "已接受", "accepted") : next === "rejected" ? pick(locale, "已拒绝", "rejected") : pick(locale, "已撤回", "undone");
    decide({ ...decisions, [id]: next }, pick(locale, `第 ${position} 处${label}`, `Change ${position} ${label}`));
    targets.current.get(id)?.focus();
  };
  const all = (decision: InlineDiffDecision) => decide(Object.fromEntries(changes.map(change => [change.id, decision])),
    decision === "accepted" ? pick(locale, "已全部接受", "All accepted") : pick(locale, "已全部拒绝", "All rejected"));
  const handled = changes.filter(change => (decisions[change.id] ?? "pending") !== "pending").length;
  const accepted = changes.filter(change => decisions[change.id] === "accepted").length;

  const onKeyDown = (event: KeyboardEvent, id: string) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.nativeEvent.isComposing || event.repeat) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.currentTarget.nextElementSibling?.querySelector("button")?.focus();
      return;
    }
    const key = event.key.toLowerCase();
    if (key === "a" || key === "y") { event.preventDefault(); set(id, "accepted"); }
    else if (key === "r" || key === "n") { event.preventDefault(); set(id, "rejected"); }
  };

  return (
    <AgentCard
      size={size}
      className={className}
      title={title ?? pick(locale, "修改建议", "Suggested edits")}
      action={<SoftBadge tone={handled === changes.length ? "green" : "blue"}>{pick(locale, `${handled}/${changes.length} 已处理`, `${handled}/${changes.length} reviewed`)}</SoftBadge>}
      footer={
        <CardActions aside={<span className="inline-flex flex-wrap items-center gap-2">
          <button type="button" disabled={!changes.length} aria-label={pick(locale, "上一处", "Previous change")} onClick={() => jump(-1)} className="size-7 rounded-lg text-fg-black hover:bg-fg-grey-100">←</button>
          <button type="button" disabled={!changes.length} aria-label={pick(locale, "下一处", "Next change")} onClick={() => jump(1)} className="size-7 rounded-lg text-fg-black hover:bg-fg-grey-100">→</button>
          {pick(locale, "A 接受 · R 拒绝", "A Accept · R Reject")}
        </span>}>
          <Button size="sm" variant="tertiary" color="grey" disabled={!history.length} onClick={undo}>{pick(locale, "撤销上一步", "Undo last")}</Button>
          <Button size="sm" variant="tertiary" color="grey" onClick={() => all("rejected")}>{pick(locale, "全部拒绝", "Reject all")}</Button>
          <Button size="sm" variant="tertiary" color="grey" onClick={() => all("accepted")}>{pick(locale, "全部接受", "Accept all")}</Button>
          {onApply && <button type="button" className={accentButton} disabled={!handled} onClick={() => onApply(resolveInlineDiff(segments, decisions), decisions)}>{applyLabel ?? pick(locale, `应用 ${accepted} 处修改`, `Apply ${accepted}`)}</button>}
        </CardActions>
      }
    >
      <span role="status" aria-atomic="true" className="sr-only">{announcement} {handled}/{changes.length}</span>
      <p ref={paragraph} className="relative text-sm leading-7 text-fg-black [overflow-wrap:anywhere]">
        {segments.map((segment, index) => {
          if (segment.type === "same") return <span key={`same-${index}`}>{segment.text}</span>;
          const decision = decisions[segment.id] ?? "pending";
          return (
            <span key={`change-${segment.id}`} className="group inline">
              <span
                ref={node => { if (node) targets.current.set(segment.id, node); else targets.current.delete(segment.id); }}
                onFocus={() => { cursor.current = changes.indexOf(segment); }}
                aria-keyshortcuts="A R Y N"
                role="button"
                tabIndex={0}
                aria-label={pick(locale, `修改：${segment.before || "（新增）"} 改为 ${segment.after || "（删除）"}，${decision === "accepted" ? "已接受" : decision === "rejected" ? "已拒绝" : "待处理"}`, `Change ${segment.before} to ${segment.after}, ${decision}`)}
                onClick={event => event.currentTarget.nextElementSibling?.querySelector("button")?.focus()}
                onKeyDown={event => onKeyDown(event, segment.id)}
                title={segment.reason}
                className={cn("cursor-pointer rounded-[4px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent", decision === "pending" && "bg-fg-yellow-50")}
              >
                {((decision === "accepted" && !segment.after) || (decision === "rejected" && !segment.before)) &&
                  <span aria-hidden className="rounded bg-fg-grey-100 px-1 text-xs text-fg-grey-700">↶</span>}
                {decision !== "accepted" && segment.before && <span className={cn(decision === "pending" ? "bg-fg-red-50 text-fg-red line-through decoration-fg-red/60" : "")}>{segment.before}</span>}
                {decision !== "rejected" && segment.after && <span className={cn(decision === "pending" ? "bg-fg-green-50 text-fg-green-600 underline decoration-fg-green-300 underline-offset-4" : "text-fg-black")}>{segment.after}</span>}
              </span>
              <span className="pointer-events-none absolute -top-8 left-0 z-20 inline-flex items-center gap-0.5 whitespace-nowrap rounded-full bg-background p-0.5 opacity-0 shadow-[0px_4px_30px_0px_rgba(77,84,100,0.20)] outline outline-1 outline-offset-[-1px] outline-fg-grey-200 transition-opacity group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100">
                {decision === "pending" ? (
                  <>
                    <button type="button" aria-label={pick(locale, "接受", "Accept")} onClick={() => set(segment.id, "accepted")} className="inline-flex h-6 items-center gap-1 rounded-full px-2 text-xs font-medium text-fg-green-600 hover:bg-fg-green-50"><CheckCircleLinear size={12} />{pick(locale, "接受", "Accept")}</button>
                    <button type="button" aria-label={pick(locale, "拒绝", "Reject")} onClick={() => set(segment.id, "rejected")} className="inline-flex h-6 items-center gap-1 rounded-full px-2 text-xs font-medium text-fg-red hover:bg-fg-red-50"><CloseCircleLinear size={12} />{pick(locale, "拒绝", "Reject")}</button>
                  </>
                ) : (
                  <button type="button" aria-label={pick(locale, "撤回决定", "Undo")} onClick={() => set(segment.id, decision)} className="inline-flex h-6 items-center gap-1 rounded-full px-2 text-xs font-medium text-fg-grey-700 hover:bg-fg-grey-100"><RestartCircleLinear size={12} />{pick(locale, "撤回", "Undo")}</button>
                )}
              </span>
            </span>
          );
        })}
      </p>
    </AgentCard>
  );
}
