# agent-sequence

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-sequence.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentSequence (value)

```ts
({ title, participants, messages, locale, motion, className }: AgentSequenceProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `participants` | 是 | `SequenceParticipant[]` |  |
| `messages` | 是 | `SequenceMessage[]` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentSequenceProps (type)

```ts
export type AgentSequenceProps = {
  title: ReactNode;
  participants: SequenceParticipant[];
  messages: SequenceMessage[];
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## SequenceMessage (type)

```ts
export type SequenceMessage = {
  id: string;
  from: string;
  to: string;
  label: string;
  at: number;
  duration?: number;
  detail?: string;
  reply?: boolean;
  failed?: boolean;
  frame?: "parallel" | "retry";
};
```

## SequenceParticipant (type)

```ts
export type SequenceParticipant = { id: string; name: string; icon?: ReactNode; model?: string; detail?: string };
```

## 选型

- 用 `AgentSequence` 按消息顺序查看智能体和工具之间的调用。参与者 id 需与 from、to 对应。at 和 duration 使用毫秒。
- 追加消息驱动回放。reply 表示回复，failed 表示失败，连续相同的 frame 将并行或重试消息分组。
