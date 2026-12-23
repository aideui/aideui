# usage-meter

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/usage-meter.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## UsageMeter (value)

```ts
({ title, subtitle, periods, threshold, onPeriodChange, onUpgrade, locale, motion, className }: UsageMeterProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `subtitle` | 否 | `ReactNode` |  |
| `periods` | 是 | `UsagePeriod[]` |  |
| `threshold` | 否 | `number \| undefined` |  |
| `onPeriodChange` | 否 | `((period: UsagePeriod) => void) \| undefined` |  |
| `onUpgrade` | 否 | `((period: UsagePeriod) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## UsageMeterProps (type)

```ts
export type UsageMeterProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  periods: UsagePeriod[];
  threshold?: number;
  onPeriodChange?: (period: UsagePeriod) => void;
  onUpgrade?: (period: UsagePeriod) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## UsagePeriod (type)

```ts
export type UsagePeriod = {
  label: string;
  credits: number;
  categories: { name: string; used: number }[];
  daily: TrendPoint[];
  /** Reserve empty bars for days that have not elapsed yet. */
  dailySlots?: number;
  /** Use Infinity for an unlimited resource. */
  limits: { name: string; used: number; max: number; unit?: string }[];
};
```

## 选型

- 用 `UsageMeter` 展示套餐用量。类别百分比按已使用积分计算，堆叠条按总额度填充。
- 任一限额达到 `threshold` 时显示提示，默认值为 0.9。由宿主提供 `onUpgrade` 展示套餐选项。
