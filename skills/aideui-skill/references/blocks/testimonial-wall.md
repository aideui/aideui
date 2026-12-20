# 用户评价墙

分类：页面结构。多列展示团队反馈，支持按列暂停、拖动和键盘浏览。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：Button、cn。

## 最小可用示例

```tsx
import { TestimonialWall } from "@/components/blocks/testimonial-wall";

export default function Example() {
  return (<TestimonialWall />);
}
```

## TestimonialWall Props

| Prop | 必填 | Type |
|---|---|---|
| title | 否 | `string \| undefined` |
| reviews | 否 | `{ name: string; role: string; quote: string; stars?: number; }[] \| undefined` |
