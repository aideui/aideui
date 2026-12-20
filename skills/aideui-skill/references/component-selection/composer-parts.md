## 选型

- 运行中停止/继续/重试/插一句 → `RunControls`
- 回答没结束时写的消息 → `PromptQueue`
- 消息附件 → `AttachmentList`

- 已有回答区，只需加入停止、继续、重试和指令输入时，使用 `RunControls`。传入 `onQueue` 可显示集成输入区。
- `onSteer` 调整本轮，`onQueue` 保存下一问。执行模式只是用户意图，实际写入仍需宿主检查权限。

不要用：
- 文件上传表单 → `FileUpload`
