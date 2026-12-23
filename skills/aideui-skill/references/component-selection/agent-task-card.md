## 选型

- 用 AgentTaskCard 查看一项任务由哪些智能体执行、当前进度和重试原因。子任务随执行状态更新。
- 每个子任务权重相同。运行中的 progress 取 0 到 1，runtime 按秒传入。未提供时长时显示任务状态。
- 需要手动勾选子任务或筛选成员时，使用 ProjectTaskCard。需要并排跟踪多个任务时，使用 AgentBoard。
