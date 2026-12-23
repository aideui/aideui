## 选型

- Dashboard 首页的主要指标 → `size="sm"`，多张排网格，默认填满列宽
- 重点强调的单指标 → `size="lg"` + `theme` 品牌色 + icon
- 需要强视觉横向锚点 → `size="wide"`
- 需要右上菜单 → `onKebabClick`，或传 `action` 自定义
- 需要图表的指标 → 用 `ProgressStatCard` / `LineChartStatCard` 等变体

## 看板密度

看板使用 `density="compact"`，不要复制私有 `!important` 覆盖。省略 density 保持默认外观；完整九类卡片对照见 `/cases/dashboard-kit`。公开类型 `CardDensity` 与对应 `*Props` 可从 core 导入。

## 用量趋势

- lowerIsBetter 翻转趋势颜色，方向仍表示实际变化。自定义图表可传 chart，chartPosition 可设为 beside，href 可链接至明细。
- Agent 用量面板使用 `layout="usage"`，紧凑排列指标名、数值、变化幅度与迷你图。默认布局保持原有尺寸和趋势样式。
- 支出和令牌用量按天累计，延迟和错误率示例展示日均值。切换 7 天或 30 天，可在指标详情切换图表位置。
