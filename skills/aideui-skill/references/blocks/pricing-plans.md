# 套餐对比

分类：设置。切换按月或按年计费，展开三档套餐详情并选择方案。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：Button、cn。

## 最小可用示例

```tsx
import { PricingPlans } from "@/components/blocks/pricing-plans";

export default function Example() {
  return (<PricingPlans />);
}
```

## PricingPlans Props

| Prop | 必填 | Type |
|---|---|---|
| plans | 否 | `PricingPlan[] \| undefined` |
| onSelect | 否 | `((plan: PricingPlan, annual: boolean) => void) \| undefined` |
