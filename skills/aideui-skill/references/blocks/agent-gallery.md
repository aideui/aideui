# 智能体展廊

分类：AI 与智能体。展开渐变面板，查看各智能体的运行指标、工具和共享资料。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：cn。

## 最小可用示例

```tsx
import { AgentGallery } from "@/components/blocks/agent-gallery";

export default function Example() {
  return (<AgentGallery />);
}
```

## AgentGallery Props

| Prop | 必填 | Type |
|---|---|---|
| agents | 否 | `GalleryAgent[] \| undefined` |
| initialId | 否 | `string \| undefined` |
| onSelect | 否 | `((id: string) => void) \| undefined` |
