# agent-issue-stack

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-issue-stack.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentIssue (type)

```ts
export type AgentIssue = {
  id: string;
  kind: string;
  title: string;
  description: string;
  priority: string;
  users: number;
  agent: string;
  status: string;
  time: string;
  pullRequest?: { label: string; href: string };
};
```

## AgentIssueStack (value)

```ts
({ issues, variant, onChange, locale, className }: AgentIssueStackProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `issues` | 是 | `AgentIssue[]` |  |
| `variant` | 否 | `"stack" \| "cycle" \| undefined` |  |
| `onChange` | 否 | `((id: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentIssueStackProps (type)

```ts
export type AgentIssueStackProps = {
  issues: AgentIssue[];
  variant?: "stack" | "cycle";
  onChange?: (id: string) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 用堆叠或循环视图逐条核对问题、影响人数、关联变更和处理进度。
- 适合逐条浏览。需要筛选、批量操作时选用表格。
