# 发票与红字单据

分类：财务。切换原发票和红字单据，选择冲销项目、调整金额，核对后确认。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：Button、cn。

## 最小可用示例

```tsx
import { InvoiceCredit } from "@/components/blocks/invoice-credit";

export default function Example() {
  return (<InvoiceCredit />);
}
```

## InvoiceCredit Props

| Prop | 必填 | Type |
|---|---|---|
| invoice | 否 | `string \| undefined` |
| issuer | 否 | `string \| undefined` |
| customer | 否 | `string \| undefined` |
| date | 否 | `string \| undefined` |
| lines | 否 | `CreditLine[] \| undefined` |
| onIssue | 否 | `((invoice: string, credits: { id: string; cents: number; }[]) => void \| Promise<void>) \| undefined` |
