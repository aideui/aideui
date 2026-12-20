## 选型

- 从建议开始写作，支持键盘输入、语音听写和逐字回复。
- 听写的 update 传入完整临时文本，finish 交付最终文本并发送。失败时调用 fail。逐步更新最后一条回答并将 status 从 streaming 切换为 complete。
