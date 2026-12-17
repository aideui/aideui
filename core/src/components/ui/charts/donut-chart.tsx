"use client";

import { useAnimatedChartValues } from "../../../internal/animated-chart-values";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { segmentFractions } from "../../../internal/chart-geometry";
import { buildConicGradient, ChartCenterText, rampColors, resolveColor } from "./chart-utils";
import { type AccentColor } from "../accent-utils";

interface DonutSegment {
  value: number;
  label?: string;
  disabled?: boolean;
  /** Optional override. When omitted, derived from `accent` ramp. */
  color?: string;
}

interface DonutChartProps {
  segments: DonutSegment[];
  /**
   * How values map onto the ring. `progress` reads each value as a percent of 100 and leaves the rest as track
   * (totals above 100 are normalized to a full ring). `composition` divides by the sum of enabled values so they
   * always fill the ring. Defaults to `progress` for a single segment and `composition` for several.
   * Static and interactive rendering share the same ratios.
   */
  mode?: "progress" | "composition";
  /** Renders individually focusable segments. Ratios still follow `mode`; this does not change the denominator. */
  interactive?: boolean;
  activeIndex?: number;
  onActiveIndexChange?: (index: number | undefined) => void;
  onSegmentToggle?: (index: number) => void;
  motion?: MotionPreference;
  ariaLabel?: string;
  /** Accent color drives segment colors when not explicitly set. Default "blue". */
  accent?: AccentColor;
  centerValue?: string;
  trend?: string;
  trendDirection?: "up" | "down";
  subtitle?: string;
  size?: "sm" | "md" | "lg";
  /** Optional track color for unfilled remainder. Defaults to gray (fg-grey-200). */
  trackColor?: string;
}

/** Largest gap between interactive arcs (percent of the ring). */
const MAX_ARC_GAP = 0.8;

/** Gap shrinks with the arc so a positive slice always keeps a positive length and arcs never overlap. */
function arcGap(percent: number, visibleCount: number) {
  return visibleCount > 1 && percent < 100 ? Math.min(MAX_ARC_GAP, percent * 0.1) : 0;
}

const sizeMap = {
  sm: { outer: "max-w-40", inner: "w-3/5 h-3/5" },
  md: { outer: "max-w-60", inner: "w-3/5 h-3/5" },
  lg: { outer: "max-w-72", inner: "w-3/5 h-3/5" },
};

function chartArcs(values: readonly number[], count: number) {
  let start = 0;
  return Array.from({ length: count }, (_, i) => {
    const fraction = Math.max(0, values[i] ?? 0);
    const arc = { start, fraction };
    start += fraction;
    return arc;
  });
}

export function DonutChart({
  segments,
  mode,
  interactive = false, activeIndex, onActiveIndexChange, onSegmentToggle, motion = "auto", ariaLabel = "分类占比",
  accent = "blue",
  centerValue,
  trend,
  trendDirection,
  subtitle,
  size = "md",
  trackColor,
}: DonutChartProps) {
  const fractions = segmentFractions(segments, mode ?? (segments.length === 1 ? "progress" : "composition"));
  // Starts are derived from the animated fractions so added or removed segments never sweep across their neighbours.
  const animatedFractions = useAnimatedChartValues(fractions, motion);
  const animatedArcs = chartArcs(animatedFractions, segments.length);
  const s = sizeMap[size];
  const rampFallback = rampColors(accent, segments.length);
  const visibleCount = fractions.filter(fraction => fraction > 0).length;
  const resolved = segments.map((seg, i) => ({
    value: fractions[i] * 100,
    color: seg.color ?? rampFallback[i],
  }));
  if (interactive) return <div className="flex w-full flex-col items-center"><div className={cn("relative w-full aspect-square", s.outer)}>
    <svg viewBox="0 0 216 216" className="h-full w-full overflow-visible" role="group" aria-label={ariaLabel} onPointerLeave={() => onActiveIndexChange?.(undefined)}>
      <circle cx="108" cy="108" r="80" fill="none" stroke={trackColor ? resolveColor(trackColor) : "var(--fg-grey-200)"} strokeWidth="24" />
      {segments.map((segment, i) => {
        const { start, fraction } = animatedArcs[i];
        const angle = (start + fraction / 2) * Math.PI * 2 - Math.PI / 2;
        const percent = fraction * 100;
        const isActive = activeIndex === i;
        return (
          <circle
            key={i}
            data-chart-segment={i}
            role="button"
            tabIndex={0}
            aria-label={`${segment.label ?? i + 1}: ${segment.value}`}
            aria-pressed={!segment.disabled}
            cx="108"
            cy="108"
            r="80"
            fill="none"
            stroke={resolveColor(segment.color ?? rampFallback[i])}
            strokeWidth="24"
            pathLength="100"
            strokeDasharray={`${percent > 0 ? percent - arcGap(percent, visibleCount) : 0} 100`}
            strokeDashoffset={-start * 100}
            transform={`translate(${isActive ? Math.cos(angle) * 6 : 0} ${isActive ? Math.sin(angle) * 6 : 0}) rotate(-90 108 108)`}
            style={{ cursor: "pointer", opacity: activeIndex !== undefined && !isActive ? 0.45 : 1 }}
            onPointerEnter={() => onActiveIndexChange?.(i)}
            onFocus={() => onActiveIndexChange?.(i)}
            onBlur={() => onActiveIndexChange?.(undefined)}
            onClick={() => onSegmentToggle?.(i)}
            onKeyDown={event => {
              if (event.key === " " || event.key === "Enter") {
                event.preventDefault();
                if (!event.repeat) onSegmentToggle?.(i);
              }
            }}
          />
        );
      })}
    </svg><div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><ChartCenterText centerValue={centerValue} trend={trend} trendDirection={trendDirection} /></div>
  </div>{subtitle && <div className="mt-2 text-sm text-fg-grey-700">{subtitle}</div>}</div>;
  return (
    <div className="flex w-full flex-col items-center">
      <div className={cn("relative w-full aspect-square rounded-full", s.outer)} style={{ background: buildConicGradient(resolved, { trackColor }) }}>
        <div className={cn("absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-background", s.inner)} />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <ChartCenterText centerValue={centerValue} trend={trend} trendDirection={trendDirection} />
        </div>
      </div>
      {subtitle && <div className="mt-2 text-sm text-fg-grey-700">{subtitle}</div>}
    </div>
  );
}
