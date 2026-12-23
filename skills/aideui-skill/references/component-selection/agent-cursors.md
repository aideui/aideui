## 选型

- 多位助手同时编辑文档或表格时，可在原文旁核对修改建议、批注和费用。
- 在 `renderDocument` 或 `renderTable` 中调用 `edit(id)`，将建议放到对应的段落或单元格。播放中可用 `progress` 表示输入进度。
- `onAccept` 接收建议 ID 数组，`onReject` 接收单个 ID。切换布局时根据 ID 保留已经采纳或拒绝的结果。
