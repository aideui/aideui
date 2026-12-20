# voice-session

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/voice-session.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## VoiceSession (value)

```ts
({ title, turn, phase, user, assistant, pauseMs, latency, budgetMs, paused, onPauseChange, onInterrupt, locale, className }: VoiceSessionProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `turn` | 是 | `number` |  |
| `phase` | 是 | `"complete" \| "thinking" \| "listening" \| "speaking" \| "interrupted"` |  |
| `user` | 是 | `VoiceTrack` |  |
| `assistant` | 是 | `VoiceTrack` |  |
| `pauseMs` | 是 | `number` |  |
| `latency` | 是 | `{ label: string; ms: number; }[]` | Ordered latency measurements in milliseconds. |
| `budgetMs` | 是 | `number` |  |
| `paused` | 是 | `boolean` |  |
| `onPauseChange` | 是 | `(paused: boolean) => void` |  |
| `onInterrupt` | 是 | `() => void` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## VoiceSessionProps (type)

```ts
export type VoiceSessionProps = {
  title: string;
  turn: number;
  phase: "listening" | "thinking" | "speaking" | "complete" | "interrupted";
  user: VoiceTrack;
  assistant: VoiceTrack;
  pauseMs: number;
  /** Ordered latency measurements in milliseconds. */
  latency: { label: string; ms: number }[];
  budgetMs: number;
  paused: boolean;
  onPauseChange: (paused: boolean) => void;
  onInterrupt: () => void;
  locale?: AgentLocale;
  className?: string;
};
```

## VoiceTrack (type)

```ts
export type VoiceTrack = {
  name: string;
  transcript: string;
  /** Normalized amplitudes from 0 to 1, one per time slot. */
  samples: number[];
};
```

## 选型

- 对齐双方波形与逐字转写，展示停顿时间和各环节延迟。
- 两条波形使用相同的采样间隔和起点，振幅取 0 到 1。暂停时同步停止采样和转写。组件展示会话数据，示例使用本地回放。
