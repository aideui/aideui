# agent-task-queue

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-task-queue.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentTaskQueue (value)

```ts
({ agent, current, waiting, completedToday, onRemove, onReorder, locale, className }: AgentTaskQueueProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `agent` | 是 | `string` |  |
| `current` | 否 | `QueueJob \| undefined` | Duration is elapsed time for the current job and estimated time for waiting jobs. |
| `waiting` | 是 | `QueueJob[]` |  |
| `completedToday` | 是 | `number` |  |
| `onRemove` | 否 | `((id: string) => void) \| undefined` |  |
| `onReorder` | 否 | `((jobs: QueueJob[]) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentTaskQueueProps (type)

```ts
export type AgentTaskQueueProps = {
  agent: string;
  /** Duration is elapsed time for the current job and estimated time for waiting jobs. */
  current?: QueueJob;
  waiting: QueueJob[];
  completedToday: number;
  onRemove?: (id: string) => void;
  onReorder?: (jobs: QueueJob[]) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## QueueJob (type)

```ts
export type QueueJob = { id: string; title: string; description: string; duration: number; tools?: number };
```

## 选型

- 展示单个助手正在执行的任务，展开查看等待时长并拖动调整顺序。
- 当前任务和待执行数组分开传入。等待项可用按钮、拖动或 Alt 加上下方向键调整顺序。
