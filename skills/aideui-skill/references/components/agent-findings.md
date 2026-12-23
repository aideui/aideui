# agent-findings

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-findings.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentCheck (type)

```ts
export type AgentCheck = { id: string; name: string; task: string; completed: number; total: number; icon?: ReactNode; model?: string };
```

## AgentFinding (type)

```ts
export type AgentFinding = {
  id: string;
  agentId: string;
  severity: "critical" | "warning" | "info";
  title: string;
  source: string;
  time: string;
};
```

## AgentFindings (value)

```ts
({ agents, findings, title, onOpen, limit, locale, motion, className }: AgentFindingsProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `agents` | 是 | `AgentCheck[]` |  |
| `title` | 否 | `string \| undefined` |  |
| `onOpen` | 否 | `((finding: AgentFinding) => void) \| undefined` | Receive the opened finding in place of the default detail dialog. |
| `findings` | 是 | `AgentFinding[]` | Newest first. Counts include findings outside the visible feed. |
| `limit` | 否 | `number \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |

## AgentFindingsProps (type)

```ts
export type AgentFindingsProps = {
  agents: AgentCheck[];
  title?: string;
  /** Receive the opened finding in place of the default detail dialog. */
  onOpen?: (finding: AgentFinding) => void;
  /** Newest first. Counts include findings outside the visible feed. */
  findings: AgentFinding[];
  limit?: number;
  locale?: AgentLocale;
  className?: string;
  motion?: MotionPreference;
};
```

## 选型

- 多位助手同时检查同一个项目时，先看总进度和严重告警，再选择助手查看对应的发现。
- 按时间从新到旧传入 `findings`，用 `agentId` 关联检查助手。`limit` 只控制显示条数，筛选不会改变全部告警的统计。
- 默认点击发现会打开详情。若需要跳转到代码或自定义处理流程，传入 `onOpen`。
