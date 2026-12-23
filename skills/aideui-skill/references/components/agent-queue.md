# agent-queue

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-queue.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentQueue (value)

```ts
({ title, workerNames, workerIcons, limitedFor, limitedHistory, jobs, workers, maxWorkers, paused, onReplay, onCancel, onMoveToFront, onPausedChange, onWorkersChange, depth, throughput, waitP95, locale, motion, className }: AgentQueueProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `jobs` | 是 | `AgentQueueJob[]` |  |
| `workers` | 是 | `number` |  |
| `workerNames` | 否 | `string[] \| undefined` |  |
| `workerIcons` | 否 | `ReactNode[] \| undefined` |  |
| `limitedFor` | 否 | `number \| undefined` |  |
| `limitedHistory` | 否 | `boolean[] \| undefined` |  |
| `maxWorkers` | 否 | `number \| undefined` |  |
| `paused` | 是 | `boolean` |  |
| `onReplay` | 否 | `(() => void) \| undefined` |  |
| `onCancel` | 否 | `((id: string) => void) \| undefined` |  |
| `onMoveToFront` | 否 | `((id: string) => void) \| undefined` |  |
| `onPausedChange` | 是 | `(paused: boolean) => void` |  |
| `onWorkersChange` | 是 | `(workers: number) => void` |  |
| `depth` | 是 | `number[]` |  |
| `throughput` | 是 | `number` |  |
| `waitP95` | 是 | `number` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentQueueJob (type)

```ts
export type AgentQueueJob = {
  id: string;
  title: string;
  status: "waiting" | "running" | "done" | "failed";
  high?: boolean;
  kind?: "tool" | "model";
  worker?: number;
  progress?: number;
  detail?: string;
  seconds?: number;
  waited?: number;
  attempt?: number;
  maxAttempts?: number;
  source?: string;
  icon?: ReactNode;
};
```

## AgentQueueProps (type)

```ts
export type AgentQueueProps = {
  title: ReactNode;
  jobs: AgentQueueJob[];
  workers: number;
  workerNames?: string[];
  workerIcons?: ReactNode[];
  limitedFor?: number;
  limitedHistory?: boolean[];
  maxWorkers?: number;
  paused: boolean;
  onReplay?: () => void;
  onCancel?: (id:string) => void;
  onMoveToFront?: (id:string) => void;
  onPausedChange: (paused: boolean) => void;
  onWorkersChange: (workers: number) => void;
  depth: number[];
  throughput: number;
  waitP95: number;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## 选型

- 用 `AgentQueue` 展示并发作业，单个智能体的待办排序可用 `AgentTaskQueue`。
- 使用稳定的作业 id，工作位编号从 1 开始，progress 范围为 0 到 100。throughput 为每分钟作业数，waitP95 以秒为单位。
- 高优先级作业在排队列优先显示。暂停和并发调整由宿主执行，点击作业可跟踪其最终状态。
- 暂停时停止分配新作业，已开始的作业可以继续完成。`onMoveToFront` 只处理等待中的作业，`onCancel` 可取消排队或执行中的作业。宿主更新队列和计数后再回传。
