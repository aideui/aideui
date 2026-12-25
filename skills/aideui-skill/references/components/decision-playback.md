# decision-playback

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/decision-playback.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## DecisionChoice (type)

```ts
export type DecisionChoice = { label: string; score: number; action: string; destination?: string; count?: number };
```

## DecisionLoop (value)

```ts
(props: DecisionLoopProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 否 | `ReactNode` |  |
| `autoPlay` | 否 | `boolean \| undefined` | Start the demonstration on mount. Reduced motion uses manual stepping. |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |
| `event` | 是 | `string` |  |
| `source` | 否 | `string \| undefined` |  |
| `expectedAction` | 否 | `string \| undefined` | Known outcome for simulated routing statistics. Omit when unknown. |
| `model` | 是 | `string` |  |
| `modelName` | 否 | `string \| undefined` |  |
| `choices` | 是 | `DecisionChoice[]` | Highest score wins. Ties preserve input order. |
| `subject` | 否 | `string \| undefined` |  |
| `tags` | 否 | `string[] \| undefined` |  |
| `checks` | 否 | `{ label: string; passed: boolean; }[] \| undefined` |  |
| `review` | 是 | `string` |  |
| `feedback` | 是 | `string` |  |
| `reviewCount` | 否 | `number \| undefined` |  |
| `threshold` | 是 | `number` | Minimum automatic score, from 0 to 1. |
| `onThresholdChange` | 否 | `((threshold: number) => void) \| undefined` |  |
| `events` | 否 | `RoutingEvent[] \| undefined` | Additional events share the same threshold and loop after feedback. |

## DecisionLoopProps (type)

```ts
export type DecisionLoopProps = PlaybackOptions & RoutingEvent & {
  /** Minimum automatic score, from 0 to 1. */
  threshold: number;
  onThresholdChange?: (threshold: number) => void;
  /** Additional events share the same threshold and loop after feedback. */
  events?: RoutingEvent[];
};
```
