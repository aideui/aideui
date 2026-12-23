# agent-flowchart

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-flowchart.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentFlowchart (value)

```ts
({ locale, title, nodes, edges, selectedId: controlledId, onSelect, kindLabels, selectedLabel, nextLabel, action, note, renderInsert, motion, className, }: { title?: string; locale?: "zh" | "en"; nodes: AgentFlowNode[]; edges?: AgentFlowEdge[]; selectedId?: string; onSelect?: (id: string) => void; kindLabels?: Partial<Record<AgentFlowNode["kind"], string>>; selectedLabel?: string; nextLabel?: string; action?: ReactNode; note?: ReactNode; renderInsert?: (after: AgentFlowNode, before?: AgentFlowNode) => ReactNode; motion?: MotionPreference; className?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 否 | `string \| undefined` |  |
| `locale` | 否 | `"zh" \| "en" \| undefined` |  |
| `nodes` | 是 | `AgentFlowNode[]` |  |
| `edges` | 否 | `AgentFlowEdge[] \| undefined` |  |
| `selectedId` | 否 | `string \| undefined` |  |
| `onSelect` | 否 | `((id: string) => void) \| undefined` |  |
| `kindLabels` | 否 | `Partial<Record<AgentFlowKind, string>> \| undefined` |  |
| `selectedLabel` | 否 | `string \| undefined` |  |
| `nextLabel` | 否 | `string \| undefined` |  |
| `action` | 否 | `ReactNode` | Optional controls alongside the workflow title. |
| `note` | 否 | `ReactNode` | Optional run summary to display alongside the current selection. |
| `renderInsert` | 否 | `((after: AgentFlowNode, before?: AgentFlowNode) => ReactNode) \| undefined` | An insertion control between two steps or at the end of a branch. |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentFlowEdge (type)

```ts
export type AgentFlowEdge = {
  from: string;
  to: string;
  label?: string;
};
```

## AgentFlowKind (type)

```ts
export type AgentFlowKind = "trigger" | "action" | "condition";
```

## AgentFlowNode (type)

```ts
export type AgentFlowNode = {
  id: string;
  kind: AgentFlowKind;
  title: string;
  body?: string;
  detail?: string;
  icon?: ReactNode;
  /** Terminal branch label. Put branch steps after the common sequence. */
  branch?: string;
  status?: "ready" | "running" | "passed" | "skipped";
  elapsed?: string;
  x?: number;
  y?: number;
};
```
