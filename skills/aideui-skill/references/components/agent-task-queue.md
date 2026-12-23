# agent-task-queue

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-task-queue.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentTaskQueue (value)

```ts
({ agent, progress, motion, open, defaultOpen, onOpenChange, onHoldChange, current, waiting, completedToday, onRemove, onReorder, locale, className }: AgentTaskQueueProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `agent` | 是 | `string` |  |
| `progress` | 否 | `number \| undefined` |  |
| `open` | 否 | `boolean \| undefined` |  |
| `defaultOpen` | 否 | `boolean \| undefined` |  |
| `onOpenChange` | 否 | `((open: boolean) => void) \| undefined` |  |
| `onHoldChange` | 否 | `((held: boolean) => void) \| undefined` |  |
| `current` | 否 | `QueueJob \| undefined` | Duration is elapsed time for the current job and estimated time for waiting jobs. |
| `waiting` | 是 | `QueueJob[]` |  |
| `completedToday` | 是 | `number` |  |
| `onRemove` | 否 | `((id: string) => void) \| undefined` |  |
| `onReorder` | 否 | `((jobs: QueueJob[]) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |

## AgentTaskQueueProps (type)

```ts
export type AgentTaskQueueProps = {
  agent: string;
  progress?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onHoldChange?: (held: boolean) => void;
  /** Duration is elapsed time for the current job and estimated time for waiting jobs. */
  current?: QueueJob;
  waiting: QueueJob[];
  completedToday: number;
  onRemove?: (id: string) => void;
  onReorder?: (jobs: QueueJob[]) => void;
  locale?: AgentLocale;
  className?: string;
  motion?: MotionPreference;
};
```

## QueueJob (type)

```ts
export type QueueJob = { id: string; title: string; description: string; duration: number; tools?: number; icon?: ReactNode };
```

## 选型

- 展示单个助手正在执行的任务，展开查看等待时长并拖动调整顺序。
- 当前任务和待执行数组分开传入。等待项可用按钮、拖动或 Alt 加上下方向键调整顺序。
- 通过 progress 传入 0 到 1 的进度。可用 open 和 onOpenChange 控制展开，并用 onHoldChange 在用户查看列表时暂停推进。
