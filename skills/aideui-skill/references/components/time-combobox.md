# time-combobox

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/forms/time-combobox.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## TimeCombobox (value)

```ts
({ label, value, defaultValue, onChange, min, max, step, locale, hour12, placeholder, disabled, name, motion, className }: TimeComboboxProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `label` | 是 | `string` |  |
| `value` | 否 | `string \| null \| undefined` |  |
| `defaultValue` | 否 | `string \| null \| undefined` |  |
| `onChange` | 否 | `((value: string \| null) => void) \| undefined` |  |
| `min` | 否 | `string \| undefined` | Earliest and latest allowed time, inclusive. |
| `max` | 否 | `string \| undefined` |  |
| `step` | 否 | `number \| undefined` | Minutes between suggestions. Typed times can use any minute in range. |
| `locale` | 否 | `"zh" \| "en" \| undefined` |  |
| `hour12` | 否 | `boolean \| undefined` |  |
| `placeholder` | 否 | `string \| undefined` |  |
| `name` | 否 | `string \| undefined` |  |
| `disabled` | 否 | `boolean \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## TimeComboboxProps (type)

```ts
export interface TimeComboboxProps {
  label: string;
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string | null) => void;
  /** Earliest and latest allowed time, inclusive. */
  min?: string;
  max?: string;
  /** Minutes between suggestions. Typed times can use any minute in range. */
  step?: number;
  locale?: "zh" | "en";
  hour12?: boolean;
  placeholder?: string;
  name?: string;
  disabled?: boolean;
  motion?: MotionPreference;
  className?: string;
}
```
