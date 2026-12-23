# comment-thread

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/comment-thread.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## CommentsPanel (value)

```ts
({ comments, title, onClose, onComment, onResolve, onRunEdit, onUndoEdit, locale, className }: CommentsPanelProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `comments` | 是 | `DiscussionComment[]` |  |
| `title` | 否 | `string \| undefined` |  |
| `onClose` | 否 | `(() => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |
| `onComment` | 是 | `(text: string) => void` |  |
| `onResolve` | 是 | `(id: string, resolved: boolean) => void` |  |
| `onRunEdit` | 是 | `(id: string, instruction: string) => void` | Only invoked on an explicit click, never on submission of a comment. |
| `onUndoEdit` | 否 | `((id: string) => void) \| undefined` |  |

## CommentsPanelProps (type)

```ts
export type CommentsPanelProps = DiscussionProps & {
  onComment: (text: string) => void;
  onResolve: (id: string, resolved: boolean) => void;
  /** Only invoked on an explicit click, never on submission of a comment. */
  onRunEdit: (id: string, instruction: string) => void;
  onUndoEdit?: (id: string) => void;
};
```

## CommentThread (value)

```ts
({ comments, title, thinking, assistant, onReply, onClose, motion, locale, className }: CommentThreadProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `comments` | 是 | `DiscussionComment[]` |  |
| `title` | 否 | `string \| undefined` |  |
| `onClose` | 否 | `(() => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |
| `assistant` | 否 | `string \| undefined` | Mention handle without the leading |
| `thinking` | 否 | `boolean \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `onReply` | 是 | `(text: string, mentioned: boolean) => void` |  |

## CommentThreadProps (type)

```ts
export type CommentThreadProps = DiscussionProps & {
  /** Mention handle without the leading @. */
  assistant?: string;
  thinking?: boolean;
  motion?: MotionPreference;
  onReply: (text: string, mentioned: boolean) => void;
};
```

## DiscussionComment (type)

```ts
export type DiscussionComment = {
  id: string;
  author: string;
  text: string;
  time?: string;
  /** ISO timestamp. Entries without one retain the supplied newest-first order. */
  createdAt?: string;
  avatar?: ReactNode;
  assistant?: boolean;
  details?: string;
  resolved?: boolean;
  editState?: "running" | "applied" | "failed";
};
```

## 选型

- 展开助手的操作详情，回复时提及 @Atlas 可获得本地示例答复。
- 使用 `onReply` 的第二个参数判断是否提及助手。由宿主保留回复和操作记录。
