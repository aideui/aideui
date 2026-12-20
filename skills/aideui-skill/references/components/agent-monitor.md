# agent-monitor

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-monitor.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentMonitor (value)

```ts
({ name, model, cost, completed, total, run, onAction, locale, className }: AgentMonitorProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `name` | 是 | `string` |  |
| `model` | 是 | `string` |  |
| `cost` | 是 | `number` |  |
| `completed` | 是 | `MonitorStep[]` |  |
| `total` | 是 | `number` |  |
| `run` | 是 | `{ status: "running" \| "paused"; step: MonitorStep; } \| { status: "approval"; step: MonitorStep; command: string; } \| { status: "done" \| "cancelled"; }` |  |
| `onAction` | 否 | `((action: "pause" \| "resume" \| "cancel" \| "approve" \| "reject") => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentMonitorProps (type)

```ts
export type AgentMonitorProps = {
  name: string;
  model: string;
  cost: number;
  completed: MonitorStep[];
  total: number;
  run: { status: "running" | "paused"; step: MonitorStep }
    | { status: "approval"; step: MonitorStep; command: string }
    | { status: "done" | "cancelled" };
  onAction?: (action: "pause" | "resume" | "cancel" | "approve" | "reject") => void;
  locale?: AgentLocale;
  className?: string;
};
```

## MonitorStep (type)

```ts
export type MonitorStep = { id: string; title: string; icon?: ReactNode; duration: number };
```

## 选型

- 查看助手当前步骤、用时和费用，展开工具日志，在执行前核准具体命令。
- 由宿主维护毫秒耗时和运行状态，批准回调只表示用户意图，执行前由宿主核验命令与权限。
