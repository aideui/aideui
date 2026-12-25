# agent-topology

自动生成；请勿编辑 API 部分。来源：`core/src/internal/agent-topology.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentLanes (value)

```ts
({ lanes, blocks, now, duration, windowControls, onDecision, onSelect, title, locale, size, motion, className }: AgentLanesProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `lanes` | 是 | `{ id: string; name: string; model?: string; icon?: ReactNode; }[]` |  |
| `blocks` | 是 | `LaneBlock[]` |  |
| `now` | 是 | `number` | Milliseconds since the run began. |
| `duration` | 否 | `number \| undefined` | Fixed timeline window in milliseconds. It follows now once the run exceeds this duration. |
| `windowControls` | 否 | `ReactNode` |  |
| `onDecision` | 否 | `((id: string, approved: boolean) => void) \| undefined` |  |
| `onSelect` | 否 | `((id: string) => void) \| undefined` |  |
| `title` | 否 | `ReactNode` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `size` | 否 | `"md" \| "sm" \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentLanesProps (type)

```ts
export type AgentLanesProps = {
  lanes: { id: string; name: string; model?: string; icon?: ReactNode }[];
  blocks: LaneBlock[];
  /** Milliseconds since the run began. */
  now: number;
  /** Fixed timeline window in milliseconds. It follows now once the run exceeds this duration. */
  duration?: number;
  windowControls?: ReactNode;
  onDecision?: (id: string, approved: boolean) => void;
  onSelect?: (id: string) => void;
  title?: ReactNode;
  locale?: AgentLocale;
  size?: "md" | "sm";
  motion?: import("../lib/motion").MotionPreference;
  className?: string;
};
```

## AgentTree (value)

```ts
(props: AgentTreeProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `motion` | 否 | `MotionPreference \| undefined` | Motion preference for the branching tree layout. |
| `root` | 是 | `TreeAgent` |  |
| `collapsed` | 否 | `string[] \| undefined` |  |
| `defaultCollapsed` | 否 | `string[] \| undefined` |  |
| `onCollapsedChange` | 否 | `((ids: string[]) => void) \| undefined` |  |
| `layout` | 否 | `"list" \| "tree" \| undefined` |  |
| `onAction` | 否 | `((agent: TreeAgent, action: "approve" \| "reject" \| "retry" \| "dismiss") => void) \| undefined` |  |
| `selectedId` | 否 | `string \| undefined` |  |
| `onSelect` | 否 | `((id: string) => void) \| undefined` |  |
| `currency` | 否 | `string \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentTreeProps (type)

```ts
export type AgentTreeProps = {
  /** Motion preference for the branching tree layout. */
  motion?: import("../lib/motion").MotionPreference;
  root: TreeAgent;
  collapsed?: string[];
  defaultCollapsed?: string[];
  onCollapsedChange?: (ids: string[]) => void;
  layout?: "list" | "tree";
  onAction?: (agent: TreeAgent, action: "approve" | "reject" | "retry" | "dismiss") => void;
  selectedId?: string;
  onSelect?: (id: string) => void;
  currency?: string;
  locale?: AgentLocale;
  className?: string;
};
```

## LaneBlock (type)

```ts
export type LaneBlock = {
  id: string;
  laneId: string;
  /** Id of the upstream block that handed this task over. */
  fromId?: string;
  title: string;
  description?: ReactNode;
  tools?: ReactNode;
  /** Milliseconds since the run began. */
  start: number;
  /** Omit while it is still running; it then grows to `now`. */
  end?: number;
  status: "running" | "waiting" | "done" | "failed";
};
```

## TreeAgent (type)

```ts
export type TreeAgent = {
  id: string;
  name: string;
  role?: string;
  model?: string;
  detail?: string;
  status: TreeAgentStatus;
  /** What it is doing right now. */
  activity?: string;
  cost?: number;
  duration?: number;
  avatar?: ReactNode;
  toolMarks?: ReactNode[];
  children?: TreeAgent[];
};
```

## TreeAgentStatus (type)

```ts
export type TreeAgentStatus = "running" | "waiting" | "done" | "failed" | "idle";
```
