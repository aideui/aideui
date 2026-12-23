# experiment-card

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/experiment-card.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ExperimentCard (value)

```ts
(props: ExperimentCardProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `subtitle` | 否 | `ReactNode` |  |
| `metrics` | 是 | `ExperimentMetric[]` |  |
| `variants` | 是 | `ExperimentVariant[]` |  |
| `status` | 否 | `string \| undefined` |  |
| `trigger` | 否 | `"hover" \| "click" \| undefined` |  |
| `open` | 否 | `boolean \| undefined` |  |
| `defaultOpen` | 否 | `boolean \| undefined` |  |
| `onOpenChange` | 否 | `((open: boolean) => void) \| undefined` |  |
| `metric` | 否 | `string \| undefined` |  |
| `defaultMetric` | 否 | `string \| undefined` |  |
| `onMetricChange` | 否 | `((id: string) => void) \| undefined` |  |
| `winner` | 否 | `string \| undefined` |  |
| `defaultWinner` | 否 | `string \| undefined` |  |
| `onClearWinner` | 否 | `(() => void) \| undefined` |  |
| `action` | 否 | `{ label: string; onClick: (variant: ExperimentVariant) => void; } \| undefined` |  |
| `onWinnerChange` | 否 | `((id: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ExperimentCardProps (type)

```ts
export type ExperimentCardProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  metrics: ExperimentMetric[];
  variants: ExperimentVariant[];
  status?: string;
  trigger?: "hover" | "click";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  metric?: string;
  defaultMetric?: string;
  onMetricChange?: (id: string) => void;
  winner?: string;
  defaultWinner?: string;
  onClearWinner?: () => void;
  action?: { label: string; onClick: (variant: ExperimentVariant) => void };
  onWinnerChange?: (id: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## ExperimentMetric (type)

```ts
export type ExperimentMetric = { id: string; label: string; lowerIsBetter?: boolean; format?: Intl.NumberFormatOptions };
```

## ExperimentVariant (type)

```ts
export type ExperimentVariant = { id: string; label: string; values: Record<string, number> };
```

## 选型

- 用 `ExperimentCard` 对比多个实验方案，首项为基准，`lowerIsBetter` 标记数值较低更佳的指标。
- 悬停或点击标题展开，切换指标后点击方案触发 `onWinnerChange`。是否采纳由宿主决定。基准为零时不计算相对变化。
