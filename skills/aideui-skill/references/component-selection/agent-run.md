## 选型

- 用 `AgentPlan` 在执行前审阅步骤。可拖动调序，也可以聚焦步骤序号后按 Alt 和方向键调序，按 Enter 编辑名称。执行失败时用 `onRetryFrom` 从失败步骤重试。
- 执行中看步骤、子步骤和等待确认 → `AgentTrail`。用 icon 标记工具，waiting 承载审批操作。
- AideUI Agent 运行时的步骤 → `RunProgress`

不要用：
- 单次工具调用 → `ToolCall`

- 有子步骤的行可以展开或收起，超过五项时先显示当前步骤附近的内容。用 onDecision 处理简短的批准与拒绝，复杂审批可直接传入 waiting 内容。
