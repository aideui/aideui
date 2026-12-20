## 选型

- `FallbackChain` 展示按优先级依次尝试的模型。`attempts` 按调用顺序传入，duration 用毫秒，cost 用美元。只累计已尝试的分支。
- 成功时展示 response，后续分支标记为跳过。模型请求和重试由宿主负责。
