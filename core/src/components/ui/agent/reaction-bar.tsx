"use client";

import { type ReactNode, useLayoutEffect, useRef } from "react";
import { useReducedMotion } from "../../../internal/motion";
import { ChatRoundLinear, HeartBoldDuotone, HeartLinear, PlainBold, PlainLinear, RoundTransferHorizontalLinear } from "../../../icons";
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

function ReactionIcon({ selected, children }: { selected: boolean; children: ReactNode }) {
  const icon = useRef<HTMLSpanElement>(null);
  const previous = useRef(selected);
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    const changed = previous.current !== selected;
    previous.current = selected;
    if (!changed || reduced || !icon.current?.animate) return;
    const animation = icon.current.animate(
      [1, 1.12, 1].map(scale => ({ transform: `scale(${scale})`, easing: "cubic-bezier(.65,0,.35,1)" })),
      { duration: 320 },
    );
    return () => animation.cancel();
  }, [selected, reduced]);

  return <span ref={icon} aria-hidden className={cn("inline-flex shrink-0 motion-safe:transition-colors motion-safe:duration-[160ms]",
    !selected && "text-fg-grey-600 group-hover/reaction:text-fg-black")}>{children}</span>;
}

function RollingCount({ count }: { count: number }) {
  const reduced = useReducedMotion();
  const strip = useRef<HTMLSpanElement>(null);
  const previous = useRef<number | undefined>(undefined);
  const digits = count.toLocaleString("en-US", { useGrouping: false });

  useLayoutEffect(() => {
    const old = previous.current;
    const node = strip.current;
    if (reduced || !node?.animate || old === count) return;
    previous.current = count;
    const previousDigits = old?.toLocaleString("en-US", { useGrouping: false });
    const animations: Animation[] = [];
    for (const [index, digit] of Array.from(node.children).entries()) {
      if (previousDigits?.at(index - digits.length) === digits[index]) continue;
      animations.push(digit.animate([
        { transform: "translateY(70%)", opacity: 0, easing: "cubic-bezier(.85,0,.15,1)" },
        { transform: "none", opacity: 1, easing: "cubic-bezier(.85,0,.15,1)" },
      ], { duration: 400, fill: "both" }));
    }
    return () => animations.forEach(animation => animation.cancel());
  }, [count, digits, reduced]);

  // Keep the count snug to the icon, rounding only the complete string width.
  return <span ref={strip} dir="ltr" aria-hidden="true"
    className="inline-flex h-5 justify-end overflow-hidden pe-0.5 ps-1.5 text-[13px] font-medium tabular-nums leading-5 motion-safe:transition-[width] motion-safe:duration-[400ms] motion-safe:ease-[cubic-bezier(.85,0,.15,1)]"
    style={{ width: Math.round(digits.length * 8.44 + 8) }}>
    {Array.from(digits, (digit, index) => (
      <span key={digits.length - index} className="w-[8.44px] shrink-0 text-center">{digit}</span>
    ))}
  </span>;
}

/** Toggle reactions and animate each decimal place independently. */
export function ReactionBar({ counts, active, onToggle, locale = "zh", className }: ReactionBarProps) {
  const actions = [
    ["like", pick(locale, "点赞", "Like"), HeartLinear, HeartBoldDuotone],
    ["comment", pick(locale, "评论", "Comment"), ChatRoundLinear, ChatRoundLinear],
    ["repost", pick(locale, "转发", "Repost"), RoundTransferHorizontalLinear, RoundTransferHorizontalLinear],
    ["share", pick(locale, "分享", "Share"), PlainLinear, PlainBold],
  ] as const;
  return (
    <div role="group" aria-label={pick(locale, "互动", "Reactions")} className={cn("forge-surface-card inline-flex max-w-full flex-wrap items-center justify-center gap-1 align-middle", className)}>
      {actions.map(([kind, label, Idle, Filled]) => {
        const selected = active.includes(kind);
        const Icon = selected ? Filled : Idle;
        const raw = counts[kind];
        const count = raw === undefined ? undefined : Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : 0;
        return (
          <button key={kind} data-kind={kind} type="button" aria-pressed={selected} aria-label={count === undefined ? label : label + " " + count}
            className={cn("group/reaction relative inline-flex h-7 max-w-full cursor-pointer items-center justify-center rounded-md px-2 ring-1 ring-inset focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-safe:[transition:background-color_90ms_ease,box-shadow_160ms_ease,color_160ms_ease]", selected ? "bg-foreground text-background ring-foreground" : "text-fg-grey-700 ring-fg-grey-200 hover:text-fg-black hover:ring-fg-grey-400")}
            onClick={() => onToggle(kind, !selected)}>
            <ReactionIcon selected={selected}>
              <Icon size={16} color="currentColor" />
            </ReactionIcon>
            {count !== undefined && <RollingCount count={count} />}
          </button>
        );
      })}
    </div>
  );
}
