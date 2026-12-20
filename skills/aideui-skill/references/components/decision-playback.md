# decision-playback

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/decision-playback.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## DecisionCall (type)

```ts
export type DecisionCall = { label: string; question: string; value: string; durationMs: number; costUsd: number };
```

## DecisionChoice (type)

```ts
export type DecisionChoice = { label: string; score: number; action: string; count?: number };
```

## DecisionCondition (type)

```ts
export type DecisionCondition = null | string[] | {
  min?: number;
  max?: number;
  excludeMin?: boolean;
  excludeMax?: boolean;
};
```

## DecisionLoop (value)

```ts
({ event, model, choices, threshold, checks, review, feedback, locale, title, ...options }: DecisionLoopProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 否 | `ReactNode` |  |
| `autoPlay` | 否 | `boolean \| undefined` | Start the demonstration on mount. Reduced motion uses manual stepping. |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |
| `event` | 是 | `string` |  |
| `model` | 是 | `string` |  |
| `choices` | 是 | `DecisionChoice[]` | Highest score wins. Ties preserve input order. |
| `threshold` | 是 | `number` | Minimum automatic score, from 0 to 1. |
| `checks` | 否 | `{ label: string; passed: boolean; }[] \| undefined` |  |
| `review` | 是 | `string` |  |
| `feedback` | 是 | `string` |  |

## DecisionLoopProps (type)

```ts
export type DecisionLoopProps = PlaybackOptions & {
  event: string;
  model: string;
  /** Highest score wins. Ties preserve input order. */
  choices: DecisionChoice[];
  /** Minimum automatic score, from 0 to 1. */
  threshold: number;
  checks?: { label: string; passed: boolean }[];
  review: string;
  feedback: string;
};
```

## DecisionPipeline (value)

```ts
({ runs, locale, title, ...options }: DecisionPipelineProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 否 | `ReactNode` |  |
| `autoPlay` | 否 | `boolean \| undefined` | Start the demonstration on mount. Reduced motion uses manual stepping. |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |
| `runs` | 是 | `DecisionRun[]` |  |

## DecisionPipelineProps (type)

```ts
export type DecisionPipelineProps = PlaybackOptions & { runs: DecisionRun[] };
```

## DecisionRule (type)

```ts
export type DecisionRule = { conditions: DecisionCondition[]; output: string; next: string };
```

## DecisionRun (type)

```ts
export type DecisionRun = { input: string; calls: DecisionCall[]; result: string };
```

## DecisionTable (value)

```ts
({ request, inputs, rules, locale, title, ...options }: DecisionTableProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 否 | `ReactNode` |  |
| `autoPlay` | 否 | `boolean \| undefined` | Start the demonstration on mount. Reduced motion uses manual stepping. |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |
| `request` | 是 | `string` |  |
| `inputs` | 是 | `{ label: string; value: string \| number; }[]` |  |
| `rules` | 是 | `DecisionRule[]` | First matching rule wins. Conditions follow the order of inputs. |

## DecisionTableProps (type)

```ts
export type DecisionTableProps = PlaybackOptions & {
  request: string;
  inputs: { label: string; value: string | number }[];
  /** First matching rule wins. Conditions follow the order of inputs. */
  rules: DecisionRule[];
};
```
