# agent-observe

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-observe.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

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
| `motion` | 否 | `MotionPreference \| undefined` | Disable matrix transitions and animated numbers for static previews. |
| `matrixCells` | 否 | `number \| undefined` |  |
| `matrixColumns` | 否 | `number \| undefined` |  |
| `filesOpen` | 否 | `boolean \| undefined` | Control matrix file disclosure, or omit for native disclosure state. |
| `onFilesOpenChange` | 否 | `((open: boolean) => void) \| undefined` |  |
| `warnAt` | 否 | `number \| undefined` |  |
| `savedTokens` | 否 | `number \| undefined` |  |
| `toolbar` | 否 | `ReactNode` |  |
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
  /** Disable matrix transitions and animated numbers for static previews. */
  motion?: import("../../../lib/motion").MotionPreference;
  matrixCells?: number;
  matrixColumns?: number;
  /** Control matrix file disclosure, or omit for native disclosure state. */
  filesOpen?: boolean;
  onFilesOpenChange?: (open: boolean) => void;
  warnAt?: number;
  savedTokens?: number;
  toolbar?: ReactNode;
  onNewChat?: () => void;
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};
```

## TraceSpan (type)

```ts
export type TraceSpan = {
  id: string;
  name: string;
  detail?: string;
  icon?: ReactNode;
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
({ spans, defaultCollapsed, windowMs, now, selectedId, onSelect, title, currency, locale, size, className }: TraceWaterfallProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `spans` | 是 | `TraceSpan[]` |  |
| `defaultCollapsed` | 否 | `string[] \| undefined` | Initially fold these spans while keeping their descendants in totals. |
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
  /** Initially fold these spans while keeping their descendants in totals. */
  defaultCollapsed?: string[];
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

## 选型

- 上下文占用和压缩 → `ContextUsage`。用 `variant="matrix"` 查看各类占用格，逐个移出文件。压缩期间传入 `compacting`，完成后更新对话的 tokens。
- `ContextUsage` 的矩阵模式默认按 36 列显示 216 格。展开文件组可移出允许移除的文件。压缩后传入 `savedTokens` 显示节省量。
- 一次运行的耗时和花费 → `TraceWaterfall`
- 多智能体分工 → `AgentTree`；时间线 → `AgentLanes`

不要用：
- 业务指标 → `StatCard` / 图表

## 调用明细

按深度优先顺序提供 `TraceWaterfall` 的调用，`depth` 表示层级。使用 `windowMs` 限制可见时间跨度，`now` 驱动运行中条形。方向键切换或折叠调用，Enter 通过 `onSelect` 通知宿主更新 `selectedId`。

## 智能体分工

`AgentTree` 默认用列表展示。使用 `layout="tree"` 查看横向分支，费用包含后代节点。传入 `detail` 展示详情，使用 `onAction` 处理待确认节点的批准与拒绝、失败节点的重试与忽略。业务状态由宿主回传。

- 树形布局在宽度不足 560px 时缩进排列。collapsed 和 onCollapsedChange 用于控制分支折叠，顶部汇总包含已收起的子节点。
