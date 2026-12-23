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
  diff?: { added: number; removed: number };
};
```

## AgentIssueStack (value)

```ts
({ issues, variant, defaultAutoPlay, onChange, onOpen, locale, motion: preference, className }: AgentIssueStackProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `issues` | 是 | `AgentIssue[]` |  |
| `variant` | 否 | `"stack" \| "cycle" \| undefined` |  |
| `defaultAutoPlay` | 否 | `boolean \| undefined` | Start rotating automatically. Users can also start or stop rotation manually. |
| `onChange` | 否 | `((id: string) => void) \| undefined` |  |
| `onOpen` | 否 | `((issue: AgentIssue) => void) \| undefined` | Show local change details instead of navigating to the pull request. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentIssueStackProps (type)

```ts
export type AgentIssueStackProps = {
  issues: AgentIssue[];
  variant?: "stack" | "cycle";
  /** Start rotating automatically. Users can also start or stop rotation manually. */
  defaultAutoPlay?: boolean;
  onChange?: (id: string) => void;
  /** Show local change details instead of navigating to the pull request. */
  onOpen?: (issue: AgentIssue) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## 选型

- 逐条查看问题、影响人数和处理进度，切换到循环视图可预览前后两条。
- 用 stack 手动翻页，用 cycle 连续浏览。需要筛选或批量处理时选用表格。
