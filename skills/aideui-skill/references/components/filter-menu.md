# filter-menu

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/filter-menu.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## FilterMenu (value)

```ts
({ groups, value, onChange, defaultExpanded, disabled, locale, className }: FilterMenuProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `groups` | 是 | `readonly FilterMenuGroup[]` |  |
| `value` | 是 | `readonly string[]` |  |
| `onChange` | 是 | `(selected: string[]) => void` |  |
| `defaultExpanded` | 否 | `readonly string[] \| undefined` |  |
| `disabled` | 否 | `boolean \| undefined` |  |
| `locale` | 否 | `"zh" \| "en" \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## FilterMenuGroup (type)

```ts
export type FilterMenuGroup = {
  id: string;
  label: string;
  /** Option values must be unique across all groups. */
  options: readonly { value: string; label: string; chipLabel?: string; disabled?: boolean }[];
};
```

## FilterMenuProps (type)

```ts
export type FilterMenuProps = {
  groups: readonly FilterMenuGroup[];
  value: readonly string[];
  onChange: (selected: string[]) => void;
  defaultExpanded?: readonly string[];
  disabled?: boolean;
  locale?: "zh" | "en";
  className?: string;
};
```
