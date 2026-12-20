## 选型

- 用 `AgentFlameGraph` 查看调用树。`root` 的每个节点使用唯一 id，ms、tokens、cost 均包含子调用。
- 点击色块放大，点击路径返回上层。搜索的占比按当前视图宽度计算，命中父子节点只算一次。失败节点由 `onRetry` 请求重试。
