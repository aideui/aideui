# reasoning-summary

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/reasoning-summary.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ReasoningActivity (type)

```ts
export type ReasoningActivity = {
  id: string;
  label: string;
  category: string;
  model: string;
  durationMs: number;
  sources?: ReasoningSource[];
};
```

## ReasoningSummary (value)

```ts
({ steps, plannedMs, modelIcons, locale, className }: ReasoningSummaryProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `steps` | 是 | `ReasoningActivity[]` | Chronological public activity records, one per segment. |
| `plannedMs` | 否 | `number \| undefined` | Total planned duration in ms when showing a replay in progress. |
| `modelIcons` | 否 | `Record<string, ReactNode> \| undefined` | Optional model marks keyed by the displayed model name. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ReasoningSummaryProps (type)

```ts
export type ReasoningSummaryProps = {
  /** Chronological public activity records, one per segment. */
  steps: ReasoningActivity[];
  /** Total planned duration in ms when showing a replay in progress. */
  plannedMs?: number;
  /** Optional model marks keyed by the displayed model name. */
  modelIcons?: Record<string, ReactNode>;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 回答结束后，需要解释各类工作花了多久、查过哪些资料时，使用 `ReasoningSummary`。按顺序传入用户可见的步骤和耗时。
- 总时长按步骤累加。并发任务应先在宿主中处理时间重叠，避免把累计工时误读为实际等待时间。
- 聚焦时间段或点击分类可突出相关模型、步骤与来源。回放时传入 plannedMs 表示预计总毫秒数，剩余时间以浅灰显示。
