# fallback-chain

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/fallback-chain.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## FallbackAttempt (type)

```ts
export type FallbackAttempt = {
  id: string;
  model: string;
  icon?: ReactNode;
  provider?: string;
  status: "pending" | "running" | "failed" | "success";
  duration?: number;
  cost?: number;
  reason?: string;
  /** Fraction completed by the current attempt, between 0 and 1. */
  progress?: number;
};
```

## FallbackChain (value)

```ts
({ title, attempts, response, responseTokens, collapseResponse, durationScaleMs, request, route, motion, locale, className }: FallbackChainProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `attempts` | 是 | `FallbackAttempt[]` |  |
| `response` | 否 | `ReactNode` |  |
| `responseTokens` | 否 | `number \| undefined` |  |
| `collapseResponse` | 否 | `boolean \| undefined` |  |
| `durationScaleMs` | 否 | `number \| undefined` | Optional common time scale for comparing elapsed durations instead of progress. |
| `route` | 否 | `string \| undefined` |  |
| `request` | 否 | `ReactNode` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## FallbackChainProps (type)

```ts
export type FallbackChainProps = {
  title: ReactNode;
  attempts: FallbackAttempt[];
  response?: ReactNode;
  responseTokens?: number;
  collapseResponse?: boolean;
  /** Optional common time scale for comparing elapsed durations instead of progress. */
  durationScaleMs?: number;
  route?: string;
  request?: ReactNode;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- `FallbackChain` 展示按优先级依次尝试的模型。`attempts` 按调用顺序传入，duration 用毫秒，cost 用美元。只累计已尝试的分支。
- 成功时展示 response，后续分支标记为跳过。模型请求和重试由宿主负责。
