# agent-fleet

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-fleet.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentFleet (value)

```ts
({ agents, onAnswer, onTaskAction, locale, className }: AgentFleetProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `agents` | 是 | `FleetAgent[]` |  |
| `onTaskAction` | 否 | `((id: string, action: "approve" \| "reject" \| "retry" \| "dismiss") => void) \| undefined` |  |
| `onAnswer` | 否 | `((id: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentFleetProps (type)

```ts
export type AgentFleetProps = {
  agents: FleetAgent[];
  onTaskAction?: (id: string, action: "approve" | "reject" | "retry" | "dismiss") => void;
  onAnswer?: (id: string) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## FleetAgent (type)

```ts
export type FleetAgent = {
  /** Unique across the fleet. Metrics exclude descendants. */
  id: string;
  name: string;
  model: string;
  task: string;
  status: "running" | "needs-you" | "done" | "failed";
  cost: number;
  duration: number;
  taskCount?: number;
  children?: FleetAgent[];
};
```

## 选型

- 按负责人汇总团队状态与费用，切换查看子助手分工并回复待处理问题。
- 每个节点使用全局唯一 ID，费用只传本节点消耗，避免重复汇总。
