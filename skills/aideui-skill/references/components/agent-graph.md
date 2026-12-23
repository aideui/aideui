# agent-graph

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-graph.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentGraph (value)

```ts
({ nodes, connections, event, callsPerMinute, cost, onReview, onInspect, motion, locale, className }: AgentGraphProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `nodes` | 是 | `AgentGraphNode[]` |  |
| `connections` | 是 | `{ from: string; to: string; }[]` |  |
| `event` | 否 | `{ id: string \| number; from: string; to: string; label: string; } \| undefined` | Change id for each request or response, including consecutive calls to the same tool. |
| `callsPerMinute` | 否 | `number \| undefined` |  |
| `cost` | 否 | `string \| undefined` |  |
| `onReview` | 否 | `((id: string) => void) \| undefined` |  |
| `onInspect` | 否 | `((id?: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |

## AgentGraphNode (type)

```ts
export type AgentGraphNode = {
  id: string;
  name: string;
  kind: "agent" | "tool" | "user";
  icon: ReactNode;
  detail?: string;
  /** Center of the node as percentages of the canvas. */
  x: number;
  y: number;
  needsYou?: boolean;
  status?: "idle" | "working" | "done" | "error";
  activity?: string;
  /** Metrics for this node alone. Network totals stay in the header. */
  cost?: string;
  callsPerMinute?: number;
  /** Play the exit while the caller retains this node for another 420ms. */
  leaving?: boolean;
};
```

## AgentGraphProps (type)

```ts
export type AgentGraphProps = {
  nodes: AgentGraphNode[];
  connections: { from: string; to: string }[];
  /** Change id for each request or response, including consecutive calls to the same tool. */
  event?: { id: string | number; from: string; to: string; label: string };
  callsPerMinute?: number;
  cost?: string;
  onReview?: (id: string) => void;
  onInspect?: (id?: string) => void;
  locale?: AgentLocale;
  className?: string;
  motion?: MotionPreference;
};
```

## 选型

- 沿连线追踪调用和返回，查看助手在等谁确认、哪一步失败。
- 节点位置用画布宽高的百分比表示。每次调用或返回都要更新事件 ID，即使连续调用同一个工具。
