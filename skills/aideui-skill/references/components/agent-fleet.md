# agent-fleet

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-fleet.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentFleet (value)

```ts
({ agents, defaultAgentId, cycleMs, onAnswer, onTaskAction, motion: preference, locale, className }: AgentFleetProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `agents` | 是 | `FleetAgent[]` |  |
| `defaultAgentId` | 否 | `string \| undefined` |  |
| `cycleMs` | 否 | `number \| undefined` | Milliseconds between lead changes. Selecting a lead stops rotation. |
| `onTaskAction` | 否 | `((id: string, action: "approve" \| "reject" \| "retry" \| "dismiss") => void) \| undefined` |  |
| `onAnswer` | 否 | `((id: string) => void) \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentFleetProps (type)

```ts
export type AgentFleetProps = {
  agents: FleetAgent[];
  defaultAgentId?: string;
  /** Milliseconds between lead changes. Selecting a lead stops rotation. */
  cycleMs?: number;
  onTaskAction?: (id: string, action: "approve" | "reject" | "retry" | "dismiss") => void;
  onAnswer?: (id: string) => void;
  motion?: MotionPreference;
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
  status: "running" | "needs-you" | "done" | "failed" | "queued";
  avatar?: ReactNode;
  tools?: ReactNode[];
  steps?: string[];
  cost: number;
  duration: number;
  taskCount?: number;
  children?: FleetAgent[];
};
```

## 选型

- 按负责人查看子助手的任务和费用，处理待确认或失败的任务。
- 每个助手使用唯一 ID。费用只传该助手自身消耗，父级会汇总下属费用。
