## 选型

- 用 `CommitTrail` 查看分支的提交历史。按从新到旧排列，用 `children` 表示合并带来的提交。
- 整棵历史使用唯一提交 ID。`defaultExpanded` 决定首次展开的提交，`committing` 表示有新提交正在写入。
- 展开后显示作者和补充说明。需要逐行审查代码改动时，用 `InlineDiff`。
