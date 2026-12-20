## 选型

- 需要拖放添加多个文件、查看传输进度或逐个重试时，使用 `FileUpload` 并启用 `dropzone`。
- 在 `onUpload` 中读取所选文件。宿主负责验证文件类型和大小、执行传输并更新 `files`。
- 通过 `progress` 提供百分比，通过 `remainingSeconds` 提供剩余秒数。失败时传入 `errorMessage` 并处理 `onRetry`。
