## 选型

- 用 `AgentSteering` 在任务运行时调整指令。`current` 从 0 开始，等于 `steps.length` 时任务结束。步骤耗时 `durationMs` 和总耗时 `elapsedMs` 均用毫秒。
- 按回车将指令排到下一步，按 ⌘ / Ctrl + 回车立即应用。最后一步没有后续步骤，直接应用指令。
- 宿主负责保存队列和执行结果。立即应用已排队的指令时，按 `onInterrupt(text, queuedId)` 中的编号移除队列项，并把指令记入当前步骤的 `applied`，避免下次重复执行。
