# model-router

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/model-router.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ModelRoute (type)

```ts
export type ModelRoute = { id: string; name: string; price: number; p95: number };
```

## ModelRouter (value)

```ts
({ title, routes, policies, initialPolicy, initialFallback, onDeploy, locale, motion, className }: ModelRouterProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `routes` | 是 | `ModelRoute[]` |  |
| `policies` | 是 | `RoutingPolicy[]` |  |
| `initialPolicy` | 否 | `string \| undefined` |  |
| `initialFallback` | 否 | `string \| undefined` |  |
| `onDeploy` | 否 | `((config: { policy: string; fallback: string; shares: Record<string, number>; }) => Promise<void>) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ModelRouterProps (type)

```ts
export type ModelRouterProps = {
  title: ReactNode;
  routes: ModelRoute[];
  policies: RoutingPolicy[];
  initialPolicy?: string;
  initialFallback?: string;
  onDeploy?: (config: { policy: string; fallback: string; shares: Record<string, number> }) => Promise<void>;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## RoutingPolicy (type)

```ts
export type RoutingPolicy = { id: string; label: string; weights: Record<string, number> };
```

## 选型

- `ModelRouter` 将策略权重正规化为流量比例。每千 Token 的美元价格按未取整比例加权，延迟 p95 单位为毫秒。
- 更换回退模型后通过 onDeploy 提交策略、备用模型和 0 到 1 之间的份额。提交中锁定配置，失败允许重试。演示使用本地计时器。
