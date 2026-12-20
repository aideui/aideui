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
({ days, hours, tasks, initial, onChange, title, locale, className }: ScheduledRunsProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `days` | 是 | `string[]` |  |
| `hours` | 否 | `number[] \| undefined` | Starting hours in local time, in ascending order. |
| `tasks` | 是 | `ScheduledTask[]` |  |
| `initial` | 否 | `RunAllocation[] \| undefined` | Initial placement. Remount with a new key for a different task set. |
| `onChange` | 否 | `((schedule: RunAllocation[]) => void) \| undefined` |  |
| `title` | 否 | `ReactNode` |  |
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
  /** Positive integer usage points. Each five-hour session holds 100 points. */
  usage: number;
};
```
