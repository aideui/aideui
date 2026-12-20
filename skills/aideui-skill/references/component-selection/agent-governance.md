## 选型

- 智能体改过的数据和撤销 → `ChangeLedger`。用 `dependsOn` 描述依赖，标记为 `irreversible` 的记录会保留，撤销回调只接收可撤销项。
- 回到某一步重来 → `AgentCheckpoints`
- 智能体能自己做多少 → `AutonomySelector`。高风险动作在三档中都需要确认。

不要用：
- 单次确认 → `Approval`
