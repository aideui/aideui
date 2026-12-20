# agent-ops

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-ops.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentInbox (value)

```ts
({ view, tasks, title, onApprove, onReject, onRetry, onOpen, locale, motion, size, className }: AgentInboxProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `view` | 否 | `"list" \| "board" \| undefined` | Board groups tasks by state. List keeps the status filters. |
| `tasks` | 是 | `InboxTask[]` |  |
| `title` | 否 | `ReactNode` |  |
| `onApprove` | 否 | `((id: string) => void) \| undefined` |  |
| `onReject` | 否 | `((id: string) => void) \| undefined` |  |
| `onRetry` | 否 | `((id: string) => void) \| undefined` |  |
| `onOpen` | 否 | `((id: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `size` | 否 | `"md" \| "sm" \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentInboxProps (type)

```ts
export type AgentInboxProps = {
  /** Board groups tasks by state. List keeps the status filters. */
  view?: "list" | "board";
  tasks: InboxTask[];
  title?: ReactNode;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
  onRetry?: (id: string) => void;
  onOpen?: (id: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  size?: "md" | "sm";
  className?: string;
};
```

## AgentTaskState (type)

```ts
export type AgentTaskState = "running" | "needs-you" | "failed" | "done";
```

## AwayItem (type)

```ts
export type AwayItem = {
  id: string;
  title: string;
  kind: "needs-you" | "failed" | "done";
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
};
```

## AwaySummary (value)

```ts
({ awayFor, items, limit, onDismiss, locale, size, className }: AwaySummaryProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `awayFor` | 是 | `number` | How long the user was away, in milliseconds. |
| `items` | 是 | `AwayItem[]` |  |
| `limit` | 否 | `number \| undefined` | Initially show this many items in priority order. |
| `onDismiss` | 否 | `(() => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `size` | 否 | `"md" \| "sm" \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AwaySummaryProps (type)

```ts
export type AwaySummaryProps = {
  /** How long the user was away, in milliseconds. */
  awayFor: number;
  items: AwayItem[];
  /** Initially show this many items in priority order. */
  limit?: number;
  onDismiss?: () => void;
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};
```

## InboxTask (type)

```ts
export type InboxTask = {
  id: string;
  title: string;
  /** Which agent works on it. */
  agent?: string;
  status: AgentTaskState;
  startedAt?: number | Date;
  duration?: number;
  /** One line on where it stands, e.g. "等你确认退款金额". */
  summary?: string;
  /** The last few things it did, shown when the row opens. */
  recent?: string[];
};
```

## RunningNow (value)

```ts
({ tasks, onOpen, onPausedChange, onOpenTasks, locale, className }: RunningNowProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `tasks` | 是 | `(InboxTask & { paused?: boolean; step?: number; total?: number; })[]` |  |
| `onPausedChange` | 否 | `((id: string, paused: boolean) => void) \| undefined` |  |
| `onOpenTasks` | 否 | `(() => void) \| undefined` |  |
| `onOpen` | 否 | `((id: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## RunningNowProps (type)

```ts
export type RunningNowProps = {
  tasks: (InboxTask & { paused?: boolean; step?: number; total?: number })[];
  onPausedChange?: (id: string, paused: boolean) => void;
  onOpenTasks?: () => void;
  onOpen?: (id: string) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 后台任务列表或按状态分栏的看板（`view="board"`）（批准、驳回、重试）→ `AgentInbox`
- 顶栏的运行状态 → `RunningNow`
- 用户回来时的摘要 → `AwaySummary`。limit 控制初始条数，优先显示待确认和失败记录。

不要用：
- 一次对话里的步骤 → `AgentTrail`
