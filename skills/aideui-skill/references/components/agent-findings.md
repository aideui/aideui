# agent-findings

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-findings.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentCheck (type)

```ts
export type AgentCheck = { id: string; name: string; task: string; completed: number; total: number };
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
({ agents, findings, limit, locale, className }: AgentFindingsProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `agents` | 是 | `AgentCheck[]` |  |
| `findings` | 是 | `AgentFinding[]` | Newest first. Counts include findings outside the visible feed. |
| `limit` | 否 | `number \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentFindingsProps (type)

```ts
export type AgentFindingsProps = {
  agents: AgentCheck[];
  /** Newest first. Counts include findings outside the visible feed. */
  findings: AgentFinding[];
  limit?: number;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 汇总多位助手的检查进度、告警和最新发现。
- 按时间倒序传入发现，列表显示上限不影响告警总数。
