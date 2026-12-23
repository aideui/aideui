# model-cascade

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/model-cascade.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ModelCascade (value)

```ts
({ tiers, requests, pending, modelCostsOnly, preview, baseline, window, locale, className }: ModelCascadeProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `tiers` | 是 | `{ id: string; name: string; description: string; latencyMs: number; costPer1k: number; human?: boolean; }[]` | Tiers in execution order. Human costs are also supplied per thousand. |
| `requests` | 是 | `(RoutingInput & { tier: string; })[]` |  |
| `pending` | 否 | `(RoutingInput & { tier?: string; }) \| undefined` | An in-flight request is not yet included in the rolling totals. |
| `modelCostsOnly` | 否 | `boolean \| undefined` | Keep per-review fees visible but exclude them from model spending. |
| `preview` | 否 | `boolean \| undefined` |  |
| `baseline` | 否 | `string \| undefined` |  |
| `window` | 否 | `number \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ModelCascadeProps (type)

```ts
export type ModelCascadeProps = {
  /** Tiers in execution order. Human costs are also supplied per thousand. */
  tiers: { id: string; name: string; description: string; latencyMs: number; costPer1k: number; human?: boolean }[];
  requests: (RoutingInput & { tier: string })[];
  /** An in-flight request is not yet included in the rolling totals. */
  pending?: RoutingInput & { tier?: string };
  /** Keep per-review fees visible but exclude them from model spending. */
  modelCostsOnly?: boolean;
  preview?: boolean;
  baseline?: string;
  window?: number;
  locale?: AgentLocale;
  className?: string;
};
```
