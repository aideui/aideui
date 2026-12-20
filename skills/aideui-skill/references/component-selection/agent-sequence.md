## 选型

- 用 `AgentSequence` 按消息顺序查看智能体和工具之间的调用。参与者 id 需与 from、to 对应。at 和 duration 使用毫秒。
- 追加消息驱动回放。reply 表示回复，failed 表示失败，连续相同的 frame 将并行或重试消息分组。
