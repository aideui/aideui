# agent-task-card

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-task-card.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentTaskCard (value)

```ts
({ title, icon, color, subtasks, agents, priority, runtime, status, menu, open, defaultOpen, onOpenChange, locale, motion: preference, className }: AgentTaskCardProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `icon` | 否 | `ReactNode` |  |
| `color` | 否 | `string \| undefined` |  |
| `subtasks` | 是 | `AgentTaskStep[]` |  |
| `agents` | 否 | `AgentTaskMember[] \| undefined` |  |
| `priority` | 否 | `"high" \| "low" \| "medium" \| "urgent" \| undefined` |  |
| `runtime` | 否 | `number \| undefined` | Elapsed seconds. Omit to show status instead. |
| `status` | 否 | `"done" \| "todo" \| "in-progress" \| "in-review" \| undefined` |  |
| `menu` | 否 | `{ id: string; label: string; danger?: boolean; onSelect?: () => void; }[] \| undefined` |  |
| `open` | 否 | `boolean \| undefined` |  |
| `defaultOpen` | 否 | `boolean \| undefined` |  |
| `onOpenChange` | 否 | `((open: boolean) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentTaskCardProps (type)

```ts
export type AgentTaskCardProps = {
  title: string;
  icon?: ReactNode;
  color?: string;
  subtasks: AgentTaskStep[];
  agents?: AgentTaskMember[];
  priority?: "urgent" | "high" | "medium" | "low";
  /** Elapsed seconds. Omit to show status instead. */
  runtime?: number;
  status?: "todo" | "in-progress" | "in-review" | "done";
  menu?: { id: string; label: string; danger?: boolean; onSelect?: () => void }[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## AgentTaskMember (type)

```ts
export type AgentTaskMember = { id: string; name: string; color?: string; logo?: ReactNode };
```

## AgentTaskStep (type)

```ts
export type AgentTaskStep = {
  id: string;
  label: string;
  done?: boolean;
  working?: boolean;
  /** Fraction of this working step completed, between zero and one. */
  progress?: number;
  activity?: ReactNode[];
  agent?: string;
  /** Reason for retrying. A retry branches the steps below it. */
  retry?: string;
  retries?: number;
};
```

## 选型

- 用 AgentTaskCard 查看一项任务由哪些智能体执行、当前进度和重试原因。子任务随执行状态更新。
- 每个子任务权重相同。运行中的 progress 取 0 到 1，runtime 按秒传入。未提供时长时显示任务状态。
- 需要手动勾选子任务或筛选成员时，使用 ProjectTaskCard。需要并排跟踪多个任务时，使用 AgentBoard。
