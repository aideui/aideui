# handoff-relay

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/handoff-relay.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## HandoffRelay (value)

```ts
({ title, agents, events, intervalMs, autoPlay, previewAt, result, loop, locale, className }: HandoffRelayProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `agents` | 是 | `{ id: string; name: string; role: string; mark: string; model?: string; activity?: string; tools?: ReactNode; }[]` |  |
| `events` | 是 | `{ agentId: string; label: string; seconds: number; cost: number; icon?: ReactNode; note?: string; }[]` | Ordered events, each with the cumulative elapsed time and cost. |
| `intervalMs` | 否 | `number \| undefined` | Fixed step duration in milliseconds. Autoplay otherwise uses recorded timestamps. |
| `autoPlay` | 否 | `boolean \| undefined` | Start playback on mount unless the viewer requests reduced motion. |
| `result` | 否 | `string \| undefined` | Optional completion label, e.g. "Approved". |
| `loop` | 否 | `boolean \| undefined` | Replay after five seconds in autoplay mode. |
| `previewAt` | 否 | `number \| undefined` | Inert thumbnail at a recorded second, without any playback timers. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## HandoffRelayProps (type)

```ts
export type HandoffRelayProps = {
  title: string;
  agents: { id: string; name: string; role: string; mark: string; model?: string; activity?: string; tools?: ReactNode }[];
  /** Ordered events, each with the cumulative elapsed time and cost. */
  events: { agentId: string; label: string; seconds: number; cost: number; icon?: ReactNode; note?: string }[];
  /** Fixed step duration in milliseconds. Autoplay otherwise uses recorded timestamps. */
  intervalMs?: number;
  /** Start playback on mount unless the viewer requests reduced motion. */
  autoPlay?: boolean;
  /** Optional completion label, e.g. "Approved". */
  result?: string;
  /** Replay after five seconds in autoplay mode. */
  loop?: boolean;
  /** Inert thumbnail at a recorded second, without any playback timers. */
  previewAt?: number;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 按时间顺序回放助手之间的交接和执行日志。
- 按接力顺序排列助手。传入累计时间、费用和九位二进制图案，切换任务时更换 key。
