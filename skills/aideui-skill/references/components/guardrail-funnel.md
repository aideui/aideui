# guardrail-funnel

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/guardrail-funnel.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## GuardrailFunnel (value)

```ts
({ ranges, onAllowOnce, title, locale, className }: GuardrailFunnelProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `ranges` | 是 | `GuardrailRange[]` |  |
| `onAllowOnce` | 否 | `((requestId: string) => Promise<void>) \| undefined` | Only exposed for eligible denied tool calls. The host authorizes and consumes the grant. |
| `title` | 否 | `ReactNode` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## GuardrailFunnelProps (type)

```ts
export type GuardrailFunnelProps = {
  ranges: GuardrailRange[];
  /** Only exposed for eligible denied tool calls. The host authorizes and consumes the grant. */
  onAllowOnce?: (requestId: string) => Promise<void>;
  title?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};
```

## GuardrailRange (type)

```ts
export type GuardrailRange = {
  id: string;
  label: string;
  requests: number;
  stages: GuardrailStage[];
};
```

## GuardrailSample (type)

```ts
export type GuardrailSample = {
  /** Stable request ID shared by overlapping time ranges. */
  id: string;
  summary: string;
  reason: string;
  allowOnce?: boolean;
};
```

## GuardrailStage (type)

```ts
export type GuardrailStage = {
  id: string;
  label: string;
  kind: "block" | "redact" | "tool";
  /** Redacted requests continue through the funnel. */
  affected: number;
  samples: GuardrailSample[];
};
```
