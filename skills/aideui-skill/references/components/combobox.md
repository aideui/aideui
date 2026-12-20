# combobox

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/forms/combobox.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## Combobox (value)

```ts
(props: ComboboxProps) => JSX.Element
```

按使用方式选择一组参数。每组只列出该分支声明的字段。

### `multiple=false（可省略）`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `options` | 必填 | `ComboboxOption[]` |  |
| `onCreate` | 选填 | `((label: string) => ComboboxOption \| null) \| undefined` | Add the returned item to options in this callback. Return null to cancel. |
| `highlightMatches` | 选填 | `boolean \| undefined` |  |
| `footer` | 选填 | `ReactNode` |  |
| `label` | 选填 | `string \| undefined` |  |
| `placeholder` | 选填 | `string \| undefined` |  |
| `emptyText` | 选填 | `ReactNode` | Shown when the query matches nothing. |
| `errorMessage` | 选填 | `string \| undefined` |  |
| `state` | 选填 | `FloatingFieldState \| undefined` |  |
| `shape` | 选填 | `FloatingFieldShape \| undefined` |  |
| `color` | 选填 | `FormAccentColor \| undefined` |  |
| `width` | 选填 | `string \| undefined` | Field width, any CSS width. Defaults to 100% of the parent. |
| `headerAction` | 选填 | `ReactNode` |  |
| `name` | 选填 | `string \| undefined` | Form field name; submits the selected value(s). |
| `locale` | 选填 | `"zh" \| "en" \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `multiple` | 选填 | `false \| undefined` |  |
| `value` | 选填 | `string \| null \| undefined` |  |
| `defaultValue` | 选填 | `string \| null \| undefined` |  |
| `onChange` | 选填 | `((value: string \| null) => void) \| undefined` |  |

### `multiple=true`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `options` | 必填 | `ComboboxOption[]` |  |
| `onCreate` | 选填 | `((label: string) => ComboboxOption \| null) \| undefined` | Add the returned item to options in this callback. Return null to cancel. |
| `highlightMatches` | 选填 | `boolean \| undefined` |  |
| `footer` | 选填 | `ReactNode` |  |
| `label` | 选填 | `string \| undefined` |  |
| `placeholder` | 选填 | `string \| undefined` |  |
| `emptyText` | 选填 | `ReactNode` | Shown when the query matches nothing. |
| `errorMessage` | 选填 | `string \| undefined` |  |
| `state` | 选填 | `FloatingFieldState \| undefined` |  |
| `shape` | 选填 | `FloatingFieldShape \| undefined` |  |
| `color` | 选填 | `FormAccentColor \| undefined` |  |
| `width` | 选填 | `string \| undefined` | Field width, any CSS width. Defaults to 100% of the parent. |
| `headerAction` | 选填 | `ReactNode` |  |
| `name` | 选填 | `string \| undefined` | Form field name; submits the selected value(s). |
| `locale` | 选填 | `"zh" \| "en" \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `multiple` | 必填 | `true` |  |
| `value` | 选填 | `string[] \| undefined` |  |
| `defaultValue` | 选填 | `string[] \| undefined` |  |
| `onChange` | 选填 | `((value: string[]) => void) \| undefined` |  |

## ComboboxColor (type)

```ts
export type ComboboxColor = FormAccentColor;
```

## ComboboxOption (type)

```ts
export interface ComboboxOption {
  value: string;
  label: string;
  description?: string;
  group?: string;
  icon?: ReactNode;
  disabled?: boolean;
}
```

## ComboboxProps (type)

```ts
export type ComboboxProps = ComboboxSingleProps | ComboboxMultipleProps;
```

按使用方式选择一组参数。每组只列出该分支声明的字段。

### `multiple=false（可省略）`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `options` | 必填 | `ComboboxOption[]` |  |
| `onCreate` | 选填 | `((label: string) => ComboboxOption \| null) \| undefined` | Add the returned item to options in this callback. Return null to cancel. |
| `highlightMatches` | 选填 | `boolean \| undefined` |  |
| `footer` | 选填 | `ReactNode` |  |
| `label` | 选填 | `string \| undefined` |  |
| `placeholder` | 选填 | `string \| undefined` |  |
| `emptyText` | 选填 | `ReactNode` | Shown when the query matches nothing. |
| `errorMessage` | 选填 | `string \| undefined` |  |
| `state` | 选填 | `FloatingFieldState \| undefined` |  |
| `shape` | 选填 | `FloatingFieldShape \| undefined` |  |
| `color` | 选填 | `FormAccentColor \| undefined` |  |
| `width` | 选填 | `string \| undefined` | Field width, any CSS width. Defaults to 100% of the parent. |
| `headerAction` | 选填 | `ReactNode` |  |
| `name` | 选填 | `string \| undefined` | Form field name; submits the selected value(s). |
| `locale` | 选填 | `"zh" \| "en" \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `multiple` | 选填 | `false \| undefined` |  |
| `value` | 选填 | `string \| null \| undefined` |  |
| `defaultValue` | 选填 | `string \| null \| undefined` |  |
| `onChange` | 选填 | `((value: string \| null) => void) \| undefined` |  |

### `multiple=true`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `options` | 必填 | `ComboboxOption[]` |  |
| `onCreate` | 选填 | `((label: string) => ComboboxOption \| null) \| undefined` | Add the returned item to options in this callback. Return null to cancel. |
| `highlightMatches` | 选填 | `boolean \| undefined` |  |
| `footer` | 选填 | `ReactNode` |  |
| `label` | 选填 | `string \| undefined` |  |
| `placeholder` | 选填 | `string \| undefined` |  |
| `emptyText` | 选填 | `ReactNode` | Shown when the query matches nothing. |
| `errorMessage` | 选填 | `string \| undefined` |  |
| `state` | 选填 | `FloatingFieldState \| undefined` |  |
| `shape` | 选填 | `FloatingFieldShape \| undefined` |  |
| `color` | 选填 | `FormAccentColor \| undefined` |  |
| `width` | 选填 | `string \| undefined` | Field width, any CSS width. Defaults to 100% of the parent. |
| `headerAction` | 选填 | `ReactNode` |  |
| `name` | 选填 | `string \| undefined` | Form field name; submits the selected value(s). |
| `locale` | 选填 | `"zh" \| "en" \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `multiple` | 必填 | `true` |  |
| `value` | 选填 | `string[] \| undefined` |  |
| `defaultValue` | 选填 | `string[] \| undefined` |  |
| `onChange` | 选填 | `((value: string[]) => void) \| undefined` |  |

## ComboboxShape (type)

```ts
export type ComboboxShape = FloatingFieldShape;
```

## ComboboxState (type)

```ts
export type ComboboxState = FloatingFieldState;
```
