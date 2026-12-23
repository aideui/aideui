# agent-router

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-router.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentRouter (value)

```ts
({ history, motion, phase, controls, onInspectChange, onReroute, assignedTo, layout, title, count, request, model, confidence, threshold, destination, agents, locale, className }: AgentRouterProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `motion` | 否 | `"auto" \| "none" \| undefined` |  |
| `phase` | 否 | `"queued" \| "review" \| "routing" \| "routed" \| undefined` |  |
| `controls` | 否 | `ReactNode` |  |
| `onInspectChange` | 否 | `((open: boolean) => void) \| undefined` |  |
| `count` | 是 | `number` |  |
| `request` | 是 | `RequestCard` |  |
| `history` | 否 | `(RequestCard & { destination: string; confidence: number; reason?: string; processing?: boolean; })[] \| undefined` | Previously classified requests shown in the destination lanes. |
| `onReroute` | 否 | `((requestId: string, agentId: string) => void) \| undefined` |  |
| `assignedTo` | 否 | `string \| undefined` | Explicit manual assignment, independent of model confidence. |
| `layout` | 否 | `"lanes" \| "columns" \| undefined` |  |
| `model` | 是 | `string` |  |
| `confidence` | 是 | `number` | Confidence between 0 and 1. Uncertain or unknown destinations go to review. |
| `threshold` | 否 | `number \| undefined` |  |
| `destination` | 否 | `string \| undefined` |  |
| `agents` | 是 | `{ id: string; name: string; model: string; queue: number; activity: string; working?: boolean; score?: number; reason?: string; }[]` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentRouterProps (type)

```ts
export type AgentRouterProps = {
  title: string;
  motion?: "auto" | "none";
  phase?: "queued" | "routing" | "review" | "routed";
  controls?: ReactNode;
  onInspectChange?: (open:boolean) => void;
  count: number;
  request: RequestCard;
  /** Previously classified requests shown in the destination lanes. */
  history?: (RequestCard & { destination: string; confidence: number; reason?: string; processing?: boolean })[];
  onReroute?: (requestId: string, agentId: string) => void;
  /** Explicit manual assignment, independent of model confidence. */
  assignedTo?: string;
  layout?: "lanes" | "columns";
  model: string;
  /** Confidence between 0 and 1. Uncertain or unknown destinations go to review. */
  confidence: number;
  threshold?: number;
  destination?: string;
  agents: { id: string; name: string; model: string; queue: number; activity: string; working?: boolean; score?: number; reason?: string }[];
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 用 `history` 展示已分派的请求，`confidence` 和 `threshold` 都取 0 到 1 之间的数。
- 低于阈值或目标失效时转到人工复核。由业务侧传入实际队列。
- 手动改派时，`onReroute` 返回请求和助手编号。由宿主更新历史记录或当前请求的 `assignedTo`，并同步更新队列。
