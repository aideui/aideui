# agent-mailroom

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-mailroom.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentMailroom (value)

```ts
({ items, teams, movedId, onAssign, locale, className }: AgentMailroomProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `items` | 是 | `MailroomItem[]` |  |
| `teams` | 是 | `{ id: string; name: string; }[]` |  |
| `movedId` | 否 | `string \| undefined` | Most recently moved item, used to animate the delivery path. |
| `onAssign` | 否 | `((itemId: string, teamId: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentMailroomProps (type)

```ts
export type AgentMailroomProps = {
  items: MailroomItem[];
  teams: { id: string; name: string }[];
  /** Most recently moved item, used to animate the delivery path. */
  movedId?: string;
  onAssign?: (itemId: string, teamId: string) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## MailroomItem (type)

```ts
export type MailroomItem = {
  id: string;
  subject: string;
  sender: string;
  channel: "mail" | "chat" | "ticket";
  status: "inbox" | "reading" | "review" | "assigned";
  teamId?: string;
  reason?: string;
};
```

## 选型

- 将邮件、聊天和工单分到对应团队，无法判断的消息交给你选择。
- 由调用方提供分类结果和队列状态。选择待判断的消息后可手动分派，未找到接收团队的消息仍保留在待判断区。
