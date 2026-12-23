## 选型

- 用 `TraceWaterfall` 定位一次运行中耗时最长的步骤、失败的工具和模型费用。要查看每次请求和响应，请用 `ToolCallsNetwork`。
- 按深度优先顺序传入 `spans`，用 `depth` 表示层级。时间单位为毫秒。运行中的步骤省略 `duration`，并随运行进度更新 `now`。
- `defaultCollapsed` 指定初始收起的分支。汇总包含隐藏的步骤，父级与子级请勿重复计费。用 `windowMs` 限定时间范围。
- 上下键移动焦点，左右键展开或收起分支。按 Enter 触发 `onSelect`，由宿主更新 `selectedId` 显示详情。
