# fan-out-grid

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/fan-out-grid.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## FanOutGrid (value)

```ts
({ title, tasks, cost, secondsLeft, elapsedSeconds, onRetry, paused, motion, locale, className }: FanOutGridProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `tasks` | 是 | `{ id: string; label: string; state: State; meta?: string; result?: string; }[]` |  |
| `cost` | 是 | `number` |  |
| `secondsLeft` | 否 | `number \| undefined` |  |
| `elapsedSeconds` | 否 | `number \| undefined` |  |
| `onRetry` | 否 | `((id: string) => void) \| undefined` |  |
| `paused` | 否 | `boolean \| undefined` | Pause the activity sheen while retaining interaction feedback. |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## FanOutGridProps (type)

```ts
export type FanOutGridProps = {
  title: string;
  tasks: { id: string; label: string; state: State; meta?: string; result?: string }[];
  cost: number;
  secondsLeft?: number;
  elapsedSeconds?: number;
  onRetry?: (id: string) => void;
  /** Pause the activity sheen while retaining interaction feedback. */
  paused?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 用单元格跟踪每条任务的执行、重试和失败状态。
- 传入最新任务状态、费用和预计剩余秒数。失败条目可以单独重试。
