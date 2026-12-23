# confidence-gate

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/confidence-gate.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ConfidenceGate (value)

```ts
({ decisions, agent, threshold, defaultThreshold, min, onThresholdChange, window, locale, motion: preference, className }: ConfidenceGateProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `decisions` | 是 | `(RoutingInput & { score: number; correct?: boolean; })[]` | Oldest first. Unknown outcomes do not contribute to accuracy or caught errors. |
| `agent` | 是 | `{ name: string; description: string; }` |  |
| `threshold` | 否 | `number \| undefined` |  |
| `defaultThreshold` | 否 | `number \| undefined` |  |
| `min` | 否 | `number \| undefined` |  |
| `onThresholdChange` | 否 | `((value: number) => void) \| undefined` |  |
| `window` | 否 | `number \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ConfidenceGateProps (type)

```ts
export type ConfidenceGateProps = {
  /** Oldest first. Unknown outcomes do not contribute to accuracy or caught errors. */
  decisions: (RoutingInput & { score: number; correct?: boolean })[];
  agent: { name: string; description: string };
  threshold?: number;
  defaultThreshold?: number;
  min?: number;
  onThresholdChange?: (value: number) => void;
  window?: number;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## 选型

- 用 `ConfidenceGate` 比较不同阈值下的自动处理量和人工复核量。拖动阈值线，或聚焦后按方向键微调。
- 将 `decisions` 按时间从早到晚排列。分数等于或高于阈值时自动处理。准确率只统计已知结果的自动处理项。
- 使用 `defaultThreshold` 设置初值。需要在多个视图间同步时，传入 `threshold` 并在 `onThresholdChange` 中更新它。
