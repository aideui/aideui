# 智能体调度台

分类：AI 与智能体。按状态联动筛选活动曲线、团队层级和待办，处理审批与失败重试。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：Button。

## 最小可用示例

```tsx
import { MissionControl } from "@/components/blocks/mission-control";

export default function Example() {
  return (<MissionControl />);
}
```

## MissionControl Props

| Prop | 必填 | Type |
|---|---|---|
| agents | 否 | `MissionAgent[] \| undefined` |
| onAnswer | 否 | `((id: string, answer: "\u6279\u51C6" \| "\u9000\u56DE" \| "\u91CD\u8BD5") => void) \| undefined` |
