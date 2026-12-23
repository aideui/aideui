# agent-ops

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-ops.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentInbox (value)

```ts
({ view, tasks, defaultOpenId, expandedId, onExpandedChange, title, onApprove, onReject, onRetry, onOpen, locale, motion, size, className }: AgentInboxProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `view` | 否 | `"list" \| "board" \| "grouped" \| undefined` | Board groups tasks by state. List keeps the status filters. |
| `defaultOpenId` | 否 | `string \| undefined` |  |
| `expandedId` | 否 | `string \| null \| undefined` | Set to null to collapse all task details in controlled mode. |
| `onExpandedChange` | 否 | `((id: string \| null) => void) \| undefined` |  |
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
  view?: "list" | "board" | "grouped";
  defaultOpenId?: string;
  /** Set to null to collapse all task details in controlled mode. */
  expandedId?: string | null;
  onExpandedChange?: (id: string | null) => void;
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
  busy?: boolean;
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
({ awayFor, items, collapsed, defaultCollapsed, onCollapsedChange, limit, onDismiss, locale, motion, size, className }: AwaySummaryProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `collapsed` | 否 | `boolean \| undefined` |  |
| `defaultCollapsed` | 否 | `boolean \| undefined` |  |
| `onCollapsedChange` | 否 | `((collapsed: boolean) => void) \| undefined` |  |
| `awayFor` | 是 | `number` | How long the user was away, in milliseconds. |
| `items` | 是 | `AwayItem[]` |  |
| `limit` | 否 | `number \| undefined` | Initially show this many items in priority order. |
| `onDismiss` | 否 | `(() => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `size` | 否 | `"md" \| "sm" \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AwaySummaryProps (type)

```ts
export type AwaySummaryProps = {
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** How long the user was away, in milliseconds. */
  awayFor: number;
  items: AwayItem[];
  /** Initially show this many items in priority order. */
  limit?: number;
  onDismiss?: () => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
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
  model?: string;
  searches?: number;
  toolCalls?: number;
  recentTimes?: string[];
};
```

## RunningNow (value)

```ts
({ tasks, defaultOpen, onOpen, onPausedChange, onOpenTasks, locale, className }: RunningNowProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `tasks` | 是 | `(InboxTask & { paused?: boolean; step?: number; total?: number; })[]` |  |
| `defaultOpen` | 否 | `boolean \| undefined` |  |
| `onPausedChange` | 否 | `((id: string, paused: boolean) => void) \| undefined` |  |
| `onOpenTasks` | 否 | `(() => void) \| undefined` |  |
| `onOpen` | 否 | `((id: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## RunningNowProps (type)

```ts
export type RunningNowProps = {
  tasks: (InboxTask & { paused?: boolean; step?: number; total?: number })[];
  defaultOpen?: boolean;
  onPausedChange?: (id: string, paused: boolean) => void;
  onOpenTasks?: () => void;
  onOpen?: (id: string) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 用 `AgentInbox` 展示后台任务。board 按状态分栏，grouped 按状态纵向分组，list 显示筛选后的任务。
- 处理批准、驳回和重试后，更新对应任务的状态和处理记录。
- 顶栏的运行状态 → `RunningNow`
- 用户回来时的摘要 → `AwaySummary`。limit 控制初始条数，优先显示待确认和失败记录。
- 按 Esc 或点击“知道了”折叠摘要。再次打开时焦点会回到先前的操作。通过 collapsed 和 onCollapsedChange 控制折叠状态。

不要用：
- 一次对话里的步骤 → `AgentTrail`
