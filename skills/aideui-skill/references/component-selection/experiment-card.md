## 选型

- 用 `ExperimentCard` 对比多个实验方案，首项为基准，`lowerIsBetter` 标记数值较低更佳的指标。
- 悬停或点击标题展开，切换指标后点击方案触发 `onWinnerChange`。是否采纳由宿主决定。基准为零时不计算相对变化。
