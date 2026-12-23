# token-flow

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/token-flow.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## TokenFlow (value)

```ts
({ title, routes, previous, nodeIcons, animate, locale, className }: TokenFlowProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `routes` | 是 | `TokenRoute[]` |  |
| `previous` | 否 | `{ tokens: number; cost: number; } \| undefined` | Optional comparison with a previous run, using USD for cost. |
| `nodeIcons` | 否 | `Record<string, "delivered" \| "user" \| "cancelled" \| "system" \| "turns" \| "tools" \| "files" \| "memory" \| "model" \| "box" \| "retried"> \| undefined` |  |
| `animate` | 否 | `boolean \| undefined` | Count up and draw the routes on mount unless reduced motion is enabled. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## TokenFlowProps (type)

```ts
export type TokenFlowProps = {
  title: ReactNode;
  routes: TokenRoute[];
  /** Optional comparison with a previous run, using USD for cost. */
  previous?: { tokens: number; cost: number };
  nodeIcons?: Record<string, keyof typeof icons>;
  /** Count up and draw the routes on mount unless reduced motion is enabled. */
  animate?: boolean;
  locale?: AgentLocale;
  className?: string;
};
```

## TokenRoute (type)

```ts
export type TokenRoute = { source: string; model: string; outcome: string; tokens: number; pricePerK: number };
```

## 选型

- 用 `TokenFlow` 按来源、模型和结果追踪 Token 与费用，聚焦卡片查看关联路径。
- 每条路径只计一次，pricePerK 为每千 Token 的美元单价。切换 USD 改变流带宽度，Enter 展开费用明细。
- `previous` 传入上次运行的 Token 总量与美元费用。切换计量单位时，汇总、占比和路径宽度会一起更新。
- `nodeIcons` 按节点名称指定图标。模型卡底部的分段条展示各结果的占比，同一模型单价一致时显示每千 Token 单价。
- 传入 `animate` 播放入场计数与连线动画。开启系统减少动态效果时直接显示结果。展开明细后可按 Esc 收起。
