# metering-chart

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/metering-chart.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## MeteringChart (value)

```ts
({ title, days, currency, live, motion, locale, className }: MeteringChartProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `days` | 是 | `MeteringDay[]` |  |
| `currency` | 否 | `string \| undefined` |  |
| `live` | 否 | `boolean \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## MeteringChartProps (type)

```ts
export type MeteringChartProps = {
  title: ReactNode;
  days: MeteringDay[];
  currency?: string;
  live?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```

## MeteringDay (type)

```ts
export type MeteringDay = {
  id: string;
  date: string;
  volume: number;
  categories: { label: string; events: number; icon?: ReactNode }[];
};
```

## 选型

- `MeteringChart` 按时间顺序接收每天的金额与分类调用次数。柱高对应次数，悬停或聚焦查看构成，Esc 收起。
- `live` 标记末日仍在更新，实际用量数据由宿主传入。非零用量的分类按最大余数法取整到 100%。
