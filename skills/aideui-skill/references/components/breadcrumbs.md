# breadcrumbs

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/breadcrumbs.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## BreadcrumbColor (type)

```ts
export type BreadcrumbColor = keyof typeof breadcrumbColors;
```

## BreadcrumbItem (type)

```ts
export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
}
```

## Breadcrumbs (value)

```ts
({ items, color, className, ariaLabel, maxItemWidth, maxItems, itemsBeforeCollapse, itemsAfterCollapse, expandLabel, }: { items: BreadcrumbItem[]; color?: BreadcrumbColor; className?: string; ariaLabel?: string; maxItemWidth?: number; maxItems?: number; itemsBeforeCollapse?: number; itemsAfterCollapse?: number; expandLabel?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `items` | 是 | `BreadcrumbItem[]` |  |
| `color` | 否 | `"purple" \| "blue" \| "black" \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |
| `ariaLabel` | 否 | `string \| undefined` |  |
| `maxItemWidth` | 否 | `number \| undefined` | Truncate visible labels in pixels, retaining the complete accessible text. |
| `maxItems` | 否 | `number \| undefined` | Folding threshold, not a cap on visible crumbs: once there are more items than this, the middle folds into a "…" menu and itemsBeforeCollapse + "…" + itemsAfterCollapse are shown. |
| `itemsBeforeCollapse` | 否 | `number \| undefined` | Items kept before the "…" when collapsed. Default 1; invalid values fall back to 1, negatives to 0. |
| `itemsAfterCollapse` | 否 | `number \| undefined` | Items kept after the "…" when collapsed. Default 1 and at least 1, so the current page stays visible. |
| `expandLabel` | 否 | `string \| undefined` | Accessible name of the "…" button. |

## 选型

- 详情页顶部标识路径 — 配合 `<DocHeader>` 或 `<PageHeader>`
- 路径很长时传 `maxItems`：它是折叠阈值，不是最多显示几项（同 MUI）。项数超过它时显示首 `itemsBeforeCollapse` 项 +「…」+ 尾 `itemsAfterCollapse` 项（默认各 1），「…」是被折叠项的下拉菜单；当前页始终可见。不传 `maxItems` 时全部显示
