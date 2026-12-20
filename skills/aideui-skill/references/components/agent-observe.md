# agent-observe

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-observe.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentLanes (value)

```ts
({ lanes, blocks, now, duration, onDecision, onSelect, title, locale, size, className }: AgentLanesProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `lanes` | 是 | `{ id: string; name: string; model?: string; icon?: ReactNode; }[]` |  |
| `blocks` | 是 | `LaneBlock[]` |  |
| `now` | 是 | `number` | Milliseconds since the start of the window. |
| `duration` | 否 | `number \| undefined` | Optional fixed timeline window in milliseconds. |
| `onDecision` | 否 | `((id: string, approved: boolean) => void) \| undefined` |  |
| `onSelect` | 否 | `((id: string) => void) \| undefined` |  |
| `title` | 否 | `ReactNode` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `size` | 否 | `"md" \| "sm" \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentLanesProps (type)

```ts
export type AgentLanesProps = {
  lanes: { id: string; name: string; model?: string; icon?: ReactNode }[];
  blocks: LaneBlock[];
  /** Milliseconds since the start of the window. */
  now: number;
  /** Optional fixed timeline window in milliseconds. */
  duration?: number;
  onDecision?: (id: string, approved: boolean) => void;
  onSelect?: (id: string) => void;
  title?: ReactNode;
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};
```

## AgentTree (value)

```ts
({ root, selectedId, onSelect, onAction, layout, currency, locale, className }: AgentTreeProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `root` | 是 | `TreeAgent` |  |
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
  root: TreeAgent;
  layout?: "list" | "tree";
  onAction?: (agent: TreeAgent, action: "approve" | "reject" | "retry" | "dismiss") => void;
  selectedId?: string;
  onSelect?: (id: string) => void;
  currency?: string;
  locale?: AgentLocale;
  className?: string;
};
```

## ContextSegment (type)

```ts
export type ContextSegment = {
  id: string;
  label: string;
  tokens: number;
  kind?: ContextSegmentKind;
  /** Files and memories can be taken out of the context. */
  removable?: boolean;
};
```

## ContextSegmentKind (type)

```ts
export type ContextSegmentKind = "system" | "tools" | "memory" | "files" | "chat" | "other";
```

## ContextUsage (value)

```ts
({ variant, locale, size, className, ...props }: ContextUsageProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `segments` | 是 | `ContextSegment[]` |  |
| `limit` | 是 | `number` | The model's context window in tokens. |
| `cost` | 否 | `number \| undefined` | Spend so far in this conversation. |
| `currency` | 否 | `string \| undefined` |  |
| `onRemove` | 否 | `((id: string) => void) \| undefined` |  |
| `onCompact` | 否 | `(() => void) \| undefined` | Summarise older turns to free room. |
| `variant` | 否 | `"inline" \| "card" \| "matrix" \| undefined` | inline: a small ring for the composer toolbar that opens the breakdown. |
| `compacting` | 否 | `boolean \| undefined` | Highlight the conversation during asynchronous compaction. |
| `model` | 否 | `string \| undefined` |  |
| `onNewChat` | 否 | `(() => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `size` | 否 | `"md" \| "sm" \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ContextUsageProps (type)

```ts
export type ContextUsageProps = {
  segments: ContextSegment[];
  /** The model's context window in tokens. */
  limit: number;
  /** Spend so far in this conversation. */
  cost?: number;
  currency?: string;
  onRemove?: (id: string) => void;
  /** Summarise older turns to free room. */
  onCompact?: () => void;
  /** inline: a small ring for the composer toolbar that opens the breakdown. */
  variant?: "card" | "inline" | "matrix";
  /** Highlight the conversation during asynchronous compaction. */
  compacting?: boolean;
  model?: string;
  onNewChat?: () => void;
  locale?: AgentLocale;
  size?: "md" | "sm";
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
  /** Milliseconds from the start of the window. */
  start: number;
  /** Omit while it is still running; it then grows to `now`. */
  end?: number;
  status: "running" | "waiting" | "done" | "failed";
};
```

## TraceSpan (type)

```ts
export type TraceSpan = {
  id: string;
  name: string;
  kind: "llm" | "tool" | "agent" | "other";
  /** Milliseconds from the start of the run. */
  start: number;
  /** Milliseconds; omit while running. */
  duration?: number;
  depth?: number;
  tokens?: number;
  cost?: number;
  status?: "ok" | "error" | "running";
};
```

## TraceWaterfall (value)

```ts
({ spans, windowMs, now, selectedId, onSelect, title, currency, locale, size, className }: TraceWaterfallProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `spans` | 是 | `TraceSpan[]` |  |
| `windowMs` | 否 | `number \| undefined` | Optional sliding time window in milliseconds. |
| `now` | 否 | `number \| undefined` | Milliseconds since the start, for spans still running. |
| `selectedId` | 否 | `string \| undefined` |  |
| `onSelect` | 否 | `((id: string) => void) \| undefined` |  |
| `title` | 否 | `ReactNode` |  |
| `currency` | 否 | `string \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `size` | 否 | `"md" \| "sm" \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## TraceWaterfallProps (type)

```ts
export type TraceWaterfallProps = {
  spans: TraceSpan[];
  /** Optional sliding time window in milliseconds. */
  windowMs?: number;
  /** Milliseconds since the start, for spans still running. */
  now?: number;
  selectedId?: string;
  onSelect?: (id: string) => void;
  title?: ReactNode;
  currency?: string;
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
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
  children?: TreeAgent[];
};
```

## TreeAgentStatus (type)

```ts
export type TreeAgentStatus = "running" | "waiting" | "done" | "failed" | "idle";
```

## 选型

- 上下文占用和压缩 → `ContextUsage`。用 `variant="matrix"` 查看各类占用格，逐个移出文件。压缩期间传入 `compacting`，完成后更新对话的 tokens。
- 一次运行的耗时和花费 → `TraceWaterfall`
- 多智能体分工 → `AgentTree`；时间线 → `AgentLanes`

不要用：
- 业务指标 → `StatCard` / 图表

## 调用明细

按深度优先顺序提供 `TraceWaterfall` 的调用，`depth` 表示层级。使用 `windowMs` 限制可见时间跨度，`now` 驱动运行中条形。方向键切换或折叠调用，Enter 通过 `onSelect` 通知宿主更新 `selectedId`。

## 智能体分工

`AgentTree` 默认用列表展示。使用 `layout="tree"` 查看横向分支，费用包含后代节点。传入 `detail` 展示详情，使用 `onAction` 处理待确认节点的批准与拒绝、失败节点的重试与忽略。业务状态由宿主回传。
