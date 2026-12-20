## 选型

- 用 `CostWaterfall` 按费用或 Token 用量排序。`cost` 以美元为单位，`duration` 为毫秒。父项包含子项费用与用量，避免重复统计。
- 运行时更新 steps，完成后允许折叠子调用。长记录在卡片内滚动。
