# kpi-chart

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/kpi-chart.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## KpiChart (value)

```ts
({ title, value, change, dates, dateLabels, series, formatOptions, numberLocale, locale, motion, className }: KpiChartProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `value` | 是 | `number` |  |
| `change` | 否 | `number \| undefined` |  |
| `dates` | 是 | `string[]` |  |
| `dateLabels` | 否 | `string[] \| undefined` | Optional full dates for the tooltip and spoken values. |
| `series` | 是 | `KpiSeries[]` |  |
| `formatOptions` | 否 | `Intl.NumberFormatOptions \| undefined` |  |
| `numberLocale` | 否 | `string \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## KpiChartProps (type)

```ts
export type KpiChartProps = {
  title: ReactNode;
  value: number;
  change?: number;
  dates: string[];
  /** Optional full dates for the tooltip and spoken values. */
  dateLabels?: string[];
  series: KpiSeries[];
  formatOptions?: Intl.NumberFormatOptions;
  numberLocale?: string;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## KpiSeries (type)

```ts
export type KpiSeries = { label: string; values: number[] };
```

## 选型

- 用 `KpiChart` 对比同一指标的多条时间序列。各序列按 `dates` 的顺序对齐。
- `value` 是当前指标，`change` 是相同单位的变化量。用 `formatOptions` 控制数字或货币格式。
- 聚焦图表后可用方向键或 Home、End 查看单日值。
