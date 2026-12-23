# context-window

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/context-window.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ContextCompaction (value)

```ts
({ title, model, items, limit, threshold, rows, motion, compacting, onCompact, onReplay, locale, className }: ContextCompactionProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `items` | 是 | `ContextSlice[]` |  |
| `limit` | 是 | `number` |  |
| `threshold` | 是 | `number` | Token count at which the host starts automatic compaction. |
| `compacting` | 否 | `boolean \| string[] \| undefined` |  |
| `model` | 否 | `string \| undefined` |  |
| `rows` | 否 | `number \| undefined` |  |
| `motion` | 否 | `"auto" \| "none" \| undefined` |  |
| `onReplay` | 否 | `(() => void) \| undefined` |  |
| `onCompact` | 否 | `(() => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ContextCompactionProps (type)

```ts
export type ContextCompactionProps = {
  title: string;
  items: ContextSlice[];
  limit: number;
  /** Token count at which the host starts automatic compaction. */
  threshold: number;
  compacting?: boolean | string[];
  model?: string;
  rows?: number;
  motion?: "auto" | "none";
  onReplay?: () => void;
  onCompact?: () => void;
  locale?: AgentLocale;
  className?: string;
};
```

## ContextMap (value)

```ts
({ agents, value, onChange, onRemove, onCompact, onReset, individual, compacting, locale, className }: ContextMapProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `agents` | 是 | `ContextMapAgent[]` |  |
| `value` | 是 | `string` |  |
| `onChange` | 是 | `(agentId: string) => void` |  |
| `individual` | 否 | `boolean \| undefined` |  |
| `compacting` | 否 | `boolean \| undefined` |  |
| `onCompact` | 否 | `(() => void) \| undefined` |  |
| `onReset` | 否 | `(() => void) \| undefined` |  |
| `onRemove` | 否 | `((agentId: string, segmentId: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ContextMapAgent (type)

```ts
export type ContextMapAgent = { id: string; name: string; limit: number; segments: ContextSegment[]; before?: ContextSegment[] };
```

## ContextMapProps (type)

```ts
export type ContextMapProps = {
  agents: ContextMapAgent[];
  value: string;
  onChange: (agentId: string) => void;
  individual?: boolean;
  compacting?: boolean;
  onCompact?: () => void;
  onReset?: () => void;
  onRemove?: (agentId: string, segmentId: string) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## ContextSlice (type)

```ts
export type ContextSlice = Omit<ContextSegment, "kind"> & {
  kind: ContextSegmentKind | "user" | "assistant" | "summary" | "tool";
  apps?: string[];
  appActions?: ToolAction[];
  action?: ToolAction;
  before?: number;
  count?: number;
};
```
