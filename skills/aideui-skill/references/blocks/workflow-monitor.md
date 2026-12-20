# 工作流监视器

分类：AI 与智能体。回放智能体在浏览器内的操作，按页面查看日志，接管表单并交还控制权。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：Button、cn。

## 最小可用示例

```tsx
import { WorkflowMonitor } from "@/components/blocks/workflow-monitor";

export default function Example() {
  return (<WorkflowMonitor />);
}
```

## WorkflowMonitor Props

| Prop | 必填 | Type |
|---|---|---|
| agent | 否 | `string \| undefined` |
| workspace | 否 | `string \| undefined` |
| intervalMs | 否 | `number \| undefined` |
| onControlChange | 否 | `((manual: boolean) => void) \| undefined` |
| onComplete | 否 | `((data: { workspace: string; digest: boolean; }) => void) \| undefined` |
