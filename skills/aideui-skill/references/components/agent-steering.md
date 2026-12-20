# agent-steering

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-steering.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentSteering (value)

```ts
({ steps, current, paused, queue, onPauseChange, onQueue, onInterrupt, onRemove, title, locale, className }: AgentSteeringProps) => JSX.Element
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
  locale?: AgentLocale;
  className?: string;
};
```

## SteeringNote (type)

```ts
export type SteeringNote = { id: string; text: string };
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
