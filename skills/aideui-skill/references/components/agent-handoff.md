# agent-handoff

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-handoff.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentHandoff (value)

```ts
({ agents, transfers, waiting, compactQueue, onAssign, onRestore, motion: preference, locale, className }: AgentHandoffProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `agents` | 是 | `{ id: string; name: string; model: string; role: string; task?: string; activity?: string; cost?: string; }[]` |  |
| `waiting` | 否 | `{ id: string; title: string; }[] \| undefined` |  |
| `compactQueue` | 否 | `boolean \| undefined` | Place the assignment list inside the first agent’s task disclosure. |
| `onAssign` | 否 | `((taskId: string, agentId: string) => void) \| undefined` |  |
| `onRestore` | 否 | `((packetId: string, item: string) => void) \| undefined` |  |
| `transfers` | 是 | `{ from: string; to: string; packets: HandoffPacket[]; }[]` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentHandoffProps (type)

```ts
export type AgentHandoffProps = {
  agents: { id: string; name: string; model: string; role: string; task?: string; activity?: string; cost?: string }[];
  waiting?: { id: string; title: string }[];
  /** Place the assignment list inside the first agent’s task disclosure. */
  compactQueue?: boolean;
  onAssign?: (taskId: string, agentId: string) => void;
  onRestore?: (packetId: string, item: string) => void;
  transfers: { from: string; to: string; packets: HandoffPacket[] }[];
  motion?: MotionPreference;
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
  status?: string;
  passing?: boolean;
};
```

## 选型

- 沿交接顺序核对发出和收到的材料，找出漏传项并补发。
- 每个交接包使用唯一 ID。按名称逐项比对材料，补发成功后更新接收方的清单。
