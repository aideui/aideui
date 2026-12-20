# 销售指标分析

分类：看板首屏。切换销售指标和统计周期，对比趋势、查看产品和渠道排名并导出数据。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：Button、StatCard、TrendChart、cn。

## 最小可用示例

```tsx
import { MetricsDashboard } from "@/components/blocks/metrics-dashboard";

export default function Example() {
  return (<MetricsDashboard />);
}
```

## MetricsDashboard Props

| Prop | 必填 | Type |
|---|---|---|
| entries | 否 | `SalesEntry[] \| undefined` |
| onExport | 否 | `((rows: SalesEntry[]) => void) \| undefined` |
