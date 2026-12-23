# collaboration-stream

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/collaboration-stream.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## CollaborationMessage (type)

```ts
export type CollaborationMessage = {
  id: string;
  from: string;
  to: string;
  time: string;
  body: string;
  kind?: "question" | "handoff" | "spawn";
  replyTo?: string;
  typing?: boolean;
  details?: ReactNode;
  previews?: Record<string, ReactNode>;
  quote?: string;
  files?: string[];
};
```

## CollaborationStream (value)

```ts
({ members, messages, live, onSend, broadcast, self, maxHeight, locale, motion, className }: CollaborationStreamProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `members` | 是 | `{ id: string; name: string; icon?: ReactNode; }[]` |  |
| `messages` | 是 | `CollaborationMessage[]` |  |
| `live` | 否 | `boolean \| undefined` |  |
| `self` | 否 | `string \| undefined` |  |
| `maxHeight` | 否 | `number \| undefined` |  |
| `broadcast` | 否 | `string \| undefined` | Optional recipient used when the message is not addressed to a member. |
| `onSend` | 否 | `((recipient: string, body: string, replyTo?: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## CollaborationStreamProps (type)

```ts
export type CollaborationStreamProps = {
  members: { id: string; name: string; icon?: ReactNode }[];
  messages: CollaborationMessage[];
  live?: boolean;
  self?: string;
  maxHeight?: number;
  /** Optional recipient used when the message is not addressed to a member. */
  broadcast?: string;
  onSend?: (recipient: string, body: string, replyTo?: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## 选型

- 按成员筛选双向消息，区分交接、提问和文件。
- 提供 onSend 开启定向回复，由业务侧维护消息列表。
- 设置 `broadcast` 才能向全体发送。输入 @ 筛选成员，方向键选择，回车确认，Shift 加回车换行。
- 回复时 `onSend` 的第三个参数为原消息 ID。改选其他收件人时会取消引用。
