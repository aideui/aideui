## 选型

- 一个推荐方案 + 置信度 + 可替换的备选 → `RecommendationCard`

不要用：
- 要用户确认执行 → `Approval`
- 几个平级选项让用户挑 → `Question`

使用 compact 收起备选，切换后同步更新正文和置信度。由调用方保存 accepted 并通过 onUndo 恢复选择。
