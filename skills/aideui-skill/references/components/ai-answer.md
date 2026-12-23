# ai-answer

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/ai-answer.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AIAnswer (value)

```ts
(props: AIAnswerProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `question` | 是 | `string` |  |
| `text` | 是 | `string` | Plain answer with numbered references such as [1]. |
| `sources` | 是 | `CitationSource[]` |  |
| `wordsPerSecond` | 否 | `number \| undefined` | Words per second during replay. Set to zero to show the full text. |
| `citationStyle` | 否 | `"number" \| "domain" \| undefined` | Display the source domain in place of a numbered inline marker. |
| `followUps` | 否 | `string[] \| undefined` |  |
| `onFollowUp` | 否 | `((question: string) => void) \| undefined` |  |
| `onFeedback` | 否 | `((rating: "up" \| "down" \| null) => void) \| undefined` |  |
| `onRegenerate` | 否 | `(() => void) \| undefined` |  |
| `onStop` | 否 | `(() => void) \| undefined` | Cancel the caller's stream and retain the visible prefix. |
| `feedbackReasons` | 否 | `string[] \| undefined` |  |
| `onFeedbackReason` | 否 | `((reason: string) => void) \| undefined` |  |
| `onCopy` | 否 | `((content: string) => void \| Promise<void>) \| undefined` | Override clipboard handling with the full answer and numbered bibliography. |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AIAnswerProps (type)

```ts
export type AIAnswerProps = {
  question: string;
  /** Plain answer with numbered references such as [1]. */
  text: string;
  sources: CitationSource[];
  /** Words per second during replay. Set to zero to show the full text. */
  wordsPerSecond?: number;
  /** Display the source domain in place of a numbered inline marker. */
  citationStyle?: "number" | "domain";
  followUps?: string[];
  onFollowUp?: (question: string) => void;
  onFeedback?: (rating: "up" | "down" | null) => void;
  onRegenerate?: () => void;
  /** Cancel the caller's stream and retain the visible prefix. */
  onStop?: () => void;
  feedbackReasons?: string[];
  onFeedbackReason?: (reason: string) => void;
  /** Override clipboard handling with the full answer and numbered bibliography. */
  onCopy?: (content: string) => void | Promise<void>;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```
