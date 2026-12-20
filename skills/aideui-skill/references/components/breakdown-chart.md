# breakdown-chart

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/breakdown-chart.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## BreakdownChart (value)

```ts
({ title, records, locale, motion, className }: BreakdownChartProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `records` | 是 | `BreakdownRecord[]` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## BreakdownChartProps (type)

```ts
export type BreakdownChartProps = {
  title: ReactNode;
  records: BreakdownRecord[];
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## BreakdownRecord (type)

```ts
export type BreakdownRecord = {
  dimensions: Record<string, string>;
  /** Non-negative measures keyed by their display labels. */
  measures: Record<string, number>;
};
```

## 选型

- 用 `BreakdownChart` 查看任务、工时等可相加指标在不同分组中的构成。
- 每条记录提供至少两个维度和一个非负指标。维度名和指标名会直接显示在选择器中。相同分组、分段的值相加。
- 关闭图例会同时移除对应的柱段、表格列及其对总数的贡献。
