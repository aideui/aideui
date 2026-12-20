# agent-handoff

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-handoff.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentHandoff (value)

```ts
({ agents, transfers, waiting, onAssign, locale, className }: AgentHandoffProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `agents` | 是 | `{ id: string; name: string; model: string; role: string; task?: string; cost?: string; }[]` |  |
| `waiting` | 否 | `{ id: string; title: string; }[] \| undefined` |  |
| `onAssign` | 否 | `((taskId: string, agentId: string) => void) \| undefined` |  |
| `transfers` | 是 | `{ from: string; to: string; packets: HandoffPacket[]; }[]` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentHandoffProps (type)

```ts
export type AgentHandoffProps = {
  agents: { id: string; name: string; model: string; role: string; task?: string; cost?: string }[];
  waiting?: { id: string; title: string }[];
  onAssign?: (taskId: string, agentId: string) => void;
  transfers: { from: string; to: string; packets: HandoffPacket[] }[];
  locale?: AgentLocale;
  className?: string;
};
```

## HandoffPacket (type)

```ts
export type HandoffPacket = {
  id: string;
  title: string;
  /** Content offered and actually received by the next agent. */
  sent: string[];
  received: string[];
};
```

## 选型

- 对照相邻助手发出的材料和实际收到的材料，展开查看缺失项。
- 每个交接包使用唯一编号。以条目名称逐项核对，不推断内容含义。
