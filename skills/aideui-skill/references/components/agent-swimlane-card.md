# agent-swimlane-card

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-swimlane-card.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentSwimlaneCard (value)

```ts
({ title, icon, color, agents, steps, runtime, span, priority, menu, open, defaultOpen, onOpenChange, motion: preference, locale, className }: AgentSwimlaneCardProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `color` | 否 | `string \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |
| `title` | 是 | `string` |  |
| `menu` | 否 | `{ id: string; label: string; danger?: boolean; onSelect?: () => void; }[] \| undefined` |  |
| `open` | 否 | `boolean \| undefined` |  |
| `icon` | 否 | `ReactNode` |  |
| `priority` | 否 | `"high" \| "low" \| "medium" \| "urgent" \| undefined` |  |
| `runtime` | 否 | `number \| undefined` | Elapsed seconds. Omit to show status instead. |
| `defaultOpen` | 否 | `boolean \| undefined` |  |
| `onOpenChange` | 否 | `((open: boolean) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `agents` | 是 | `AgentTaskMember[]` |  |
| `steps` | 是 | `SwimlaneStep[]` |  |
| `span` | 否 | `number \| undefined` | Visible time window in seconds. |

## AgentSwimlaneCardProps (type)

```ts
export type AgentSwimlaneCardProps = Omit<AgentTaskCardProps, "subtasks" | "agents" | "status"> & {
  agents: AgentTaskMember[];
  steps: SwimlaneStep[];
  /** Visible time window in seconds. */
  span?: number;
};
```

## SwimlaneStep (type)

```ts
export type SwimlaneStep = {
  id: string;
  agentId: string;
  label: string;
  /** Seconds since the run began. */
  start: number;
  end: number;
  /** IDs of preceding steps handing work to this step. */
  from?: string[];
  icon?: ReactNode;
};
```
