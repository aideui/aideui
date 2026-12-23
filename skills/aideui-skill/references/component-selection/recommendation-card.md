## 选型

- 用 `RecommendationCard` 展示一个主推方案、判断依据和可替换选项。正文 `body` 支持强调当前方案名。
- 紧凑模式 `compact` 可折叠正文，操作栏保留。传入 `recommendedAlternativeId` 标记原推荐，`selectedAlternativeId` 表示当前选择。备选菜单支持方向键切换和 Esc 关闭。
- 在 `onSelectAlternative` 中同步更新当前选择、正文、置信度和接受按钮。由调用方保存 `accepted`，通过 `onUndo` 恢复选择。
- 涉及执行授权时用 `Approval`。多个平级选项交给用户决定时用 `Question`。
