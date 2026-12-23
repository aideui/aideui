# trend-chart

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/trend-chart.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## TrendChart (value)

```ts
({ label, points, variant, activeIndex, onActiveIndexChange, formatOptions, locale, motion, className }: TrendChartProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `label` | 是 | `string` |  |
| `points` | 是 | `TrendPoint[]` |  |
| `variant` | 否 | `"line" \| "area" \| "bar" \| "sparkline" \| undefined` |  |
| `activeIndex` | 否 | `number \| null \| undefined` | Pass null when no point is active in a synchronized group. |
| `onActiveIndexChange` | 否 | `((index: number \| null) => void) \| undefined` |  |
| `formatOptions` | 否 | `Intl.NumberFormatOptions \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## TrendChartProps (type)

```ts
export type TrendChartProps = {
  label: string;
  points: TrendPoint[];
  variant?: "line" | "area" | "bar" | "sparkline";
  /** Pass null when no point is active in a synchronized group. */
  activeIndex?: number | null;
  onActiveIndexChange?: (index: number | null) => void;
  formatOptions?: Intl.NumberFormatOptions;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## TrendPoint (type)

```ts
export type TrendPoint = { label: string; detailLabel?: string; value: number; previous?: number };
```

## 选型

- 用 `TrendChart` 比较本期和上期。每个点的 `previous` 对应上期同一天的值。
- 折线、面积和柱状图可共用数据。小卡片使用 `sparkline` 隐藏日期轴。
- 多图联动时，把同一份 `activeIndex` 和更新回调传给日期对齐的图表。切换范围时清空索引。
