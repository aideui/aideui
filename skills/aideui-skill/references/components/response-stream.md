# response-stream

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/response-stream.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ResponseStream (value)

```ts
({ question, text, queue, onRemove, className, locale, ...controls }: ResponseStreamProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `status` | 是 | `RunStatus` |  |
| `activity` | 否 | `string \| undefined` | What the agent is doing now, e.g. "正在核对 3 张发票". |
| `startedAt` | 否 | `number \| Date \| undefined` |  |
| `duration` | 否 | `number \| undefined` |  |
| `error` | 否 | `string \| undefined` | Shown when failed. |
| `onStop` | 否 | `(() => void) \| undefined` |  |
| `onResume` | 否 | `(() => void) \| undefined` | Continue a stopped run from where it stopped. |
| `onRetry` | 否 | `(() => void) \| undefined` |  |
| `onDismiss` | 否 | `(() => void) \| undefined` |  |
| `onQueue` | 否 | `((note: string) => void) \| undefined` | Enable the integrated composer. Alt/Option + Enter queues a later turn. |
| `mode` | 否 | `"chat" \| "act" \| undefined` | Host-controlled run mode. Changing the UI alone never grants write permission. |
| `onModeChange` | 否 | `((mode: "chat" \| "act") => void) \| undefined` |  |
| `onSteer` | 否 | `((note: string) => void) \| undefined` | Provide additional instructions to the current run. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |
| `question` | 是 | `string` |  |
| `text` | 是 | `string` | Exact prefix delivered by the transport. Retain this value on interruption and append on resume. |
| `queue` | 否 | `QueuedPrompt[] \| undefined` |  |
| `onRemove` | 否 | `((id: string) => void) \| undefined` |  |

## ResponseStreamProps (type)

```ts
export type ResponseStreamProps = RunControlsProps & {
  question: string;
  /** Exact prefix delivered by the transport. Retain this value on interruption and append on resume. */
  text: string;
  queue?: QueuedPrompt[];
  onRemove?: (id: string) => void;
};
```

## 选型

- 需要把问题、逐步接收的回答、运行控制与下一问队列放在一起时，使用 `ResponseStream`。
- 停止和失败时保留当前文本和断点。继续或重试时从已确认位置追加，完成后按顺序取出下一问。由宿主维护每轮记录。
