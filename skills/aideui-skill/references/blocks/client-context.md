# 客户协作记录

分类：AI 与智能体。切换客户，查看财务指标，筛选共享记录，引用报告并添加笔记或文件。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：Button。

## 最小可用示例

```tsx
import { ClientContext } from "@/components/blocks/client-context";

export default function Example() {
  return (<ClientContext />);
}
```

## ClientContext Props

| Prop | 必填 | Type |
|---|---|---|
| clients | 否 | `ContextClient[] \| undefined` |
| onAdd | 否 | `((clientId: string, entry: ClientRecord) => void) \| undefined` |
| onClientChange | 否 | `((id: string) => void) \| undefined` |
