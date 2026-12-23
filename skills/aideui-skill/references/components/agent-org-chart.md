# agent-org-chart

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-org-chart.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentOrgChart (value)

```ts
({ title, root, onEscalate, onResolve, onInspectChange, motion, locale, className }: AgentOrgChartProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `root` | 是 | `OrgPerson` |  |
| `onInspectChange` | 否 | `((open: boolean) => void) \| undefined` |  |
| `onResolve` | 否 | `((agentId: string, reply?: string) => void) \| undefined` |  |
| `onEscalate` | 否 | `((agentId: string, ownerId: string) => void) \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentOrgChartProps (type)

```ts
export type AgentOrgChartProps = {
  title: string;
  root: OrgPerson;
  onInspectChange?: (open: boolean) => void;
  onResolve?: (agentId: string, reply?: string) => void;
  onEscalate?: (agentId: string, ownerId: string) => void;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```

## OrgAssistant (type)

```ts
export type OrgAssistant = { id: string; name: string; model: string; status: "working" | "idle" | "waiting"; request?: string; task?: string; tools?: string[]; agents?: OrgAssistant[] };
```

## OrgPerson (type)

```ts
export type OrgPerson = { id: string; name: string; role: string; avatar?: string; reports?: OrgPerson[]; agents?: OrgAssistant[] };
```

## 选型

- 查看团队汇报关系和助手归属，将等待处理的事项转交给负责人。
- 每个助手挂在直接负责人的 agents 下。转交时回传助手和负责人的编号，由业务端处理通知。
- 人员之间的汇报关系写入 `reports`。使用 `onResolve` 接收助手编号和可选回复，并由宿主更新对应助手的状态。
