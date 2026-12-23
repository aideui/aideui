# context-relay

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/context-relay.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ContextRelay (value)

```ts
({ tasks, completed, splitAt, limit, note, transferred, agent, model, initialTokens, noteTokens, writingNote, readingNote, usage, warnAt, motion: preference, paused, onTogglePause, onReplay, locale, className }: ContextRelayProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `tasks` | 是 | `RelayTask[]` |  |
| `completed` | 是 | `number` |  |
| `splitAt` | 是 | `number` | Index of the first task transferred to the next instance. |
| `limit` | 是 | `number` |  |
| `note` | 是 | `string` |  |
| `transferred` | 是 | `boolean` | Only true once the receiving instance has accepted the handoff. |
| `agent` | 否 | `string \| undefined` |  |
| `model` | 否 | `string \| undefined` |  |
| `initialTokens` | 否 | `number \| undefined` |  |
| `noteTokens` | 否 | `number \| undefined` |  |
| `writingNote` | 否 | `boolean \| undefined` | Hold back the note while the outgoing agent writes it. |
| `readingNote` | 否 | `boolean \| undefined` | The receiving instance can read the note before accepting ownership. |
| `usage` | 否 | `readonly [number, number] \| undefined` | Live context usage, including work in progress. |
| `warnAt` | 否 | `number \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `paused` | 否 | `boolean \| undefined` |  |
| `onTogglePause` | 否 | `(() => void) \| undefined` |  |
| `onReplay` | 否 | `(() => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ContextRelayProps (type)

```ts
export type ContextRelayProps = {
  tasks: RelayTask[];
  completed: number;
  /** Index of the first task transferred to the next instance. */
  splitAt: number;
  limit: number;
  note: string;
  /** Only true once the receiving instance has accepted the handoff. */
  transferred: boolean;
  agent?: string;
  model?: string;
  initialTokens?: number;
  noteTokens?: number;
  /** Hold back the note while the outgoing agent writes it. */
  writingNote?: boolean;
  /** The receiving instance can read the note before accepting ownership. */
  readingNote?: boolean;
  /** Live context usage, including work in progress. */
  usage?: readonly [number, number];
  warnAt?: number;
  motion?: MotionPreference;
  paused?: boolean;
  onTogglePause?: () => void;
  onReplay?: () => void;
  locale?: AgentLocale;
  className?: string;
};
```

## RelayTask (type)

```ts
export type RelayTask = {
  id: string;
  label: string;
  tokens: number;
  source?: string;
  icon?: ReactNode;
  kind?: "web" | "reviews" | "table" | "file";
  tag?: string;
  tagTone?: "neutral" | "violet" | "cyan";
};
```

## 选型

- 上下文用满后，未完成的任务连同交接说明转入下一个实例。
- 传入有序队列和第一项待转移任务的位置 `splitAt`。收到新实例的确认后再将 `transferred` 设为真。
- `initialTokens` 表示首个实例已有的用量，`noteTokens` 表示接收交接说明的开销。演示暂停时由宿主停止推进任务。
