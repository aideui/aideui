## 选型

- 用 `AgentStateMachine` 展示状态和转移计数。列与行从零开始，优先将相邻状态排在同行或同列。
- 点击计数查看转移说明。只有 current 指向的 waiting 节点可通过 onDecision 提交审批结果，宿主负责更新状态。
