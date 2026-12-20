# token-flow

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/token-flow.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## TokenFlow (value)

```ts
({ title, routes, locale, className }: TokenFlowProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `routes` | 是 | `TokenRoute[]` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## TokenFlowProps (type)

```ts
export type TokenFlowProps = { title: ReactNode; routes: TokenRoute[]; locale?: AgentLocale; className?: string };
```

## TokenRoute (type)

```ts
export type TokenRoute = { source: string; model: string; outcome: string; tokens: number; pricePerK: number };
```

## 选型

- 用 `TokenFlow` 按来源、模型和结果追踪 Token 与费用，聚焦卡片查看关联路径。
- 每条路径只计一次，pricePerK 为每千 Token 的美元单价。切换 USD 改变流带宽度，Enter 展开费用明细。
