# 智能体运行检查器

分类：AI 与智能体。沿调用树回放每个智能体的执行过程，展开模型和工具调用查看结果与错误。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：Button、cn。

## 最小可用示例

```tsx
import { RunInspector } from "@/components/blocks/run-inspector";

export default function Example() {
  return (<RunInspector />);
}
```

## RunInspector Props

| Prop | 必填 | Type |
|---|---|---|
| title | 否 | `string \| undefined` |
| root | 否 | `RunNode \| undefined` |
| initialSeconds | 否 | `number \| undefined` |
| autoPlay | 否 | `boolean \| undefined` |
| onInspect | 否 | `((agentId: string, callId: string) => void) \| undefined` |
