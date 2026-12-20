# datepicker

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/forms/datepicker.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## Datepicker (value)

```ts
({ value, rangeStart, rangeEnd, locale, placeholder, confirmSelection: requireConfirmation, disabledDate, weekStartsOn, periodComparison, onComparisonChange, rangeLabels, inline, calendarOnly, minDate, maxDate, state: ownState, shape, color, mode, label, onChange, onRangeChange, className, }: { value?: Date; locale?: "zh" | "en"; confirmSelection?: boolean; disabledDate?: (date: Date) => boolean; weekStartsOn?: 0 | 1; periodComparison?: PeriodComparison; onComparisonChange?: (mode: PeriodComparison, dates: { start: Date; end: Date; } | null) => void; rangeLabels?: [string, string]; inline?: boolean; calendarOnly?: boolean; minDate?: Date; maxDate?: Date; rangeStart?: Date; rangeEnd?: Date; placeholder?: string; state?: DatepickerState; shape?: DatepickerShape; color?: DatepickerColor; mode?: DatepickerMode; label?: string; onChange?: (date: Date) => void; onRangeChange?: (start: Date, end: Date | null) => void; className?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `value` | 否 | `Date \| undefined` |  |
| `locale` | 否 | `"zh" \| "en" \| undefined` |  |
| `confirmSelection` | 否 | `boolean \| undefined` | Keep the range in a draft until the user applies it. |
| `disabledDate` | 否 | `((date: Date) => boolean) \| undefined` | Disable individual dates in addition to the inclusive bounds. |
| `weekStartsOn` | 否 | `0 \| 1 \| undefined` |  |
| `periodComparison` | 否 | `PeriodComparison \| undefined` | Enable two months, presets and an explicit Apply step for ranges. |
| `onComparisonChange` | 否 | `((mode: PeriodComparison, dates: { start: Date; end: Date; } \| null) => void) \| undefined` |  |
| `rangeLabels` | 否 | `[string, string] \| undefined` | Optional separate start/end triggers. |
| `inline` | 否 | `boolean \| undefined` |  |
| `calendarOnly` | 否 | `boolean \| undefined` | Render only the calendar panel (no field), to embed it in your own layout. |
| `minDate` | 否 | `Date \| undefined` |  |
| `maxDate` | 否 | `Date \| undefined` |  |
| `rangeStart` | 否 | `Date \| undefined` |  |
| `rangeEnd` | 否 | `Date \| undefined` |  |
| `placeholder` | 否 | `string \| undefined` |  |
| `state` | 否 | `DatepickerState \| undefined` |  |
| `shape` | 否 | `DatepickerShape \| undefined` |  |
| `color` | 否 | `FormAccentColor \| undefined` |  |
| `mode` | 否 | `DatepickerMode \| undefined` |  |
| `label` | 否 | `string \| undefined` |  |
| `onChange` | 否 | `((date: Date) => void) \| undefined` |  |
| `onRangeChange` | 否 | `((start: Date, end: Date \| null) => void) \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## DatepickerColor (type)

```ts
export type DatepickerColor = FormAccentColor;
```

## DatepickerMode (type)

```ts
export type DatepickerMode = "single" | "range";
```

## DatepickerShape (type)

```ts
export type DatepickerShape = "rounded" | "pill";
```

## DatepickerState (type)

```ts
export type DatepickerState = "idle" | "focus" | "filled" | "disabled" | "error";
```
