## 选型

- 详情页顶部标识路径 — 配合 `<DocHeader>` 或 `<PageHeader>`
- 路径很长时传 `maxItems`：它是折叠阈值，不是最多显示几项（同 MUI）。项数超过它时显示首 `itemsBeforeCollapse` 项 +「…」+ 尾 `itemsAfterCollapse` 项（默认各 1），「…」是被折叠项的下拉菜单；当前页始终可见。不传 `maxItems` 时全部显示
