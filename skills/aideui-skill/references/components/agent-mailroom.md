# agent-mailroom

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-mailroom.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentMailroom (value)

```ts
({ items, teams, movedId, onAssign, controls, onInspectChange, motion, locale, className }: AgentMailroomProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `items` | 是 | `MailroomItem[]` |  |
| `teams` | 是 | `{ id: string; name: string; additionalCount?: number; }[]` |  |
| `controls` | 否 | `ReactNode` |  |
| `onInspectChange` | 否 | `((open: boolean) => void) \| undefined` |  |
| `movedId` | 否 | `string \| undefined` | Most recently moved item, used to animate the delivery path. |
| `onAssign` | 否 | `((itemId: string, teamId: string) => void) \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentMailroomProps (type)

```ts
export type AgentMailroomProps = {
  items: MailroomItem[];
  teams: { id: string; name: string; additionalCount?: number }[];
  controls?: ReactNode;
  onInspectChange?: (open: boolean) => void;
  /** Most recently moved item, used to animate the delivery path. */
  movedId?: string;
  onAssign?: (itemId: string, teamId: string) => void;
  motion?: MotionPreference;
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
  agent?: string;
  age?: string;
  message?: string;
  /** Set during the brief delivery stage while the item is still on the dispatcher. */
  delivering?: boolean;
};
```

## 选型

- 跟踪邮件、聊天和工单的分派过程，查看分派依据，手动处理去向不明的消息。
- 由调用方维护队列和分类结果。收到 onAssign 后更新对应消息的接收团队。没有匹配团队时，将消息留在待判断区。
