# color-popover

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/color-popover.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ColorPopover (value)

```ts
({ label, value, defaultValue, alpha, presets, onPreview, onChange, disabled: ownDisabled, locale, className }: ColorPopoverProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `label` | 是 | `string` |  |
| `value` | 否 | `string \| undefined` |  |
| `defaultValue` | 否 | `string \| undefined` |  |
| `alpha` | 否 | `boolean \| undefined` |  |
| `presets` | 否 | `readonly { label: string; color: string; }[] \| undefined` |  |
| `onPreview` | 否 | `((color: string) => void) \| undefined` | Called while editing, with #RRGGBB or #RRGGBBAA. |
| `onChange` | 否 | `((color: string) => void) \| undefined` | Called on close if a different valid color was chosen. |
| `disabled` | 否 | `boolean \| undefined` |  |
| `locale` | 否 | `"zh" \| "en" \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ColorPopoverProps (type)

```ts
export interface ColorPopoverProps {
  label: string;
  value?: string;
  defaultValue?: string;
  alpha?: boolean;
  presets?: readonly { label: string; color: string }[];
  /** Called while editing, with #RRGGBB or #RRGGBBAA. */
  onPreview?: (color: string) => void;
  /** Called on close if a different valid color was chosen. */
  onChange?: (color: string) => void;
  disabled?: boolean;
  locale?: "zh" | "en";
  className?: string;
}
```
