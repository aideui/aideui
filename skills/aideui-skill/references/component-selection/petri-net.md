## 选型

- 用 `PetriNet` 表达并行任务汇合。places 与 steps 通过行列定位，输入和输出通过位置 id 关联。重复输入需要相应数量的 Token。
- onFire 返回步骤及新标记，宿主更新 places。intervalMs 控制自动触发间隔，暂停时可手动触发。human 步骤只允许人工批准。
