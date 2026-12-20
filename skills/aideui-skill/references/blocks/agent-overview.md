# 智能体运行概览

分类：AI 与智能体。查看单个智能体的调用、工时、预算、响应速度、迁移进度和下次运行安排。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：AgentTimeSplit、LatencyRange、TokenBudget、ToolActivity。

## 最小可用示例

```tsx
import { AgentOverview } from "@/components/blocks/agent-overview";

export default function Example() {
  return (<AgentOverview />);
}
```

## AgentOverview Props

| Prop | 必填 | Type |
|---|---|---|
| activity | 否 | `ActivityDay[] \| undefined` |
| toolNames | 否 | `string[] \| undefined` |
| budgetRuns | 否 | `BudgetRun[] \| undefined` |
| limit | 否 | `number \| undefined` |
| latency | 否 | `LatencySample[] \| undefined` |
| minutes | 否 | `{ working: number; tools: number; waiting: number; idle: number; } \| undefined` |
| migration | 否 | `{ source: string; destination: string; completed: number; total: number; } \| undefined` |
| next | 否 | `{ label: string; start: string; end: string; note: string; } \| undefined` |
| onOpen | 否 | `((card: string) => void) \| undefined` |
