## 选型建议

ChartHeader 为可控/非可控页签标题；ChartMetricRow 为指标与趋势；GroupedBarChart 为多系列柱，`layout` 切换分组/堆叠（堆叠时正值向上、负值向下分开堆），`showLegend` 配 `hiddenSeries`/`onHiddenSeriesChange`（或 `defaultHiddenSeries`）点击图例显隐系列且至少保留一个，系列按 `series[].id` 识别（缺省用 `label`，重名时须传 `id`），`yAxisLabels="auto"` 按可见系列重算刻度并从零基线画柱（不传新参数时保持原外观），`locale` 切换内置文案，`showTooltip` 悬停/聚焦显示各系列值与堆叠合计；DivergingBarChart 为上下柱。均保留模板样式，非交互图形编辑器。数据、颜色、轴与趋势文案由调用方提供；示例见 /cases/dashboard-kit。

导入自 `@aideui/core`；交互示例 `/cases/dashboard-kit`，Blocks 画廊 `/blocks`。源码实现不等于截图验收或 npm 已发布。
