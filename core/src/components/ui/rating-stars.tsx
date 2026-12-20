"use client";

import { useRef, useState } from "react";
import { StarBold, LikeLinear, DislikeLinear } from "../../icons";
import { useInheritedDisabled } from "../../internal/disabled-scope";
import { useReducedMotion } from "../../internal/motion";
import { useAgentControl } from "../../lib/agent-control";
import type { MotionPreference } from "../../lib/motion";

export type RatingStarsSize = "sm" | "md" | "lg";
const sizeMap: Record<RatingStarsSize, { icon: number; text: string }> = {
  sm: { icon: 12, text: "text-xs leading-4" },
  md: { icon: 16, text: "text-sm leading-5" },
  lg: { icon: 20, text: "text-base leading-6" },
};

export function RatingStars({ value, total = 5, showValue = true, size = "md", className = "", onChange, readOnly = !onChange, disabled: ownDisabled = false, locale = "zh", ariaLabel, clearable = false, motion = "auto" }: {
  value: number; total?: number; showValue?: boolean; size?: RatingStarsSize; className?: string;
  /** Omit to keep the original read-only rating. */
  onChange?: (value: number) => void;
  clearable?: boolean; readOnly?: boolean; disabled?: boolean; locale?: "zh" | "en"; ariaLabel?: string; motion?: MotionPreference;
}) {
  const disabled = useInheritedDisabled(ownDisabled);
  const [preview, setPreview] = useState<number | null>(null);
  const reduced = useReducedMotion(motion);
  const s = sizeMap[size];
  const count = Number.isFinite(total) ? Math.max(1, Math.floor(total)) : 5;
  const current = Number.isFinite(value) ? Math.min(count, Math.max(0, value)) : 0;
  const interactive = !readOnly && Boolean(onChange);
  const shown = interactive && !disabled ? preview ?? current : current;
  const filled = Math.floor(shown);
  const text = locale === "zh" ? `${current} / ${count} 星` : `${current} of ${count} stars`;
  const select = (next: number) => { if (interactive && !disabled) onChange?.(Math.min(count, Math.max(0, next))); };
  const sliderRef = useRef<HTMLDivElement>(null);
  useAgentControl(sliderRef, { kind: "rating", value: current, min: 0, max: count, step: 1, disabled, set: next => select(Number(next)) }, interactive);
  return <div className={`inline-flex items-center gap-1 ${className}`} data-motion={reduced ? "none" : motion}>
    {showValue && <span className={`${s.text} font-medium text-fg-grey-700 tracking-fg`}>{current.toFixed(1)}/{count}</span>}
    <div ref={sliderRef} className="inline-flex items-center gap-1" role={interactive ? "slider" : !showValue ? "img" : undefined} tabIndex={interactive && !disabled ? 0 : undefined}
      aria-label={interactive ? ariaLabel ?? (locale === "zh" ? "评分" : "Rating") : !showValue ? ariaLabel ?? text : undefined}
      aria-valuemin={interactive ? 0 : undefined} aria-valuemax={interactive ? count : undefined} aria-valuenow={interactive ? current : undefined}
      aria-valuetext={interactive ? text : undefined} aria-disabled={interactive ? disabled : undefined}
      onPointerLeave={() => setPreview(null)} onBlur={() => setPreview(null)}
      onKeyDown={event => { if (!interactive || disabled) return; const keys: Record<string, number> = { ArrowRight: current + 1, ArrowUp: current + 1, ArrowLeft: current - 1, ArrowDown: current - 1, Home: 0, End: count }; const next = keys[event.key] ?? (/^\d$/.test(event.key) ? Number(event.key) : undefined); if (next !== undefined) { event.preventDefault(); setPreview(null); select(next); } }}>
      {Array.from({ length: count }, (_, index) => {
        const fraction = index === filled ? shown - filled : 0;
        const star = <span className="relative inline-flex" aria-hidden>
          <StarBold size={s.icon} color={index < filled ? "var(--fg-yellow)" : "var(--fg-grey-200)"} />
          {fraction > 0 && <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: fraction * 100 + "%" }}>
            <StarBold size={s.icon} className="max-w-none" color="var(--fg-yellow)" />
          </span>}
        </span>;
        return interactive ? <span key={index} aria-hidden="true"
          onPointerEnter={event => { if (!disabled && event.pointerType !== "touch") setPreview(index + 1); }}
          onPointerDown={event => event.preventDefault()}
          onClick={() => {
            if (disabled) return;
            sliderRef.current?.focus({ preventScroll: true });
            setPreview(null);
            select(clearable && current === index + 1 ? 0 : index + 1);
          }} className={`forge-rating-star inline-flex p-1 ${disabled ? "opacity-50" : "cursor-pointer"}`} data-filled={index < filled}>
          {star}
        </span> : <span key={index} className="inline-flex">{star}</span>;
      })}
    </div>
  </div>;
}

export function RatingThumbs({ value, onChange, disabled: ownDisabled, locale = "zh" }: {
  value: "up" | "down" | null;
  onChange: (value: "up" | "down" | null) => void;
  disabled?: boolean;
  locale?: "zh" | "en";
}) {
  const disabled = useInheritedDisabled(ownDisabled);
  const [last, setLast] = useState<"up" | "down">("up");
  const en = locale === "en";
  return <div role="group" aria-label={en ? "Answer feedback" : "回答反馈"} className="inline-flex gap-1">
    {(["up", "down"] as const).map((choice, index) => <button key={choice} type="button" disabled={disabled}
      aria-label={(en ? ["Helpful", "Not helpful"] : ["有帮助", "没帮助"])[index]}
      aria-pressed={value === choice} onFocus={() => setLast(choice)} tabIndex={(value ?? last) === choice ? 0 : -1}
      onClick={() => onChange(value === choice ? null : choice)}
      onKeyDown={event => {
        if (!["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === "Home" ? 0 : event.key === "End" ? 1 : 1 - index;
        event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
        onChange(next === 0 ? "up" : "down");
      }}
      className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-fg-grey-800 hover:bg-fg-grey-100 aria-pressed:bg-fg-grey-100 aria-pressed:text-fg-blue disabled:cursor-default disabled:opacity-50">
      {choice === "up" ? <LikeLinear size={16} /> : <DislikeLinear size={16} />}
    </button>)}
  </div>;
}
