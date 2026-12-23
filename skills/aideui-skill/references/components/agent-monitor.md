# agent-monitor

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-monitor.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentMonitor (value)

```ts
({ name, model, cost, completed, total, run, onAction, onRetry, visibleSteps, summary, elapsedMs, onInspect, locale, motion, className }: AgentMonitorProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `name` | 是 | `string` |  |
| `model` | 是 | `string` |  |
| `cost` | 是 | `number` |  |
| `completed` | 是 | `MonitorStep[]` |  |
| `total` | 是 | `number` |  |
| `visibleSteps` | 否 | `number \| undefined` |  |
| `summary` | 否 | `string \| undefined` |  |
| `elapsedMs` | 否 | `number \| undefined` |  |
| `onInspect` | 否 | `((open: boolean) => void) \| undefined` |  |
| `onRetry` | 否 | `(() => void) \| undefined` |  |
| `run` | 是 | `{ status: "running" \| "paused"; step: MonitorStep; } \| { status: "approval"; step: MonitorStep; command: string; } \| { status: "done" \| "cancelled" \| "failed" \| "idle"; }` |  |
| `onAction` | 否 | `((action: "pause" \| "resume" \| "cancel" \| "approve" \| "reject") => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentMonitorProps (type)

```ts
export type AgentMonitorProps = {
  name: string;
  model: string;
  cost: number;
  completed: MonitorStep[];
  total: number;
  visibleSteps?: number;
  summary?: string;
  elapsedMs?: number;
  onInspect?: (open: boolean) => void;
  onRetry?: () => void;
  run: { status: "running" | "paused"; step: MonitorStep }
    | { status: "approval"; step: MonitorStep; command: string }
    | { status: "done" | "cancelled" | "failed" | "idle" };
  onAction?: (action: "pause" | "resume" | "cancel" | "approve" | "reject") => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## MonitorStep (type)

```ts
export type MonitorStep = { id: string; title: string; icon?: ReactNode; duration: number; detail?: string; failed?: boolean };
```

## 选型

- 查看助手当前步骤、用时和费用，展开工具日志，在执行前核准具体命令。
- 由宿主维护毫秒耗时和运行状态，批准回调只表示用户意图，执行前由宿主核验命令与权限。
- 用 `visibleSteps` 限制卡片内的近期记录数，完整历史仍传给 `completed`。用 `elapsedMs` 传入本次运行的总耗时，单步耗时写在 `duration` 中。
