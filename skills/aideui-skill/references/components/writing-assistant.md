# writing-assistant

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/writing-assistant.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## WritingAssistant (value)

```ts
({ turns, suggestions, onSend, onDictate, onNewChat, title, welcome, locale, motion, className }: WritingAssistantProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `turns` | 是 | `WritingTurn[]` |  |
| `suggestions` | 是 | `string[]` |  |
| `onSend` | 是 | `(prompt: string) => void` |  |
| `onDictate` | 否 | `((events: WritingDictation) => { stop: () => void; abort: () => void; }) \| undefined` | Start recognition only on user request. Return controls to finish or abort. |
| `onNewChat` | 否 | `(() => void) \| undefined` | Clear the conversation in the host and reset the local draft. |
| `title` | 否 | `string \| undefined` |  |
| `welcome` | 否 | `string \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## WritingAssistantProps (type)

```ts
export type WritingAssistantProps = {
  turns: WritingTurn[];
  suggestions: string[];
  onSend: (prompt: string) => void;
  /** Start recognition only on user request. Return controls to finish or abort. */
  onDictate?: (events: WritingDictation) => { stop: () => void; abort: () => void };
  /** Clear the conversation in the host and reset the local draft. */
  onNewChat?: () => void;
  title?: string;
  welcome?: string;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## WritingDictation (type)

```ts
export type WritingDictation = {
  /** Each partial transcript replaces the previous partial text. */
  update: (transcript: string) => void;
  finish: (transcript: string) => void;
  fail: (message: string) => void;
};
```

## WritingTurn (type)

```ts
export type WritingTurn = {
  id: string;
  prompt: string;
  answer: string;
  status?: StreamingAnswerStatus;
};
```

## 选型

- 从建议开始写作，支持键盘输入、语音听写和逐字回复。
- 听写的 update 传入完整临时文本，finish 交付最终文本并发送。失败时调用 fail。逐步更新最后一条回答并将 status 从 streaming 切换为 complete。
