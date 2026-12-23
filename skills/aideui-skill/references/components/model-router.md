# model-router

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/model-router.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ModelRoute (type)

```ts
export type ModelRoute = { id: string; name: string; icon?: ReactNode; price: number; p95: number };
```

## ModelRouter (value)

```ts
({ title, routes, policies, initialPolicy, initialFallback, initialSource, environment, version, onDeploy, locale, motion, className }: ModelRouterProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `routes` | 是 | `ModelRoute[]` |  |
| `policies` | 是 | `RoutingPolicy[]` |  |
| `initialPolicy` | 否 | `string \| undefined` |  |
| `initialFallback` | 否 | `string \| undefined` |  |
| `initialSource` | 否 | `string \| undefined` | Opt into per-route failover and a live policy baseline. |
| `environment` | 否 | `string \| undefined` |  |
| `version` | 否 | `number \| undefined` | Host-provided revision of the active policy. |
| `onDeploy` | 否 | `((config: { policy: string; fallback: string; source?: string; fallbackEnabled?: boolean; shares: Record<string, number>; }) => Promise<void>) \| undefined` |  |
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
  /** Opt into per-route failover and a live policy baseline. */
  initialSource?: string;
  environment?: string;
  /** Host-provided revision of the active policy. */
  version?: number;
  onDeploy?: (config: { policy: string; fallback: string; source?: string; fallbackEnabled?: boolean; shares: Record<string, number> }) => Promise<void>;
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
- 指定 initialSource 时，以初始策略为已生效状态。回退开启时，故障模型与备用模型必须不同。部署回调会额外收到 source 和 fallbackEnabled，关闭回退时宿主应忽略备用模型。部署成功后可还原到最近一次生效的配置。
