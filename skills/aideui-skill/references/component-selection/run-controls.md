## 选型

- 在已有对话或任务视图下方放置运行操作时用 `RunControls`。需要一起呈现问题和流式回答时用 `ResponseStream`。
- 传入 `onQueue` 启用输入区。Enter 通过 `onSteer` 对当前回答补充要求，Alt 或 Option 加 Enter 排入下一轮。只传 `onQueue` 时 Enter 直接排队。焦点在组件内时 Esc 停止。
- 宿主管理队列和运行状态，可用 `progress` 传入 0 到 100 的实际进度，用 `modeExtra` 放置权限选择器。切换运行模式不会授予写入权限。
