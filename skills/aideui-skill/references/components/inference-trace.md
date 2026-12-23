# inference-trace

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/inference-trace.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## InferenceStage (type)

```ts
export type InferenceStage = {
  id: string;
  kind: "load" | "tokenize" | "prefill" | "cache" | "decode" | "stream";
  start: number;
  end?: number;
  detail?: string;
};
```

## InferenceTrace (value)

```ts
({ title, subtitle, icon, stages, elapsed, firstToken, tokens, tokensPerSecond, duration, finished, motion, locale, className }: InferenceTraceProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `subtitle` | 否 | `ReactNode` |  |
| `icon` | 否 | `ReactNode` |  |
| `stages` | 是 | `InferenceStage[]` |  |
| `elapsed` | 是 | `number` |  |
| `firstToken` | 否 | `number \| undefined` |  |
| `tokens` | 是 | `number` |  |
| `tokensPerSecond` | 否 | `number \| undefined` | Measured throughput. If omitted, calculate the average after the first token. |
| `duration` | 否 | `number \| undefined` |  |
| `finished` | 否 | `boolean \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## InferenceTraceProps (type)

```ts
export type InferenceTraceProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  stages: InferenceStage[];
  elapsed: number;
  firstToken?: number;
  tokens: number;
  /** Measured throughput. If omitted, calculate the average after the first token. */
  tokensPerSecond?: number;
  duration?: number;
  finished?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- `InferenceTrace` 将加载、分词、预填充、缓存、解码和流式输出按请求起点对齐。所有时间为毫秒。elapsed 驱动当前进度，duration 预留时间轴宽度。
- firstToken 为首个输出出现的时间。速率按首个输出后增加的 Token 数除以这段解码时间，流式传输尾段不计入。
