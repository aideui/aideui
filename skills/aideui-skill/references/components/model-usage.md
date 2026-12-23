# model-usage

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/model-usage.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ModelUsage (value)

```ts
({ title, records, providerIcon, previous, currency, locale, motion, className }: ModelUsageProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `records` | 是 | `ModelUsageRecord[]` |  |
| `providerIcon` | 否 | `((provider: string) => ReactNode) \| undefined` |  |
| `currency` | 否 | `string \| undefined` |  |
| `previous` | 否 | `Partial<Record<Metric, number>> \| undefined` | Previous totals for the same reporting interval. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ModelUsageProps (type)

```ts
export type ModelUsageProps = {
  title: ReactNode;
  records: ModelUsageRecord[];
  providerIcon?: (provider: string) => ReactNode;
  currency?: string;
  /** Previous totals for the same reporting interval. */
  previous?: Partial<Record<Metric, number>>;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## ModelUsageRecord (type)

```ts
export type ModelUsageRecord = {
  provider: string;
  model: string;
  task: string;
  tokens: number;
  cost: number;
  requests: number;
};
```

## 选型

- 用 `ModelUsage` 对比不同厂商的模型用量。按厂商、模型和任务类型传入记录，确保费用使用同一币种。
- 每根柱子按模型堆叠。选择厂商后显示其模型明细和任务类型占比。
- 方向键切换厂商，按 Esc 或再次点击选中的厂商返回全部模型。
