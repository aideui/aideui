# 智能体协作会话

分类：AI 与智能体。联动查看团队对话、执行计划与上下文用量，点名智能体并发送消息。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：Button。

## 最小可用示例

```tsx
import { LiveSession } from "@/components/blocks/live-session";

export default function Example() {
  return (<LiveSession />);
}
```

## LiveSession Props

| Prop | 必填 | Type |
|---|---|---|
| steps | 否 | `SessionStep[] \| undefined` |
| initialCount | 否 | `number \| undefined` |
| intervalMs | 否 | `number \| undefined` |
| limit | 否 | `number \| undefined` |
| onSend | 否 | `((message: string, recipient?: string) => void) \| undefined` |
