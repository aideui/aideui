# latency-range

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/latency-range.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## LatencyRange (value)

```ts
({ title, samples, target, windowSize, onOpen, locale, motion, className }: LatencyRangeProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `samples` | 是 | `LatencySample[]` |  |
| `target` | 是 | `number` |  |
| `windowSize` | 否 | `number \| undefined` |  |
| `onOpen` | 否 | `(() => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## LatencyRangeProps (type)

```ts
export type LatencyRangeProps = {
  title: ReactNode;
  samples: LatencySample[];
  target: number;
  windowSize?: number;
  onOpen?: () => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## LatencySample (type)

```ts
export type LatencySample = { id: string; hour: string; p50: number; p95: number };
```

## 选型

- `LatencyRange` 接收按时间升序排列的小时样本，p50、p95 和 target 均使用毫秒。追加样本时使用稳定且唯一的 id，默认显示最近 16 小时。
- 悬停、点击或键盘聚焦查看区间。红色表示超过目标的部分，蓝色标记最新样本。
