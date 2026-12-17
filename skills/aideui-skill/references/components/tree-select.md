# tree-select

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/forms/tree-select.tsx`；core **0.15.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## TreeSelect (value)

```ts
(props: TreeSelectProps) => JSX.Element
```

按使用方式选择一组参数。每组只列出该分支声明的字段。

### `multiple=false（可省略）`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `nodes` | 必填 | `TreeNode[]` |  |
| `label` | 选填 | `string \| undefined` |  |
| `placeholder` | 选填 | `string \| undefined` |  |
| `searchable` | 选填 | `boolean \| undefined` |  |
| `defaultExpandedIds` | 选填 | `string[] \| undefined` |  |
| `clearable` | 选填 | `boolean \| undefined` |  |
| `disabled` | 选填 | `boolean \| undefined` |  |
| `errorMessage` | 选填 | `string \| undefined` |  |
| `name` | 选填 | `string \| undefined` |  |
| `color` | 选填 | `FormAccentColor \| undefined` |  |
| `shape` | 选填 | `FloatingFieldShape \| undefined` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `locale` | 选填 | `"zh" \| "en" \| undefined` |  |
| `width` | 选填 | `string \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |
| `multiple` | 选填 | `false \| undefined` |  |
| `value` | 选填 | `string \| null \| undefined` |  |
| `defaultValue` | 选填 | `string \| null \| undefined` |  |
| `onChange` | 选填 | `((id: string \| null) => void) \| undefined` |  |

### `multiple=true`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `nodes` | 必填 | `TreeNode[]` |  |
| `label` | 选填 | `string \| undefined` |  |
| `placeholder` | 选填 | `string \| undefined` |  |
| `searchable` | 选填 | `boolean \| undefined` |  |
| `defaultExpandedIds` | 选填 | `string[] \| undefined` |  |
| `clearable` | 选填 | `boolean \| undefined` |  |
| `disabled` | 选填 | `boolean \| undefined` |  |
| `errorMessage` | 选填 | `string \| undefined` |  |
| `name` | 选填 | `string \| undefined` |  |
| `color` | 选填 | `FormAccentColor \| undefined` |  |
| `shape` | 选填 | `FloatingFieldShape \| undefined` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `locale` | 选填 | `"zh" \| "en" \| undefined` |  |
| `width` | 选填 | `string \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |
| `multiple` | 必填 | `true` |  |
| `value` | 选填 | `string[] \| undefined` |  |
| `defaultValue` | 选填 | `string[] \| undefined` |  |
| `onChange` | 选填 | `((ids: string[]) => void) \| undefined` |  |

## TreeSelectProps (type)

```ts
export type TreeSelectProps = TreeSelectBase & (
  | { multiple?: false; value?: string | null; defaultValue?: string | null; onChange?: (id: string | null) => void }
  /** Multiple: checking a parent selects its whole branch; reported ids include fully checked parents. */
  | { multiple: true; value?: string[]; defaultValue?: string[]; onChange?: (ids: string[]) => void }
);
```

按使用方式选择一组参数。每组只列出该分支声明的字段。

### `multiple=false（可省略）`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `nodes` | 必填 | `TreeNode[]` |  |
| `label` | 选填 | `string \| undefined` |  |
| `placeholder` | 选填 | `string \| undefined` |  |
| `searchable` | 选填 | `boolean \| undefined` |  |
| `defaultExpandedIds` | 选填 | `string[] \| undefined` |  |
| `clearable` | 选填 | `boolean \| undefined` |  |
| `disabled` | 选填 | `boolean \| undefined` |  |
| `errorMessage` | 选填 | `string \| undefined` |  |
| `name` | 选填 | `string \| undefined` |  |
| `color` | 选填 | `FormAccentColor \| undefined` |  |
| `shape` | 选填 | `FloatingFieldShape \| undefined` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `locale` | 选填 | `"zh" \| "en" \| undefined` |  |
| `width` | 选填 | `string \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |
| `multiple` | 选填 | `false \| undefined` |  |
| `value` | 选填 | `string \| null \| undefined` |  |
| `defaultValue` | 选填 | `string \| null \| undefined` |  |
| `onChange` | 选填 | `((id: string \| null) => void) \| undefined` |  |

### `multiple=true`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `nodes` | 必填 | `TreeNode[]` |  |
| `label` | 选填 | `string \| undefined` |  |
| `placeholder` | 选填 | `string \| undefined` |  |
| `searchable` | 选填 | `boolean \| undefined` |  |
| `defaultExpandedIds` | 选填 | `string[] \| undefined` |  |
| `clearable` | 选填 | `boolean \| undefined` |  |
| `disabled` | 选填 | `boolean \| undefined` |  |
| `errorMessage` | 选填 | `string \| undefined` |  |
| `name` | 选填 | `string \| undefined` |  |
| `color` | 选填 | `FormAccentColor \| undefined` |  |
| `shape` | 选填 | `FloatingFieldShape \| undefined` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `locale` | 选填 | `"zh" \| "en" \| undefined` |  |
| `width` | 选填 | `string \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |
| `multiple` | 必填 | `true` |  |
| `value` | 选填 | `string[] \| undefined` |  |
| `defaultValue` | 选填 | `string[] \| undefined` |  |
| `onChange` | 选填 | `((ids: string[]) => void) \| undefined` |  |
