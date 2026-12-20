# handoff-relay

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/handoff-relay.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## HandoffRelay (value)

```ts
({ title, agents, events, intervalMs, locale, className }: HandoffRelayProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `agents` | 是 | `{ id: string; name: string; role: string; mark: string; }[]` |  |
| `events` | 是 | `{ agentId: string; label: string; seconds: number; cost: number; }[]` | Ordered events, each with the cumulative elapsed time and cost. |
| `intervalMs` | 否 | `number \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## HandoffRelayProps (type)

```ts
export type HandoffRelayProps = {
  title: string;
  agents: { id: string; name: string; role: string; mark: string }[];
  /** Ordered events, each with the cumulative elapsed time and cost. */
  events: { agentId: string; label: string; seconds: number; cost: number }[];
  intervalMs?: number;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 按时间顺序回放助手之间的交接和执行日志。
- 按接力顺序排列助手。传入累计时间、费用和九位二进制图案，切换任务时更换 key。
