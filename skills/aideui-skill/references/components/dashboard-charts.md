# dashboard-charts

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/charts/dashboard-charts.tsx`；core **0.15.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ChartHeader (value)

```ts
({ title, subtitle, tabs, activeTab, defaultTab, onTabChange, action, }: { title: string; subtitle?: string; tabs?: string[]; activeTab?: string; defaultTab?: string; onTabChange?: (tab: string) => void; action?: ReactNode; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `subtitle` | 否 | `string \| undefined` |  |
| `tabs` | 否 | `string[] \| undefined` |  |
| `activeTab` | 否 | `string \| undefined` |  |
| `defaultTab` | 否 | `string \| undefined` |  |
| `onTabChange` | 否 | `((tab: string) => void) \| undefined` |  |
| `action` | 否 | `ReactNode` |  |

## ChartHeaderProps (type)

```ts
export type ChartHeaderProps = Parameters<typeof ChartHeader>[0];
```

## ChartMetricRow (value)

```ts
({ series }: { series: ChartMetricSeries[]; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `series` | 是 | `ChartMetricSeries[]` |  |

## ChartMetricRowProps (type)

```ts
export type ChartMetricRowProps = Parameters<typeof ChartMetricRow>[0];
```

## ChartMetricSeries (type)

```ts
export type ChartMetricSeries = {
  /** Stable identity for legend toggles and `hiddenSeries`. Defaults to `label`; set it when labels repeat. */
  id?: string;
  label: string;
  colorClass: string;
  value?: string;
  trend?: ChartTrend;
  trendValue?: string;
};
```

## ChartTrend (type)

```ts
export type ChartTrend = "up" | "down";
```

## DivergingBarChart (value)

```ts
({ data, upperColor, lowerColor, activeIndex, tooltipUpperValue, tooltipLowerValue, heightClass, upperLabel, lowerLabel, }: { upperLabel?: string; lowerLabel?: string; data: { label: string; upperValue: number; lowerValue: number; }[]; upperColor?: string; lowerColor?: string; activeIndex?: number; tooltipUpperValue?: string; tooltipLowerValue?: string; heightClass?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `upperLabel` | 否 | `string \| undefined` |  |
| `lowerLabel` | 否 | `string \| undefined` |  |
| `data` | 是 | `{ label: string; upperValue: number; lowerValue: number; }[]` |  |
| `upperColor` | 否 | `string \| undefined` |  |
| `lowerColor` | 否 | `string \| undefined` |  |
| `activeIndex` | 否 | `number \| undefined` |  |
| `tooltipUpperValue` | 否 | `string \| undefined` |  |
| `tooltipLowerValue` | 否 | `string \| undefined` |  |
| `heightClass` | 否 | `string \| undefined` |  |

## DivergingBarChartProps (type)

```ts
export type DivergingBarChartProps = Parameters<typeof DivergingBarChart>[0];
```

## GroupedBarChart (value)

```ts
({ data, series, activeIndex, tooltipItems, yAxisLabels, heightClass, layout, showLegend, hiddenSeries, defaultHiddenSeries, onHiddenSeriesChange, showTooltip, formatValue, totalLabel, emptyLabel, locale, motion, }: { data: GroupedBarPoint[]; series: ChartMetricSeries[]; activeIndex?: number; tooltipItems?: GroupedBarTooltipItem[]; yAxisLabels?: string[] | "auto"; heightClass?: string; layout?: GroupedBarLayout; showLegend?: boolean; hiddenSeries?: string[]; defaultHiddenSeries?: string[]; onHiddenSeriesChange?: (hiddenSeries: string[]) => void; showTooltip?: boolean; formatValue?: (value: number) => string; totalLabel?: string; emptyLabel?: string; locale?: "zh" | "en"; motion?: MotionPreference; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `data` | 是 | `GroupedBarPoint[]` |  |
| `series` | 是 | `ChartMetricSeries[]` |  |
| `activeIndex` | 否 | `number \| undefined` | Highlighted category. While `showTooltip` is on, the hovered or focused category takes over. |
| `tooltipItems` | 否 | `GroupedBarTooltipItem[] \| undefined` | Static tooltip pinned above the chart. Prefer `showTooltip` for values that follow the pointer. |
| `yAxisLabels` | 否 | `string[] \| "auto" \| undefined` | Axis labels from top to bottom. `"auto"` derives round ticks from the visible series, formats them with `formatValue` and draws bars from a zero baseline. |
| `heightClass` | 否 | `string \| undefined` |  |
| `layout` | 否 | `GroupedBarLayout \| undefined` | `grouped` (default) places series side by side; `stacked` piles positive values up and negative values down from zero. |
| `showLegend` | 否 | `boolean \| undefined` | Renders the series as toggle buttons above the chart. |
| `hiddenSeries` | 否 | `string[] \| undefined` | Controlled hidden series, matched by `series[].id` (falls back to `label`). |
| `defaultHiddenSeries` | 否 | `string[] \| undefined` | Series hidden on first render when `hiddenSeries` is not controlled. |
| `onHiddenSeriesChange` | 否 | `((hiddenSeries: string[]) => void) \| undefined` | Receives the next hidden series ids. The legend never hides the last visible series. |
| `showTooltip` | 否 | `boolean \| undefined` | Shows every visible series value for the hovered or focused category, plus the total when stacked. |
| `formatValue` | 否 | `((value: number) => string) \| undefined` | Formats tooltip values and `"auto"` axis ticks. Default: locale number format. |
| `totalLabel` | 否 | `string \| undefined` | Tooltip label for the stacked total. Default follows `locale`. |
| `emptyLabel` | 否 | `string \| undefined` | Shown when a controlled `hiddenSeries` hides every series. Default follows `locale`. |
| `locale` | 否 | `"zh" \| "en" \| undefined` | Language of the built-in legend, tooltip and empty-state text. |
| `motion` | 否 | `MotionPreference \| undefined` | `auto` animates layout and visibility changes unless the system prefers reduced motion; `none` switches instantly. |

## GroupedBarChartProps (type)

```ts
export type GroupedBarChartProps = Parameters<typeof GroupedBarChart>[0];
```

## GroupedBarLayout (type)

```ts
export type GroupedBarLayout = "grouped" | "stacked";
```

## GroupedBarPoint (type)

```ts
export type GroupedBarPoint = {
  label: string;
  values: number[];
};
```

## GroupedBarTooltipItem (type)

```ts
export type GroupedBarTooltipItem = {
  label: string;
  value: string;
  colorClass: string;
  trend?: ChartTrend;
};
```

## 选型建议

ChartHeader 为可控/非可控页签标题；ChartMetricRow 为指标与趋势；GroupedBarChart 为多系列柱，`layout` 切换分组/堆叠（堆叠时正值向上、负值向下分开堆），`showLegend` 配 `hiddenSeries`/`onHiddenSeriesChange`（或 `defaultHiddenSeries`）点击图例显隐系列且至少保留一个，系列按 `series[].id` 识别（缺省用 `label`，重名时须传 `id`），`yAxisLabels="auto"` 按可见系列重算刻度并从零基线画柱（不传新参数时保持原外观），`locale` 切换内置文案，`showTooltip` 悬停/聚焦显示各系列值与堆叠合计；DivergingBarChart 为上下柱。均保留模板样式，非交互图形编辑器。数据、颜色、轴与趋势文案由调用方提供；示例见 /cases/dashboard-kit。

导入自 `@aideui/core`；交互示例 `/cases/dashboard-kit`，Blocks 画廊 `/blocks`。源码实现不等于截图验收或 npm 已发布。
