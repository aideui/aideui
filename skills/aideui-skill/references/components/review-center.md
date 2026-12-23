# review-center

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/review-center.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ReviewCenter (value)

```ts
({ title, pending, reviewed, onReview, onUndo, busy, locale, className }: ReviewCenterProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 否 | `ReactNode` |  |
| `pending` | 是 | `ReviewRequest[]` | Host removes an item only after the decision is recorded. |
| `reviewed` | 是 | `number` |  |
| `onReview` | 是 | `(result: ReviewResult) => void` |  |
| `onUndo` | 否 | `(() => void) \| undefined` | Supply only when undo is available. |
| `busy` | 否 | `boolean \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ReviewCenterProps (type)

```ts
export type ReviewCenterProps = {
  title?: ReactNode;
  /** Host removes an item only after the decision is recorded. */
  pending: ReviewRequest[];
  reviewed: number;
  onReview: (result: ReviewResult) => void;
  /** Supply only when undo is available. */
  onUndo?: () => void;
  busy?: boolean;
  locale?: AgentLocale;
  className?: string;
};
```

## ReviewRequest (type)

```ts
export type ReviewRequest = {
  id: string;
  title: string;
  source?: string;
  /** Agent mark used in the queue and detail heading. */
  icon?: ReactNode;
  /** Supporting document names, in display order. */
  sources?: string[];
  model?: string;
  category?: string;
  ageMinutes?: number;
  context?: string;
  risk: ApprovalRisk;
  content: string;
  /** First exact match in content is highlighted. */
  flag?: { excerpt: string; note: string };
};
```

## ReviewResult (type)

```ts
export type ReviewResult = { id: string; action: "approve" | "reject"; content: string; reason?: string };
```

## 选型

- 用 ReviewCenter 按风险排序待审项目。宿主保存决定后再移除对应记录，仅在支持撤销时传入 onUndo。编辑或选择拒绝原因期间不能切换项目。
