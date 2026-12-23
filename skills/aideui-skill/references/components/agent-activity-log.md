# agent-activity-log

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-activity-log.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentActivityLog (value)

```ts
({ title, entries, streaming, action, onDecision, motion, locale, className }: AgentActivityLogProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `entries` | 是 | `AgentLogEntry[]` |  |
| `streaming` | 否 | `boolean \| undefined` |  |
| `action` | 否 | `ReactNode` |  |
| `onDecision` | 否 | `((id: string, choice: "approved" \| "deferred") => void) \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentActivityLogProps (type)

```ts
export type AgentActivityLogProps = {
  title: string;
  entries: AgentLogEntry[];
  streaming?: boolean;
  action?: ReactNode;
  onDecision?: (id: string, choice: "approved" | "deferred") => void;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```

## AgentLogEntry (type)

```ts
export type AgentLogEntry = {
  id: string;
  /** Earlier event IDs. Use multiple parents to merge branches. Defaults to the preceding entry. */
  parents?: string[];
  lane: number;
  phase?: string;
  agent: string;
  text: string;
  time: string;
  chip?: { label: string; href?: string; icon?: ReactNode };
  quote?: string;
  result?: string;
  status?: "running" | "done" | "failed";
  /** Short description announced before the event. */
  kind?: string;
  decision?: "pending" | "approved" | "deferred";
};
```

## 选型

- 在日志中展示并行任务的分叉、汇合与等待确认的步骤。
- 按时间传入记录，lane 从 0 开始。分支指向同一父记录，合并时在 parents 中列出多个来源。仅在业务确认后更新 decision。
