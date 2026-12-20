"use client";

import { ChatRoundLinear, HeartBoldDuotone, HeartLinear, PlainBold, PlainLinear, RefreshLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type ReactionKind = "like" | "comment" | "repost" | "share";
export type ReactionBarProps = {
  counts: Partial<Record<ReactionKind, number>>;
  active: ReactionKind[];
  onToggle: (kind: ReactionKind, next: boolean) => void;
  locale?: AgentLocale;
  className?: string;
};

function RollingCount({ count }: { count: number }) {
  const digits = String(count).split("");
  return <span aria-hidden="true" className="inline-flex h-5 overflow-hidden text-xs tabular-nums leading-5">
    {digits.map((digit, index) => (
      <span key={digits.length - index} className="inline-flex h-5 flex-col motion-safe:transition-transform motion-safe:duration-300"
        style={{ transform: `translateY(-${Number(digit) * 100}%)` }}>
        {Array.from({ length: 10 }, (_, n) => <span key={n} className="h-5 shrink-0">{n}</span>)}
      </span>
    ))}
  </span>;
}

/** Toggle reactions and animate each decimal place independently. */
export function ReactionBar({ counts, active, onToggle, locale = "zh", className }: ReactionBarProps) {
  const actions = [
    ["like", pick(locale, "点赞", "Like"), HeartLinear, HeartBoldDuotone],
    ["comment", pick(locale, "评论", "Comment"), ChatRoundLinear, ChatRoundLinear],
    ["repost", pick(locale, "转发", "Repost"), RefreshLinear, RefreshLinear],
    ["share", pick(locale, "分享", "Share"), PlainLinear, PlainBold],
  ] as const;
  return (
    <div role="group" aria-label={pick(locale, "互动", "Reactions")} className={cn("forge-surface-card inline-flex max-w-full flex-wrap items-center rounded-full border border-fg-grey-200 bg-background p-1", className)}>
      {actions.map(([kind, label, Idle, Filled]) => {
        const selected = active.includes(kind);
        const Icon = selected ? Filled : Idle;
        const count = counts[kind];
        return (
          <button key={kind} type="button" aria-pressed={selected} aria-label={count === undefined ? label : label + " " + count}
            className={cn("inline-flex min-h-9 items-center justify-center gap-1 rounded-full px-2 text-fg-grey-700 hover:bg-fg-grey-100", selected && "bg-accent-soft text-accent")}
            onClick={() => onToggle(kind, !selected)}>
            <span key={String(selected)} className={cn("inline-flex", selected && (kind === "comment" || kind === "repost") && "rounded-full bg-accent p-0.5 text-white", selected && "motion-safe:animate-[forge-heart-pop_350ms_ease-out_1]")}>
              <Icon size={17} color="currentColor" />
            </span>
            {count !== undefined && <RollingCount count={count} />}
          </button>
        );
      })}
    </div>
  );
}
