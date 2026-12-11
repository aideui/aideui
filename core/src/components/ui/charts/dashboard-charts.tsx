"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRightUpLinear } from "../../../icons";
import { barDomain, divergingStack, maxOf, niceTicks, stackTotals } from "../../../internal/chart-geometry";
import type { MotionPreference } from "../../../lib/motion";

export type ChartTrend = "up" | "down";

export type GroupedBarPoint = {
  label: string;
  values: number[];
};

export type ChartMetricSeries = {
  label: string;
  colorClass: string;
  value?: string;
  trend?: ChartTrend;
  trendValue?: string;
};

export type GroupedBarTooltipItem = {
  label: string;
  value: string;
  colorClass: string;
  trend?: ChartTrend;
};

const defaultYAxis = ["$1.2k", "$1k", "$800", "$600", "$400", "$200", "0"];

function barPercent(value: number, max: number, scale: number) {
  return Math.max(8, Number.isFinite(value) ? (value / max) * scale : 0);
}

function TrendArrow({ trend }: { trend?: ChartTrend }) {
  if (!trend) return null;
  return (
    <span
      className={
        trend === "up"
          ? "inline-block size-0 border-x-[4px] border-b-[6px] border-x-transparent border-b-fg-green"
          : "inline-block size-0 border-x-[4px] border-t-[6px] border-x-transparent border-t-fg-red"
      }
    />
  );
}

export function ChartHeader({
  title,
  subtitle,
  tabs = [],
  activeTab,
  defaultTab,
  onTabChange,
  action,
}: {
  title: string;
  subtitle?: string;
  tabs?: string[];
  activeTab?: string;
  defaultTab?: string;
  onTabChange?: (tab: string) => void;
  action?: ReactNode;
}) {
  const [selected, setSelected] = useState(defaultTab ?? tabs[0]);
  const current = activeTab ?? selected;
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h3 className="text-sm font-medium leading-5 text-fg-black">{title}</h3>
        {subtitle && <p className="text-xs leading-4 text-fg-grey-700">{subtitle}</p>}
      </div>
      {action ?? (tabs.length > 0 && (
        <div className="inline-flex shrink-0 items-center gap-1 rounded-full bg-fg-grey-100 p-1 text-xs">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={tab === current}
              onClick={() => { setSelected(tab); onTabChange?.(tab); }}
              className={
                tab === current
                  ? "rounded-full bg-background px-3 py-1.5 font-semibold text-accent shadow-subtle"
                  : "rounded-full px-3 py-1.5 font-medium text-fg-grey-500"
              }
            >
              {tab}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

export function ChartMetricRow({ series }: { series: ChartMetricSeries[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      {series.map((item) => (
        <div key={item.label} className="flex items-center gap-2">
          <span className={`flex size-8 items-center justify-center rounded-full text-white ${item.colorClass}`}>
            <ArrowRightUpLinear size={16} />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-medium leading-4 text-fg-grey-500">{item.label}</div>
            <div className="flex items-center gap-2">
              <span className="text-base font-semibold leading-6 text-fg-black">{item.value}</span>
              {item.trend && (
                <span className={item.trend === "up" ? "text-xs font-medium text-fg-green-500" : "text-xs font-medium text-fg-red"}>
                  {item.trendValue ?? "10%"} <TrendArrow trend={item.trend} />
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export type GroupedBarLayout = "grouped" | "stacked";

const valueFormatter = new Intl.NumberFormat("zh-CN");
const defaultFormatValue = (value: number) => valueFormatter.format(value);

export function GroupedBarChart({
  data,
  series,
  activeIndex = 6,
  tooltipItems,
  yAxisLabels = defaultYAxis,
  heightClass = "h-56",
  layout = "grouped",
  showLegend = false,
  hiddenSeries,
  defaultHiddenSeries = [],
  onHiddenSeriesChange,
  showTooltip = false,
  formatValue = defaultFormatValue,
  totalLabel = "合计",
  emptyLabel = "所有系列已隐藏",
  motion = "auto",
}: {
  data: GroupedBarPoint[];
  series: ChartMetricSeries[];
  /** Highlighted category. While `showTooltip` is on, the hovered or focused category takes over. */
  activeIndex?: number;
  /** Static tooltip pinned above the chart. Prefer `showTooltip` for values that follow the pointer. */
  tooltipItems?: GroupedBarTooltipItem[];
  /** Axis labels from top to bottom. `"auto"` derives round ticks from the visible series and formats them with `formatValue`. */
  yAxisLabels?: string[] | "auto";
  heightClass?: string;
  /** `grouped` (default) places series side by side; `stacked` piles positive values up and negative values down from zero. */
  layout?: GroupedBarLayout;
  /** Renders the series as toggle buttons above the chart. */
  showLegend?: boolean;
  /** Controlled hidden series, matched by `series[].label`. */
  hiddenSeries?: string[];
  /** Series hidden on first render when `hiddenSeries` is not controlled. */
  defaultHiddenSeries?: string[];
  /** Receives the next hidden labels. The legend never hides the last visible series. */
  onHiddenSeriesChange?: (hiddenSeries: string[]) => void;
  /** Shows every visible series value for the hovered or focused category, plus the total when stacked. */
  showTooltip?: boolean;
  /** Formats tooltip values and `"auto"` axis ticks. */
  formatValue?: (value: number) => string;
  /** Tooltip label for the stacked total. */
  totalLabel?: string;
  /** Shown when a controlled `hiddenSeries` hides every series. */
  emptyLabel?: string;
  /** `auto` animates layout and visibility changes unless the system prefers reduced motion; `none` switches instantly. */
  motion?: MotionPreference;
}) {
  const [uncontrolledHidden, setUncontrolledHidden] = useState(defaultHiddenSeries);
  const [hoveredIndex, setHoveredIndex] = useState<number>();
  const hidden = hiddenSeries ?? uncontrolledHidden;
  const seriesCount = Math.max(series.length, maxOf(data.map((point) => point.values.length), 0));
  const labels = Array.from({ length: seriesCount }, (_, index) => series[index]?.label ?? String(index));
  const visible = labels.map((label) => !hidden.includes(label));
  const visibleCount = visible.filter(Boolean).length;
  const matrix = labels.map((_, seriesIndex) => data.map((point) => (visible[seriesIndex] ? point.values[seriesIndex] ?? NaN : NaN)));
  const stacked = layout === "stacked";
  const stacks = divergingStack(matrix);
  const totals = stackTotals(matrix);
  const autoAxis = yAxisLabels === "auto";
  const rawDomain = barDomain(matrix, layout);
  const ticks = autoAxis ? niceTicks(rawDomain) : [];
  const [min, max] = autoAxis ? [ticks[0], ticks[ticks.length - 1]] : [rawDomain[0], stacked ? rawDomain[1] : Math.max(rawDomain[1], 1)];
  const range = max - min;
  const toPercent = (value: number) => ((value - min) / range) * 100;
  const highlighted = showTooltip && hoveredIndex !== undefined ? hoveredIndex : activeIndex;

  function barStyle(pointIndex: number, seriesIndex: number, value: number, barsInPoint: number): CSSProperties {
    const segment = stacks[seriesIndex][pointIndex];
    if (!visible[seriesIndex]) {
      return { height: "0%", bottom: `${toPercent(stacked ? segment.start : 0)}%`, width: 0, marginLeft: "-0.5rem", opacity: 0 };
    }
    if (stacked) {
      const visibleBefore = visible.slice(0, seriesIndex).filter(Boolean).length;
      const visibleInPoint = visible.slice(0, barsInPoint).filter(Boolean).length;
      const offset = visibleBefore - (visibleInPoint - 1) / 2;
      return { height: `${toPercent(segment.end) - toPercent(segment.start)}%`, bottom: `${toPercent(segment.start)}%`, translate: `calc(${-offset} * (100% + 0.5rem)) 0` };
    }
    const reading = Number.isFinite(value) ? value : 0;
    const bottom = toPercent(Math.min(0, reading));
    const height = (Math.abs(reading) / range) * 100;
    return { height: `${min === 0 ? Math.max(8, height) : height}%`, ...(bottom ? { bottom: `${bottom}%` } : {}) };
  }

  function toggleSeries(label: string) {
    const showing = !hidden.includes(label);
    if (showing && visibleCount <= 1) return;
    const next = showing ? [...hidden, label] : hidden.filter((item) => item !== label);
    if (hiddenSeries === undefined) setUncontrolledHidden(next);
    onHiddenSeriesChange?.(next);
  }

  const visibleReadings = (point: GroupedBarPoint) =>
    labels.flatMap((label, seriesIndex) => (visible[seriesIndex] && seriesIndex < point.values.length ? [{ label, seriesIndex, value: point.values[seriesIndex] }] : []));
  const display = (value: number) => (Number.isFinite(value) ? formatValue(value) : "—");

  const chart = (
    <div className={`relative grid grid-cols-[44px_1fr] gap-3 ${heightClass}`}>
      {autoAxis ? (
        <div className="relative h-full text-xs font-medium text-fg-grey-700">
          <div className="absolute inset-x-0 top-[34px] bottom-8">
            {ticks.map((tick, index) => (
              <span key={index} className="absolute left-0 -translate-y-1/2 leading-4" style={{ top: `${100 - toPercent(tick)}%` }}>
                {formatValue(tick)}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex h-full flex-col justify-between py-2 text-xs font-medium text-fg-grey-700">
          {yAxisLabels.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      )}

      <div className="relative flex h-full items-end gap-3 overflow-hidden pt-8">
        {autoAxis ? (
          <div className="absolute inset-x-0 top-[34px] bottom-8">
            {ticks.map((tick, index) => (
              <span
                key={index}
                className={tick === 0 && min < 0 ? "absolute inset-x-0 border-t border-fg-grey-300" : "absolute inset-x-0 border-t border-dashed border-fg-grey-200"}
                style={{ top: `${100 - toPercent(tick)}%` }}
              />
            ))}
          </div>
        ) : (
          <div className="absolute inset-x-0 top-8 bottom-9 flex flex-col justify-between">
            {yAxisLabels.map((label) => (
              <span key={label} className="border-t border-dashed border-fg-grey-200" />
            ))}
          </div>
        )}

        {tooltipItems && (
          <div className="absolute left-1/2 top-3 z-20 min-w-36 -translate-x-1/2 rounded-xl bg-fg-black px-3 py-2 text-white shadow-elevated">
            <div className="flex flex-col gap-2">
              {tooltipItems.map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-3 text-xs">
                  <span className="flex items-center gap-2 text-white/70">
                    <span className={`size-2.5 rounded-full ${item.colorClass}`} />
                    {item.label}
                  </span>
                  <span className="font-medium">
                    {item.value} <TrendArrow trend={item.trend} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {seriesCount > 0 && visibleCount === 0 && (
          <div className="absolute inset-0 z-20 flex items-center justify-center text-sm font-medium text-fg-grey-700">{emptyLabel}</div>
        )}

        {data.map((point, pointIndex) => {
          const readings = visibleReadings(point);
          const summary = [
            point.label,
            ...readings.map((reading) => `${reading.label} ${display(reading.value)}`),
            ...(stacked && readings.length ? [`${totalLabel} ${display(totals[pointIndex])}`] : []),
          ].join("，");
          return (
            <div
              key={point.label}
              className={
                showTooltip
                  ? "relative z-10 flex h-full flex-1 flex-col justify-end gap-3 rounded-lg outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg-blue"
                  : "relative z-10 flex h-full flex-1 flex-col justify-end gap-3"
              }
              {...(showTooltip
                ? {
                    tabIndex: 0,
                    "aria-label": summary,
                    onPointerEnter: () => setHoveredIndex(pointIndex),
                    onPointerLeave: () => setHoveredIndex(undefined),
                    onFocus: () => setHoveredIndex(pointIndex),
                    onBlur: () => setHoveredIndex(undefined),
                  }
                : {})}
            >
              {pointIndex === highlighted && (
                <span className="absolute inset-y-8 left-1/2 w-12 -translate-x-1/2 bg-accent-soft" />
              )}
              {showTooltip && hoveredIndex === pointIndex && readings.length > 0 && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-0 z-30 min-w-32 whitespace-nowrap rounded-xl bg-fg-black px-3 py-2 text-fg-white shadow-elevated ${
                    pointIndex === 0 ? "left-0" : pointIndex === data.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2"
                  }`}
                >
                  <div className="mb-1.5 text-xs font-medium">{point.label}</div>
                  <div className="flex flex-col gap-1.5">
                    {readings.map((reading) => (
                      <div key={reading.label} className="flex items-center justify-between gap-4 text-xs">
                        <span className="flex items-center gap-2 text-fg-white/70">
                          <span className={`size-2.5 rounded-full ${series[reading.seriesIndex]?.colorClass ?? "bg-accent"}`} />
                          {reading.label}
                        </span>
                        <span className="font-medium tabular-nums">{display(reading.value)}</span>
                      </div>
                    ))}
                  </div>
                  {stacked && (
                    <div className="mt-1.5 flex items-center justify-between gap-4 border-t border-fg-white/15 pt-1.5 text-xs">
                      <span className="text-fg-white/70">{totalLabel}</span>
                      <span className="font-semibold tabular-nums">{display(totals[pointIndex])}</span>
                    </div>
                  )}
                </div>
              )}
              <div className="relative z-10 flex h-[calc(100%-34px)] items-end justify-center gap-2">
                {point.values.map((value, seriesIndex) => (
                  <span
                    key={`${point.label}-${series[seriesIndex]?.label ?? seriesIndex}`}
                    className={`forge-bar-segment relative bottom-0 w-3 ${stacked ? "rounded-sm" : "rounded-full"} ${series[seriesIndex]?.colorClass ?? "bg-accent"}`}
                    style={barStyle(pointIndex, seriesIndex, value, point.values.length)}
                    data-motion={motion}
                  />
                ))}
              </div>
              <div className={pointIndex === highlighted ? "relative z-10 text-center text-sm font-medium text-accent" : "relative z-10 text-center text-sm font-medium text-fg-grey-700"}>
                {point.label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  if (!showLegend) return chart;

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="系列显隐" className="flex flex-wrap items-center gap-1">
        {labels.map((label, seriesIndex) => {
          const isVisible = visible[seriesIndex];
          const locked = isVisible && visibleCount <= 1;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={isVisible}
              aria-disabled={locked || undefined}
              title={locked ? "至少保留一个系列" : undefined}
              onClick={() => toggleSeries(label)}
              className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-medium leading-4 outline-none transition-colors hover:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg-blue ${
                isVisible ? "text-fg-grey-700" : "text-fg-grey-500"
              } ${locked ? "cursor-not-allowed" : ""}`}
            >
              <span aria-hidden="true" className={`size-2.5 rounded-full ${isVisible ? series[seriesIndex]?.colorClass ?? "bg-accent" : "bg-fg-grey-300"}`} />
              <span className={isVisible ? undefined : "line-through"}>{label}</span>
            </button>
          );
        })}
      </div>
      {chart}
    </div>
  );
}

export function DivergingBarChart({
  data,
  upperColor = "bg-fg-blue",
  lowerColor = "bg-fg-red",
  activeIndex = 6,
  tooltipUpperValue = "$680",
  tooltipLowerValue = "$280",
  heightClass = "h-56",
  upperLabel = "Income",
  lowerLabel = "Expenses",
}: {
  upperLabel?: string;
  lowerLabel?: string;
  data: { label: string; upperValue: number; lowerValue: number }[];
  upperColor?: string;
  lowerColor?: string;
  activeIndex?: number;
  tooltipUpperValue?: string;
  tooltipLowerValue?: string;
  heightClass?: string;
}) {
  const max = maxOf(data.flatMap((item) => [item.upperValue, item.lowerValue]), 1);

  return (
    <div className={`relative flex items-center gap-3 overflow-hidden ${heightClass}`}>
      <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-fg-grey-200" />
      <div className="absolute inset-x-0 top-6 bottom-8 flex flex-col justify-between">
        {Array.from({ length: 5 }).map((_, index) => (
          <span key={index} className="border-t border-dashed border-fg-grey-100" />
        ))}
      </div>
      <div className="absolute left-1/2 top-6 z-20 min-w-32 -translate-x-1/2 rounded-xl bg-fg-black px-3 py-2 text-white shadow-elevated">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="flex items-center gap-2 text-white/70"><span className={`size-2.5 rounded-full ${upperColor}`} />{upperLabel}</span>
          <span className="font-medium">{tooltipUpperValue}</span>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-3 text-xs">
          <span className="flex items-center gap-2 text-white/70"><span className={`size-2.5 rounded-full ${lowerColor}`} />{lowerLabel}</span>
          <span className="font-medium">{tooltipLowerValue}</span>
        </div>
      </div>
      {data.map((item, index) => (
        <div key={item.label} className="relative z-10 flex h-full flex-1 flex-col items-center justify-center">
          {index === activeIndex && <span className="absolute inset-y-6 w-12 bg-accent-soft" />}
          <span className={`relative z-10 mb-1 w-3 rounded-full ${upperColor}`} style={{ height: `${barPercent(item.upperValue, max, 42)}%` }} />
          <span className={`relative z-10 mt-1 w-3 rounded-full ${lowerColor}`} style={{ height: `${barPercent(item.lowerValue, max, 42)}%` }} />
          <span className={index === activeIndex ? "absolute bottom-0 text-sm font-medium text-accent" : "absolute bottom-0 text-sm font-medium text-fg-grey-700"}>
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
}

export type ChartHeaderProps = Parameters<typeof ChartHeader>[0];
export type ChartMetricRowProps = Parameters<typeof ChartMetricRow>[0];
export type GroupedBarChartProps = Parameters<typeof GroupedBarChart>[0];
export type DivergingBarChartProps = Parameters<typeof DivergingBarChart>[0];
