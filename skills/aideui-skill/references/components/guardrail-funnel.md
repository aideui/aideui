# guardrail-funnel

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/guardrail-funnel.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## GuardrailFunnel (value)

```ts
({ ranges, onAllowOnce, title, agent, status, motion, defaultRange, locale, className }: GuardrailFunnelProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `ranges` | 是 | `GuardrailRange[]` |  |
| `agent` | 否 | `string \| undefined` |  |
| `status` | 否 | `ReactNode` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `defaultRange` | 否 | `string \| undefined` |  |
| `onAllowOnce` | 否 | `((requestId: string) => Promise<void>) \| undefined` | Only exposed for eligible denied tool calls. The host authorizes and consumes the grant. |
| `title` | 否 | `ReactNode` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## GuardrailFunnelProps (type)

```ts
export type GuardrailFunnelProps = {
  ranges: GuardrailRange[];
  agent?: string;
  status?: ReactNode;
  motion?: MotionPreference;
  defaultRange?: string;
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
  channels?: Breakdown[];
  delivery?: Breakdown[];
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
  /** Literal fragment to mark in the summary. */
  highlight?: string;
  icon?: ReactNode;
  reason: string;
  time?: string;
  allowOnce?: boolean;
  /** Separate review action for blocked input or output. Never uses the tool grant callback. */
  review?: { label: string; accepted: string; onConfirm: (id: string) => Promise<void> };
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
  hint?: string;
};
```
