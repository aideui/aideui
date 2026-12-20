# self-review-loop

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/self-review-loop.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ReviewRound (type)

```ts
export type ReviewRound = { draft: string; critique: string; score: number };
```

## SelfReviewLoop (value)

```ts
({ rounds, threshold, limit, title, motion, locale, className }: SelfReviewLoopProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `rounds` | 是 | `ReviewRound[]` |  |
| `threshold` | 是 | `number` | First score at or above this value ends the review. |
| `limit` | 否 | `number \| undefined` | Defaults to the number of supplied rounds. |
| `title` | 否 | `ReactNode` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## SelfReviewLoopProps (type)

```ts
export type SelfReviewLoopProps = {
  rounds: ReviewRound[];
  /** First score at or above this value ends the review. */
  threshold: number;
  /** Defaults to the number of supplied rounds. */
  limit?: number;
  title?: ReactNode;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```
