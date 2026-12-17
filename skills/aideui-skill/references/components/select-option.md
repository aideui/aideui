# select-option

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/forms/select-option.tsx`；core **0.15.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## SelectOption (value)

```ts
(props: SelectOptionProps) => JSX.Element
```

按使用方式选择一组参数。每组只列出该分支声明的字段。

### `type="image" / "single" / "general"（可省略）`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `options` | 必填 | `SelectOptionItem[]` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `placeholder` | 选填 | `string \| undefined` |  |
| `label` | 选填 | `string \| undefined` |  |
| `errorMessage` | 选填 | `string \| undefined` |  |
| `state` | 选填 | `SelectOptionState \| undefined` |  |
| `shape` | 选填 | `SelectOptionShape \| undefined` |  |
| `color` | 选填 | `FormAccentColor \| undefined` |  |
| `type` | 选填 | `"image" \| "single" \| "general" \| undefined` |  |
| `bgVariant` | 选填 | `SelectOptionBgVariant \| undefined` |  |
| `width` | 选填 | `string \| undefined` | Trigger width. Defaults: single=200px, multiple=248px. Accepts any CSS width (e.g. "320px", "100%"). |
| `className` | 选填 | `string \| undefined` |  |
| `headerAction` | 选填 | `ReactNode` |  |
| `emptyLabel` | 选填 | `string \| undefined` | Shown in the open list when there are no options yet (e.g. a field that depends on another). |
| `value` | 选填 | `string \| undefined` |  |
| `onChange` | 选填 | `((value: string) => void) \| undefined` |  |

### `type="multiple"`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `options` | 必填 | `SelectOptionItem[]` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `placeholder` | 选填 | `string \| undefined` |  |
| `label` | 选填 | `string \| undefined` |  |
| `errorMessage` | 选填 | `string \| undefined` |  |
| `state` | 选填 | `SelectOptionState \| undefined` |  |
| `shape` | 选填 | `SelectOptionShape \| undefined` |  |
| `color` | 选填 | `FormAccentColor \| undefined` |  |
| `type` | 必填 | `"multiple"` |  |
| `bgVariant` | 选填 | `SelectOptionBgVariant \| undefined` |  |
| `width` | 选填 | `string \| undefined` | Trigger width. Defaults: single=200px, multiple=248px. Accepts any CSS width (e.g. "320px", "100%"). |
| `className` | 选填 | `string \| undefined` |  |
| `headerAction` | 选填 | `ReactNode` |  |
| `emptyLabel` | 选填 | `string \| undefined` | Shown in the open list when there are no options yet (e.g. a field that depends on another). |
| `value` | 选填 | `string[] \| undefined` |  |
| `onChange` | 选填 | `((value: string[]) => void) \| undefined` |  |

## SelectOptionBgVariant (type)

```ts
export type SelectOptionBgVariant = "white" | "grey";
```

## SelectOptionColor (type)

```ts
export type SelectOptionColor = FormAccentColor;
```

## SelectOptionItem (type)

```ts
export interface SelectOptionItem {
  value: string;
  label: string;
  image?: string;
  /** 图标建议使用 Solar；image 类型传入 image 时优先显示图片。 */
  icon?: ReactNode;
  /** 菜单项与单选触发器中的辅助说明。 */
  description?: string;
}
```

## SelectOptionProps (type)

```ts
export type SelectOptionProps = SingleProps | MultipleProps;
```

按使用方式选择一组参数。每组只列出该分支声明的字段。

### `type="image" / "single" / "general"（可省略）`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `options` | 必填 | `SelectOptionItem[]` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `placeholder` | 选填 | `string \| undefined` |  |
| `label` | 选填 | `string \| undefined` |  |
| `errorMessage` | 选填 | `string \| undefined` |  |
| `state` | 选填 | `SelectOptionState \| undefined` |  |
| `shape` | 选填 | `SelectOptionShape \| undefined` |  |
| `color` | 选填 | `FormAccentColor \| undefined` |  |
| `type` | 选填 | `"image" \| "single" \| "general" \| undefined` |  |
| `bgVariant` | 选填 | `SelectOptionBgVariant \| undefined` |  |
| `width` | 选填 | `string \| undefined` | Trigger width. Defaults: single=200px, multiple=248px. Accepts any CSS width (e.g. "320px", "100%"). |
| `className` | 选填 | `string \| undefined` |  |
| `headerAction` | 选填 | `ReactNode` |  |
| `emptyLabel` | 选填 | `string \| undefined` | Shown in the open list when there are no options yet (e.g. a field that depends on another). |
| `value` | 选填 | `string \| undefined` |  |
| `onChange` | 选填 | `((value: string) => void) \| undefined` |  |

### `type="multiple"`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `options` | 必填 | `SelectOptionItem[]` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `placeholder` | 选填 | `string \| undefined` |  |
| `label` | 选填 | `string \| undefined` |  |
| `errorMessage` | 选填 | `string \| undefined` |  |
| `state` | 选填 | `SelectOptionState \| undefined` |  |
| `shape` | 选填 | `SelectOptionShape \| undefined` |  |
| `color` | 选填 | `FormAccentColor \| undefined` |  |
| `type` | 必填 | `"multiple"` |  |
| `bgVariant` | 选填 | `SelectOptionBgVariant \| undefined` |  |
| `width` | 选填 | `string \| undefined` | Trigger width. Defaults: single=200px, multiple=248px. Accepts any CSS width (e.g. "320px", "100%"). |
| `className` | 选填 | `string \| undefined` |  |
| `headerAction` | 选填 | `ReactNode` |  |
| `emptyLabel` | 选填 | `string \| undefined` | Shown in the open list when there are no options yet (e.g. a field that depends on another). |
| `value` | 选填 | `string[] \| undefined` |  |
| `onChange` | 选填 | `((value: string[]) => void) \| undefined` |  |

## SelectOptionShape (type)

```ts
export type SelectOptionShape = "rounded" | "pill";
```

## SelectOptionState (type)

```ts
export type SelectOptionState = "idle" | "focus" | "disabled" | "error";
```

## SelectOptionType (type)

```ts
export type SelectOptionType = "general" | "single" | "multiple" | "image";
```
