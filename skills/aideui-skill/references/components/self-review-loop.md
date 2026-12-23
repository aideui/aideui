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

## 选型

- 用 `SelfReviewLoop` 展示同一稿件经过多轮起草、评审和改写后的变化。每轮提供稿件、评语和 0 到 100 的评分。
- `threshold` 是通过分数，`limit` 是轮次上限。首次达标即停止展示后续轮次。未达标且用尽轮次时提示人工复核。
- 每行显示评语、与上一轮的分差和得分。点击行或聚焦后按 Enter、空格可展开稿件。左侧最多绘制最近六轮，所有已展示轮次均可在列表中展开。
- 使用 `motion="none"` 可直接显示结果。
