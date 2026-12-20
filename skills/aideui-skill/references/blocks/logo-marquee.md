# 品牌滚动条

分类：页面结构。双向展示合作品牌，支持悬停减速、拖动和键盘聚焦。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：Button、cn。

## 最小可用示例

```tsx
import { LogoMarquee } from "@/components/blocks/logo-marquee";

export default function Example() {
  return (<LogoMarquee />);
}
```

## LogoMarquee Props

| Prop | 必填 | Type |
|---|---|---|
| title | 否 | `string \| undefined` |
| logos | 否 | `ReactNode[] \| undefined` |
