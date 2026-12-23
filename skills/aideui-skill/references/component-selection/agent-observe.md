## 选型

- 上下文占用和压缩 → `ContextUsage`。用 `variant="matrix"` 查看各类占用格，逐个移出文件。压缩期间传入 `compacting`，完成后更新对话的 tokens。
- `ContextUsage` 的矩阵模式默认按 36 列显示 216 格。展开文件组可移出允许移除的文件。压缩后传入 `savedTokens` 显示节省量。
- 一次运行的耗时和花费 → `TraceWaterfall`
- 多智能体分工 → `AgentTree`；时间线 → `AgentLanes`

不要用：
- 业务指标 → `StatCard` / 图表

## 调用明细

按深度优先顺序提供 `TraceWaterfall` 的调用，`depth` 表示层级。使用 `windowMs` 限制可见时间跨度，`now` 驱动运行中条形。方向键切换或折叠调用，Enter 通过 `onSelect` 通知宿主更新 `selectedId`。

## 智能体分工

`AgentTree` 默认用列表展示。使用 `layout="tree"` 查看横向分支，费用包含后代节点。传入 `detail` 展示详情，使用 `onAction` 处理待确认节点的批准与拒绝、失败节点的重试与忽略。业务状态由宿主回传。

- 树形布局在宽度不足 560px 时缩进排列。collapsed 和 onCollapsedChange 用于控制分支折叠，顶部汇总包含已收起的子节点。
