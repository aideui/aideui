# decision-summary

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/decision-summary.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ChangeSummary (value)

```ts
({ items, title, period, icon, locale, motion, className }: ChangeSummaryProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `items` | 是 | `MetricChange[]` |  |
| `title` | 否 | `ReactNode` |  |
| `period` | 否 | `ReactNode` |  |
| `icon` | 否 | `ReactNode` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ChangeSummaryProps (type)

```ts
export type ChangeSummaryProps = {
  items: MetricChange[];
  title?: ReactNode;
  period?: ReactNode;
  icon?: ReactNode;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## DecisionInbox (value)

```ts
({ items, onAnswer, locale, motion, className }: DecisionInboxProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `items` | 是 | `InboxDecision[]` |  |
| `onAnswer` | 是 | `(id: string, choice: 0 \| 1) => void` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## DecisionInboxProps (type)

```ts
export type DecisionInboxProps = {
  items: InboxDecision[];
  onAnswer: (id: string, choice: 0 | 1) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## InboxDecision (type)

```ts
export type InboxDecision = {
  id: string;
  question: string;
  context?: string;
  options: [string, string];
  /** Set only after the host accepts the choice. */
  answer?: 0 | 1;
  busy?: boolean;
  error?: string;
};
```

## MetricChange (type)

```ts
export type MetricChange = {
  id: string;
  label: string;
  /** Readable without the decorative arrow, e.g. "Down from 3% to 2%". */
  description: string;
  direction: "up" | "down" | "flat";
  /** A falling error rate is positive. Direction does not imply impact. */
  impact?: "positive" | "negative" | "neutral";
};
```
