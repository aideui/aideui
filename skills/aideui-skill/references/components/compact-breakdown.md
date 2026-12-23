# compact-breakdown

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/compact-breakdown.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## BreakdownPeriod (type)

```ts
export type BreakdownPeriod = {
  label: string;
  /** Percentage change relative to the previous period. */
  change?: number;
  items: { id: string; label: string; value: number }[];
};
```

## CompactBreakdown (value)

```ts
({ title, periods, defaultPeriod, period: controlled, totalLabel, footer, formatOptions, onPeriodChange, locale, motion, className }: CompactBreakdownProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `periods` | 是 | `BreakdownPeriod[]` |  |
| `defaultPeriod` | 否 | `string \| undefined` |  |
| `period` | 否 | `string \| undefined` |  |
| `totalLabel` | 否 | `string \| undefined` |  |
| `footer` | 否 | `ReactNode` |  |
| `formatOptions` | 否 | `Intl.NumberFormatOptions \| undefined` |  |
| `onPeriodChange` | 否 | `((label: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## CompactBreakdownProps (type)

```ts
export type CompactBreakdownProps = {
  title: ReactNode;
  periods: BreakdownPeriod[];
  defaultPeriod?: string;
  period?: string;
  totalLabel?: string;
  footer?: ReactNode;
  formatOptions?: Intl.NumberFormatOptions;
  onPeriodChange?: (label: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## 选型

- 用 `CompactBreakdown` 展示同一指标在不同周期的构成。每个周期内的数值应为可相加的非负数。
- 各周期用同一 ID 指向同一个渠道，确保换位时颜色和数字能连续过渡。
- `change` 使用百分数，传 8.1 表示增长 8.1%。
- 方向键、Home 和 End 切换周期，聚焦渠道查看金额与占比。用 `period` 控制选中项，用 `totalLabel` 说明总计，传入 `footer={null}` 隐藏末行。
