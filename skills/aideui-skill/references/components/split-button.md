# split-button

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/split-button.tsx`；core **0.14.1**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## SplitButton (value)

```ts
({ children, items, onClick, color, variant, size, iconLeft, loading, loadingLabel, disabled, menuDisabled, menuLabel, menuSide, menuAlign, open, defaultOpen, onOpenChange, accent, type, locale, motion, className, menuClassName, }: SplitButtonProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `children` | 是 | `ReactNode` | Main button label. |
| `items` | 是 | `DropdownMenuEntry[]` | Menu entries: icon, description, disabled, danger, dividers and groups like DropdownMenu. |
| `onClick` | 否 | `MouseEventHandler<HTMLButtonElement> \| undefined` |  |
| `color` | 否 | `"purple" \| "blue" \| "green" \| "yellow" \| "black" \| "red" \| "dark" \| "grey" \| "blue-dark" \| undefined` |  |
| `variant` | 否 | `SplitButtonVariant \| undefined` |  |
| `size` | 否 | `"lg" \| "md" \| "sm" \| undefined` |  |
| `iconLeft` | 否 | `ReactNode` |  |
| `loading` | 否 | `boolean \| undefined` | Main button only. The menu stays usable while the main action runs. |
| `loadingLabel` | 否 | `ReactNode` |  |
| `disabled` | 否 | `boolean \| undefined` | Main button only. |
| `menuDisabled` | 否 | `boolean \| undefined` | Menu trigger only. |
| `menuLabel` | 否 | `string \| undefined` | Accessible name of the menu trigger. |
| `menuSide` | 否 | `DropdownMenuSide \| undefined` |  |
| `menuAlign` | 否 | `DropdownMenuAlign \| undefined` |  |
| `open` | 否 | `boolean \| undefined` |  |
| `defaultOpen` | 否 | `boolean \| undefined` |  |
| `onOpenChange` | 否 | `((open: boolean) => void) \| undefined` |  |
| `accent` | 否 | `AccentColor \| undefined` |  |
| `type` | 否 | `"submit" \| "reset" \| "button" \| undefined` |  |
| `locale` | 否 | `"zh" \| "en" \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |
| `menuClassName` | 否 | `string \| undefined` |  |

## SplitButtonEntry (type)

```ts
export type SplitButtonEntry = DropdownMenuEntry;
```

## SplitButtonProps (type)

```ts
export type SplitButtonProps = {
  /** Main button label. */
  children: ReactNode;
  /** Menu entries: icon, description, disabled, danger, dividers and groups like DropdownMenu. */
  items: SplitButtonEntry[];
  onClick?: MouseEventHandler<HTMLButtonElement>;
  color?: ButtonColor;
  variant?: SplitButtonVariant;
  size?: ButtonSize;
  iconLeft?: ReactNode;
  /** Main button only. The menu stays usable while the main action runs. */
  loading?: boolean;
  loadingLabel?: ReactNode;
  /** Main button only. */
  disabled?: boolean;
  /** Menu trigger only. */
  menuDisabled?: boolean;
  /** Accessible name of the menu trigger. */
  menuLabel?: string;
  menuSide?: DropdownMenuSide;
  menuAlign?: DropdownMenuAlign;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  accent?: DropdownMenuAccent;
  type?: "button" | "submit" | "reset";
  locale?: "zh" | "en";
  motion?: MotionPreference;
  className?: string;
  menuClassName?: string;
};
```

## SplitButtonVariant (type)

```ts
export type SplitButtonVariant = "primary" | "secondary" | "tertiary";
```

## 选型

- **SplitButton vs Button + DropdownMenu**：有一个最常用的默认操作、另有几项同类变体（保存 / 另存为 / 保存并发布）时用 SplitButton；几项操作没有主次时用一颗 Button 当 DropdownMenu 的触发器。
- **SplitButton vs KebabMenu**：KebabMenu 收纳行内次要操作，没有主操作；SplitButton 的主按钮直接执行。
- 主按钮 `loading` / `disabled` 只影响主按钮，菜单用 `menuDisabled` 单独控制。
- 菜单项沿用 DropdownMenu 的 `DropdownMenuEntry`：图标、描述、禁用、危险项、分隔线。
