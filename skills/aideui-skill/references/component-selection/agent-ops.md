## 选型

- 用 `AgentInbox` 展示后台任务。board 按状态分栏，grouped 按状态纵向分组，list 显示筛选后的任务。
- 处理批准、驳回和重试后，更新对应任务的状态和处理记录。
- 顶栏的运行状态 → `RunningNow`
- 用户回来时的摘要 → `AwaySummary`。limit 控制初始条数，优先显示待确认和失败记录。
- 按 Esc 或点击“知道了”折叠摘要。再次打开时焦点会回到先前的操作。通过 collapsed 和 onCollapsedChange 控制折叠状态。

不要用：
- 一次对话里的步骤 → `AgentTrail`
