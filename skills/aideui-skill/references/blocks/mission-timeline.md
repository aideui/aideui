# 智能体任务时间轴

分类：AI 与智能体。在同一时间轴查看各智能体的任务，联动筛选活动曲线和待办，并处理审批与重试。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：Button、cn。

## 最小可用示例

```tsx
import { MissionTimeline } from "@/components/blocks/mission-timeline";

export default function Example() {
  return (<MissionTimeline />);
}
```

## MissionTimeline Props

| Prop | 必填 | Type |
|---|---|---|
| lanes | 否 | `MissionLane[] \| undefined` |
| duration | 否 | `number \| undefined` |
| onAnswer | 否 | `((id: string, answer: "\u6279\u51C6" \| "\u9000\u56DE" \| "\u91CD\u8BD5") => void) \| undefined` |
