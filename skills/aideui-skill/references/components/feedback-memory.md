# feedback-memory

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/feedback-memory.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## FeedbackMemory (value)

```ts
({ feedback, rules, limit, defaultExpanded, onDecide, locale, motion, className }: FeedbackMemoryProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `feedback` | 是 | `MemoryFeedback[]` | Oldest first. Multiple corrections can contribute to the same rule. |
| `rules` | 是 | `FeedbackRule[]` |  |
| `limit` | 否 | `number \| undefined` |  |
| `defaultExpanded` | 否 | `boolean \| undefined` | Show all corrections initially, retaining the option to collapse to limit. |
| `onDecide` | 是 | `(ruleId: string, decision: "kept" \| "forgotten") => void` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## FeedbackMemoryProps (type)

```ts
export type FeedbackMemoryProps = {
  /** Oldest first. Multiple corrections can contribute to the same rule. */
  feedback: MemoryFeedback[];
  rules: FeedbackRule[];
  limit?: number;
  /** Show all corrections initially, retaining the option to collapse to limit. */
  defaultExpanded?: boolean;
  onDecide: (ruleId: string, decision: "kept" | "forgotten") => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## FeedbackRule (type)

```ts
export type FeedbackRule = { id: string; text: string; category?: string; uses?: number; state: "pending" | "kept" | "forgotten" };
```

## MemoryFeedback (type)

```ts
export type MemoryFeedback = { id: string; ruleId: string; author: string; text: string; time?: string; source?: string; sourceIcon?: ReactNode; learning?: boolean };
```

## 选型

- 需要追溯偏好规则来自哪些纠正意见时，使用 `FeedbackMemory`。按时间从早到晚传入反馈，多条反馈可以指向同一个 `ruleId`。
- 将新规则标为 `pending`。用户选择记住或忽略后，由宿主在保存成功时更新规则状态。
