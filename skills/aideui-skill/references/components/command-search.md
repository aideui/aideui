# command-search

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/command-search.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## CommandSearch (value)

```ts
({ items, placeholder, emptyLabel, query: controlledQuery, onQueryChange, onSelect, menuShortcuts, onAsk, showOpenShortcut, onDismiss, groupLabel, locale, color, motion, autoFocus, className, }: { items: CommandSearchItem[]; placeholder?: string; emptyLabel?: string; query?: string; onQueryChange?: (query: string) => void; menuShortcuts?: boolean; onAsk?: (query: string) => void; showOpenShortcut?: boolean; onDismiss?: () => void; onSelect?: (item: CommandSearchItem) => void; groupLabel?: string; locale?: "zh" | "en"; color?: AccentColor; motion?: MotionPreference; autoFocus?: boolean; className?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `items` | 是 | `CommandSearchItem[]` |  |
| `placeholder` | 否 | `string \| undefined` |  |
| `emptyLabel` | 否 | `string \| undefined` |  |
| `query` | 否 | `string \| undefined` |  |
| `onQueryChange` | 否 | `((query: string) => void) \| undefined` |  |
| `menuShortcuts` | 否 | `boolean \| undefined` | While focused, Tab moves between groups and Cmd/Ctrl+1…5 runs a first-group suggestion. |
| `onAsk` | 否 | `((query: string) => void) \| undefined` | Offer the typed question above matches in shortcut menus, otherwise only when no command matches. |
| `showOpenShortcut` | 否 | `boolean \| undefined` | Show the shortcut when the host registers Cmd/Ctrl+K. |
| `onDismiss` | 否 | `(() => void) \| undefined` | Escape clears the query first, then requests dismissal. |
| `onSelect` | 否 | `((item: CommandSearchItem) => void) \| undefined` |  |
| `groupLabel` | 否 | `string \| undefined` | Heading for items without an explicit group. |
| `locale` | 否 | `"zh" \| "en" \| undefined` |  |
| `color` | 否 | `AccentColor \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `autoFocus` | 否 | `boolean \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## CommandSearchItem (type)

```ts
export type CommandSearchItem = {
  id: string;
  label: string;
  hint?: string;
  group?: string;
  keywords?: string[];
  /** Optional leading icon, typically from the Solar icon collection. */
  icon?: ReactNode;
  /** Display only; the consumer owns shortcut registration. */
  shortcut?: string;
};
```

## 选型

- 用 `CommandSearch` 快速查找并执行命令。按分组组织候选项，将常用操作放在前面。
- 开启 `menuShortcuts` 后，用 Tab 跳转分组。同时提供 `onAsk` 时，输入后首项为询问助手，下方列出匹配命令。
- 由宿主页面注册打开菜单的快捷键，关闭后将焦点交还触发按钮。
