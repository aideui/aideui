# scheduled-runs

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/scheduled-runs.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## RunAllocation (type)

```ts
export type RunAllocation = {
  taskId: string;
  usage: number;
  /** Zero-based session in day order. -1 denotes the backlog. */
  session: number;
};
```

## ScheduledRuns (value)

```ts
({ days, hours, tasks, initial, onChange, title, currentSession, locale, className }: ScheduledRunsProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `days` | 是 | `string[]` |  |
| `hours` | 否 | `number[] \| undefined` | Starting hours in local time, in ascending order. |
| `tasks` | 是 | `ScheduledTask[]` |  |
| `initial` | 否 | `RunAllocation[] \| undefined` | Initial placement. Remount with a new key for a different task set. |
| `onChange` | 否 | `((schedule: RunAllocation[]) => void) \| undefined` |  |
| `title` | 否 | `ReactNode` |  |
| `currentSession` | 否 | `number \| undefined` | Zero-based session starting at the current time marker. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ScheduledRunsProps (type)

```ts
export type ScheduledRunsProps = {
  days: string[];
  /** Starting hours in local time, in ascending order. */
  hours?: number[];
  tasks: ScheduledTask[];
  /** Initial placement. Remount with a new key for a different task set. */
  initial?: RunAllocation[];
  onChange?: (schedule: RunAllocation[]) => void;
  title?: ReactNode;
  /** Zero-based session starting at the current time marker. */
  currentSession?: number;
  locale?: AgentLocale;
  className?: string;
};
```

## ScheduledTask (type)

```ts
export type ScheduledTask = {
  id: string;
  label: string;
  detail?: string;
  /** Agent name used to filter the board. */
  agent?: string;
  /** Short metadata such as a file or issue count. */
  stats?: string;
  icon?: ReactNode;
  /** Positive integer usage points. Each five-hour session holds 100 points. */
  usage: number;
};
```

## 选型

- 用 `ScheduledRuns` 安排多个任务。每个时段长 5 小时、额度 100%，按天依次编号，`-1` 为待排期。传入 `currentSession` 可在指定时段起点标出当前时间。
- 任务可带 `agent`、`icon` 和 `stats`。点击代理切换筛选，隐藏任务仍占用额度。窄屏横向滚动查看所有日期。
- 自动排期会对全部任务重新分配并在必要时拆分，超出总额度的部分留在待排区。切回手动可恢复自动排期前的安排。直接移动任务则以当前结果继续手动编辑。
- 点击或回车展开详情和移动菜单，也可拖动卡片。用空格拿起，方向键选择目标，再按空格放下，Esc 取消。
