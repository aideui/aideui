# 关键指标看板

分类：看板首屏。联动切换统计区间，查看收入、邮件和退款趋势，对比本期与上期销售并聚焦单品。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：StatCard、TrendChart、Button。

## 最小可用示例

```tsx
import { KpiBoard } from "@/components/blocks/kpi-board";

export default function Example() {
  return (<KpiBoard />);
}
```

## KpiBoard Props

| Prop | 必填 | Type |
|---|---|---|
| days | 否 | `KpiDay[] \| undefined` |
| product | 否 | `string \| undefined` |
| onRangeChange | 否 | `((days: number) => void) \| undefined` |
