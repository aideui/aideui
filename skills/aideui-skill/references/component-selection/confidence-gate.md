## 选型

- 用 `ConfidenceGate` 比较不同阈值下的自动处理量和人工复核量。拖动阈值线，或聚焦后按方向键微调。
- 将 `decisions` 按时间从早到晚排列。分数等于或高于阈值时自动处理。准确率只统计已知结果的自动处理项。
- 使用 `defaultThreshold` 设置初值。需要在多个视图间同步时，传入 `threshold` 并在 `onThresholdChange` 中更新它。
