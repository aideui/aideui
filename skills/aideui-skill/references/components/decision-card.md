# decision-card

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/decision-card.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## DecisionCard (value)

```ts
({ pending, onAnswer, onLater, reveal, locale, className }: DecisionCardProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `pending` | 是 | `DecisionPrompt[]` | Keep a prompt here until the host has accepted its answer. Use unique IDs. |
| `onAnswer` | 是 | `(id: string, answer: QuestionAnswer) => void` |  |
| `onLater` | 否 | `((id: string) => void) \| undefined` |  |
| `reveal` | 否 | `number \| undefined` | Increment to restore and focus the current question from the composer. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## DecisionCardProps (type)

```ts
export type DecisionCardProps = {
  /** Keep a prompt here until the host has accepted its answer. Use unique IDs. */
  pending: DecisionPrompt[];
  onAnswer: (id: string, answer: QuestionAnswer) => void;
  onLater?: (id: string) => void;
  /** Increment to restore and focus the current question from the composer. */
  reveal?: number;
  locale?: AgentLocale;
  className?: string;
};
```

## DecisionPrompt (type)

```ts
export type DecisionPrompt = {
  id: string;
  title: string;
  context?: string;
  preview?: ReactNode;
  /** Shortcuts 1–5 select the first five options while focus is inside the card. */
  options: (QuestionOption & { preview?: ReactNode })[];
  allowText?: boolean;
  busy?: boolean;
  error?: string;
};
```
