## 选型

- 用 `ChangeLedger` 对比改动前后的内容。用 `dependsOn` 声明依赖，`onUndo` 分别接收选中项 ID 和需要一起撤销的后续项 ID。已发送的邮件等无法收回的操作应标记为 `irreversible`。
- 回到某一步重来 → `AgentCheckpoints`
- 智能体能自己做多少 → `AutonomySelector`。高风险动作在三档中都需要确认。
- 方向键切换自主程度。锁定操作后，即使切到自动执行也要先询问。用 pinned 与 onPinnedChange 保存锁定项。

不要用：
- 单次确认 → `Approval`
