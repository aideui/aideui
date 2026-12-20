## 选型

- 后台任务列表或按状态分栏的看板（`view="board"`）（批准、驳回、重试）→ `AgentInbox`
- 顶栏的运行状态 → `RunningNow`
- 用户回来时的摘要 → `AwaySummary`。limit 控制初始条数，优先显示待确认和失败记录。

不要用：
- 一次对话里的步骤 → `AgentTrail`
