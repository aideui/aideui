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
  kind?: "question" | "handoff";
  quote?: string;
  files?: string[];
};
```

## CollaborationStream (value)

```ts
({ members, messages, live, onSend, locale, className }: CollaborationStreamProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `members` | 是 | `{ id: string; name: string; icon?: ReactNode; }[]` |  |
| `messages` | 是 | `CollaborationMessage[]` |  |
| `live` | 否 | `boolean \| undefined` |  |
| `onSend` | 否 | `((recipient: string, body: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## CollaborationStreamProps (type)

```ts
export type CollaborationStreamProps = {
  members: { id: string; name: string; icon?: ReactNode }[];
  messages: CollaborationMessage[];
  live?: boolean;
  onSend?: (recipient: string, body: string) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 按成员筛选双向消息，区分交接、提问和文件。
- 提供 onSend 开启定向回复，由业务侧维护消息列表。
