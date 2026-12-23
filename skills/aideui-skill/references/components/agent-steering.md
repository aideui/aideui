# agent-steering

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-steering.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentSteering (value)

```ts
({ model, motion: preference, placeholder, onDraftChange, elapsedMs, steps, current, paused, queue, onPauseChange, onQueue, onInterrupt, onRemove, title, locale, className }: AgentSteeringProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `steps` | 是 | `SteeringStep[]` |  |
| `current` | 是 | `number` | Zero-based active step. Use steps.length for a finished run. |
| `paused` | 是 | `boolean` |  |
| `queue` | 是 | `SteeringNote[]` |  |
| `onPauseChange` | 是 | `(paused: boolean) => void` |  |
| `onQueue` | 是 | `(text: string) => void` |  |
| `onInterrupt` | 是 | `(text: string, queuedId?: string) => void` | A queued note carries its ID so the host can remove it atomically. |
| `onRemove` | 是 | `(id: string) => void` |  |
| `title` | 否 | `ReactNode` |  |
| `model` | 否 | `string \| undefined` |  |
| `elapsedMs` | 否 | `number \| undefined` |  |
| `motion` | 否 | `"auto" \| "none" \| undefined` |  |
| `placeholder` | 否 | `string \| undefined` |  |
| `onDraftChange` | 否 | `((draft: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentSteeringProps (type)

```ts
export type AgentSteeringProps = {
  steps: SteeringStep[];
  /** Zero-based active step. Use steps.length for a finished run. */
  current: number;
  paused: boolean;
  queue: SteeringNote[];
  onPauseChange: (paused: boolean) => void;
  onQueue: (text: string) => void;
  /** A queued note carries its ID so the host can remove it atomically. */
  onInterrupt: (text: string, queuedId?: string) => void;
  onRemove: (id: string) => void;
  title?: ReactNode;
  model?: string;
  elapsedMs?: number;
  motion?: "auto" | "none";
  placeholder?: string;
  onDraftChange?: (draft: string) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## SteeringNote (type)

```ts
export type SteeringNote = { id: string; text: string; interrupted?: boolean };
```

## SteeringStep (type)

```ts
export type SteeringStep = {
  id: string;
  label: string;
  durationMs?: number;
  applied?: SteeringNote[];
};
```

## 选型

- 用 `AgentSteering` 在任务运行时调整指令。`current` 从 0 开始，等于 `steps.length` 时任务结束。步骤耗时 `durationMs` 和总耗时 `elapsedMs` 均用毫秒。
- 按回车将指令排到下一步，按 ⌘ / Ctrl + 回车立即应用。最后一步没有后续步骤，直接应用指令。
- 宿主负责保存队列和执行结果。立即应用已排队的指令时，按 `onInterrupt(text, queuedId)` 中的编号移除队列项，并把指令记入当前步骤的 `applied`，避免下次重复执行。
