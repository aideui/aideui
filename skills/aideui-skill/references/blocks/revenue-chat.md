# 营收分析对话

分类：AI 与智能体。对比每周营收和上年同期，框选时间段或选择区域追问，也可查看预测。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：Button、cn。

## 最小可用示例

```tsx
import { RevenueChat } from "@/components/blocks/revenue-chat";

export default function Example() {
  return (<RevenueChat />);
}
```

## RevenueChat Props

| Prop | 必填 | Type |
|---|---|---|
| showSuggestions | 否 | `boolean \| undefined` |
| weeks | 否 | `RevenueWeek[] \| undefined` |
| regions | 否 | `{ name: string; value: number; }[] \| undefined` |
| onAsk | 否 | `((question: string, scope: string, mode: Mode) => Promise<string> \| string) \| undefined` |
