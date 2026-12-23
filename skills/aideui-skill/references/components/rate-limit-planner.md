# rate-limit-planner

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/rate-limit-planner.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## PlannedRun (type)

```ts
export type PlannedRun = {
  id: string;
  label: string;
  /** Minutes from midnight, snapped to the nearest quarter hour. */
  start: number;
  /** Minutes, rounded up to whole quarter hours. */
  duration: number;
  /** Constant tokens per minute while active. */
  rate: number;
};
```

## RateLimitPlanner (value)

```ts
({ title, runs, limit, onChange, onAdd, onRemove, forecastPercent, locale, motion, className }: RateLimitPlannerProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 否 | `ReactNode` |  |
| `runs` | 是 | `PlannedRun[]` |  |
| `limit` | 是 | `number` |  |
| `onChange` | 是 | `(runs: PlannedRun[]) => void` |  |
| `onAdd` | 否 | `(() => void) \| undefined` |  |
| `onRemove` | 否 | `((id: string) => void) \| undefined` |  |
| `forecastPercent` | 否 | `number \| undefined` | Optional percentage change to apply to the forecast only. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## RateLimitPlannerProps (type)

```ts
export type RateLimitPlannerProps = {
  title?: ReactNode;
  runs: PlannedRun[];
  limit: number;
  onChange: (runs: PlannedRun[]) => void;
  onAdd?: () => void;
  onRemove?: (id: string) => void;
  /** Optional percentage change to apply to the forecast only. */
  forecastPercent?: number;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## 选型

- 用 `RateLimitPlanner` 预估一天内的并发负载。每个任务按恒定的每分钟用量计算，日内按 15 分钟对齐，跨日任务需先拆分。
- 拖动或用方向键调整开始时间。自动错峰按用量从高到低安排任务，仅当预计峰值下降时改变排程，仍可能存在超限时段。
- `onChange` 返回新排程，是否持久化由宿主决定。
- 传入 onRemove 可按 ID 删除任务。forecastPercent 仅用于估算峰值变化，不影响实际排程或超限判断。
