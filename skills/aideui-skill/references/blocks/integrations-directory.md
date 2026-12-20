# 集成目录

分类：设置。按分类和连接状态筛选应用，搜索名称或能力，连接、重试或断开应用。

由源码类型生成；继承的 DOM 属性一并列出。默认值与插槽优先级见 registry 内源码。

依赖：core ^0.16.0；组件：Button、Panel、StatusBadge、ToolbarSearchInput、cn。

## 最小可用示例

```tsx
"use client";

import { IntegrationsDirectory } from "@/components/blocks/integrations-directory";

export default function Example() {
  return (<IntegrationsDirectory onConnect={app => console.log(app.name)} />);
}
```

## IntegrationsDirectory Props

| Prop | 必填 | Type |
|---|---|---|
| integrations | 否 | `Integration[] \| undefined` |
| onConnect | 否 | `((integration: Integration) => Promise<void> \| void) \| undefined` |
| className | 否 | `string \| undefined` |
