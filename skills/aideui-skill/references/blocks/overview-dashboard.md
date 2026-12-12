# 经营概览

分类：看板首屏。将关键指标、收支趋势与收入构成集中在一个完整的经营首屏。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.14.1；组件：BarChartStatCard、Button、ChartHeader、ChartMetricRow、DonutChart、GroupedBarChart、LineChartStatCard、Panel、cn。

## 最小可用示例

```tsx
import { OverviewDashboard } from "@/components/blocks/overview-dashboard";

export default function Example() {
  return (<OverviewDashboard title="经营概览" description="知行科技 · 本周经营情况" />);
}
```

## OverviewDashboard Props

| Prop | 必填 | Type |
|---|---|---|
| title | 否 | `string \| undefined` |
| description | 否 | `string \| undefined` |
| periodLabel | 否 | `string \| undefined` |
| metrics | 否 | `OverviewMetric[] \| undefined` |
| trend | 否 | `{ data: import("@aideui/core").GroupedBarPoint[]; series: import("@aideui/core").ChartMetricSeries[]; activeIndex?: number; tooltipItems?: import("@aideui/core").GroupedBarTooltipItem[]; yAxisLabels?: string[] \| "auto"; heightClass?: string; layout?: import("@aideui/core").GroupedBarLayout; showLegend?: boolean; hiddenSeries?: string[]; defaultHiddenSeries?: string[]; onHiddenSeriesChange?: (hiddenSeries: string[]) => void; showTooltip?: boolean; formatValue?: (value: number) => string; totalLabel?: string; emptyLabel?: string; locale?: "zh" \| "en"; motion?: import("@aideui/core").MotionPreference; } \| undefined` |
| composition | 否 | `DonutChartProps \| undefined` |
| onExport | 否 | `(() => void) \| undefined` |
| className | 否 | `string \| undefined` |
