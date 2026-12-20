# 团队任务板

分类：协作与项目。按标签和关键词筛选任务，快速添加、拖动跨列或在侧栏使用方向键更改状态。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：Button、Drawer、cn。

## 最小可用示例

```tsx
import { TaskBoard } from "@/components/blocks/task-board";

export default function Example() {
  return (<TaskBoard />);
}
```

## TaskBoard Props

| Prop | 必填 | Type |
|---|---|---|
| title | 否 | `string \| undefined` |
| initialTasks | 否 | `TeamTask[] \| undefined` |
| onChange | 否 | `((items: TeamTask[]) => void) \| undefined` |
