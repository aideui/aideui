## 选型

- **SplitButton vs Button + DropdownMenu**：有一个最常用的默认操作、另有几项同类变体（保存 / 另存为 / 保存并发布）时用 SplitButton；几项操作没有主次时用一颗 Button 当 DropdownMenu 的触发器。
- **SplitButton vs KebabMenu**：KebabMenu 收纳行内次要操作，没有主操作；SplitButton 的主按钮直接执行。
- 主按钮 `loading` / `disabled` 只影响主按钮，菜单用 `menuDisabled` 单独控制。
- 菜单项沿用 DropdownMenu 的 `DropdownMenuEntry`：图标、描述、禁用、危险项、分隔线。
- 其余原生属性（`aria-label`、`name`、`value`、`form` 等）透传到主按钮；主按钮只放图标时必须传 `aria-label`。
