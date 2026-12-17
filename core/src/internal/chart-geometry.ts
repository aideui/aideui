/** Geometry is kept independent of presentation so domains, stacking and intervals agree. */
export type ChartPoint = [number, number];
/** Finite extremes without spreading into Math.max/min, which overflows the call stack on large series. */
export function maxOf(values: number[], floor = -Infinity) {
  return values.reduce((max, value) => (Number.isFinite(value) && value > max ? value : max), floor);
}
export function minOf(values: number[], ceiling = Infinity) {
  return values.reduce((min, value) => (Number.isFinite(value) && value < min ? value : min), ceiling);
}
export function chartDomain(values: number[], domain?: [number, number]): [number, number] {
  if (domain && Number.isFinite(domain[0]) && Number.isFinite(domain[1]) && domain[1] > domain[0]) return domain;
  const valid = values.filter(Number.isFinite);
  const min = valid.length ? minOf(valid) : 0, max = valid.length ? maxOf(valid) : 1;
  return min === max ? min > 0 ? [0, max] : min < 0 ? [min - Math.abs(min) * .1, max + Math.abs(max) * .1] : [0, 1] : [min, max];
}
export function chartPoints(data: number[], domain: [number, number], width = 400, height = 120): ChartPoint[] {
  const [min, max] = chartDomain(data, domain);
  return data.map((value, index) => [data.length === 1 ? width / 2 : index / Math.max(1, data.length - 1) * width, height - (Math.max(min, Math.min(max, Number.isFinite(value) ? value : min)) - min) / (max - min) * height]);
}
export function linePath(points: ChartPoint[]) { return points.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" "); }
export function bandPath(upper: ChartPoint[], lower: ChartPoint[]) { return upper.length && upper.length === lower.length ? `${linePath(upper)} ${linePath([...lower].reverse()).replace(/^M/, "L")} Z` : ""; }
export function stackedBounds(series: number[][]) {
  const totals: number[] = [];
  return series.map(values => { const lower = values.map((_, index) => totals[index] ?? 0); const upper = values.map((value, index) => totals[index] = lower[index] + Math.max(0, Number.isFinite(value) ? value : 0)); return { lower, upper }; });
}
/** Disabled, zero, negative and non-finite values contribute nothing; scaling by the max keeps huge sums finite. */
export function segmentFractions(segments: { value: number; disabled?: boolean }[], mode: "progress" | "composition" = "progress") {
  const values = segments.map(segment => !segment.disabled && Number.isFinite(segment.value) && segment.value > 0 ? segment.value : 0);
  const max = maxOf(values, 0);
  const scaled = values.map(value => max ? value / max : 0);
  const scaledTotal = scaled.reduce((sum, value) => sum + value, 0);
  const normalize = mode === "composition" || scaledTotal * max > 100;
  return values.map((value, index) => !value ? 0 : normalize ? scaled[index] / scaledTotal : value / 100);
}

export function ringFractions(values: number[]) { const valid = values.map(value => Math.max(0, Number.isFinite(value) ? value : 0)); const total = valid.reduce((sum, value) => sum + value, 0); let start = 0; return valid.map(value => { const fraction = total ? value / total : 0; const result = { start, fraction }; start += fraction; return result; }); }
export type BarSegment = { start: number; end: number };
/** Sums that would overflow saturate at ±Number.MAX_VALUE so every stack stays drawable. */
function finiteSum(total: number, value: number) {
  const sum = total + value;
  return Number.isFinite(sum) ? sum : sum > 0 ? Number.MAX_VALUE : -Number.MAX_VALUE;
}
/** Positive values stack upward from zero and negative values downward, each with its own running total. */
export function divergingStack(series: number[][]): BarSegment[][] {
  const positive: number[] = [], negative: number[] = [];
  return series.map(values => values.map((value, index) => {
    const reading = Number.isFinite(value) ? value : 0;
    if (reading >= 0) { const start = positive[index] ?? 0; positive[index] = finiteSum(start, reading); return { start, end: positive[index] }; }
    const end = negative[index] ?? 0; negative[index] = finiteSum(end, reading); return { start: negative[index], end };
  }));
}
export function stackTotals(series: number[][]) {
  const totals: number[] = [];
  series.forEach(values => values.forEach((value, index) => { totals[index] = finiteSum(totals[index] ?? 0, Number.isFinite(value) ? value : 0); }));
  return Array.from(totals, total => total ?? 0);
}
/** Always finite, contains zero and has max > min, so bars grow from a shared baseline. */
export function barDomain(series: number[][], layout: "grouped" | "stacked"): [number, number] {
  const values = layout === "stacked" ? divergingStack(series).flat().flatMap(segment => [segment.start, segment.end]) : series.flat();
  const min = Math.min(0, minOf(values, 0)), max = Math.max(0, maxOf(values, 0));
  return min === max ? [0, 1] : [min, max];
}
function niceStep(rough: number) {
  const magnitude = 10 ** Math.floor(Math.log10(rough)), normalized = rough / magnitude;
  return (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10) * magnitude;
}
/** Round ticks covering the domain; the first and last tick become the drawn domain. Falls back to the domain ends when rounding is not representable. */
export function niceTicks([min, max]: [number, number], count = 5): number[] {
  if (!(Number.isFinite(min) && Number.isFinite(max)) || max <= min) return [0, 1];
  const fallback = [min, max];
  const span = max - min;
  if (!Number.isFinite(span)) return fallback;
  const step = niceStep(span / Math.max(1, count - 1));
  if (!Number.isFinite(step) || step <= 0) return fallback;
  const first = Math.floor(min / step), last = Math.ceil(max / step);
  if (!Number.isFinite(first) || !Number.isFinite(last) || last - first < 1 || last - first > 50) return fallback;
  const ticks = Array.from({ length: last - first + 1 }, (_, index) => Number(((first + index) * step).toPrecision(12)));
  return ticks.every(Number.isFinite) && ticks[0] <= min && ticks[ticks.length - 1] >= max && ticks[0] < ticks[ticks.length - 1] ? ticks : fallback;
}
