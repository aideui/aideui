## 选型

- 要改输入框布局（工具栏位置、额外按钮、头部放附件和排队）→ `Composer` 及其部件
- 要拖拽、粘贴截图或选文件当附件 → `Composer` 传 `onFiles`（限制用 `accept` / `maxFiles` / `maxFileSize`，被拒的走 `onFilesRejected`），选文件按钮用 `<ComposerAction pickFiles />`；上传和附件列表由宿主管，有附件时传 `hasAttachments` 允许空正文发送
- 要 ↑/↓ 翻发过的消息 → 传 `history`；`onSend` 返回 Promise 时，失败会把内容放回输入框（只放回最近一次、且之后没编辑过的发送；组件只负责放回草稿，错误照常抛出，宿主仍应自行展示；`restoreOnError={false}` 关闭）

不要用：
- 默认布局就够 → `ChatInputBar`
