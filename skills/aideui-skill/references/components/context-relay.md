# context-relay

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/context-relay.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ContextRelay (value)

```ts
({ tasks, completed, splitAt, limit, note, transferred, agent, locale, className }: ContextRelayProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `tasks` | 是 | `RelayTask[]` |  |
| `completed` | 是 | `number` |  |
| `splitAt` | 是 | `number` | Index of the first task transferred to the next instance. |
| `limit` | 是 | `number` |  |
| `note` | 是 | `string` |  |
| `transferred` | 是 | `boolean` | Only true once the receiving instance has accepted the handoff. |
| `agent` | 否 | `string \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ContextRelayProps (type)

```ts
export type ContextRelayProps = {
  tasks: RelayTask[];
  completed: number;
  /** Index of the first task transferred to the next instance. */
  splitAt: number;
  limit: number;
  note: string;
  /** Only true once the receiving instance has accepted the handoff. */
  transferred: boolean;
  agent?: string;
  locale?: AgentLocale;
  className?: string;
};
```

## RelayTask (type)

```ts
export type RelayTask = { id: string; label: string; tokens: number; source?: string };
```

## 选型

- 上下文用满后，未完成的任务连同交接说明转入下一个实例。
- 传入有序队列和第一项待转移任务的位置 `splitAt`。收到新实例的确认后再将 `transferred` 设为真。
