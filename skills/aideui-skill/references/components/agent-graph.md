# agent-graph

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-graph.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentGraph (value)

```ts
({ nodes, connections, event, callsPerMinute, cost, onReview, locale, className }: AgentGraphProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `nodes` | 是 | `AgentGraphNode[]` |  |
| `connections` | 是 | `{ from: string; to: string; }[]` |  |
| `event` | 否 | `{ id: string \| number; from: string; to: string; label: string; } \| undefined` | Change id for each request or response, including consecutive calls to the same tool. |
| `callsPerMinute` | 否 | `number \| undefined` |  |
| `cost` | 否 | `string \| undefined` |  |
| `onReview` | 否 | `((id: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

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
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 查看助手、工具和用户之间的调用与返回，定位等待确认的助手。
- 坐标用百分比表示。每次请求或返回传入新的事件编号和方向，确认操作由调用方处理。
