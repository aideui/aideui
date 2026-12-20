# agent-branches

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-branches.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentBranch (type)

```ts
export type AgentBranch = {
  id: string;
  name: string;
  task: string;
  /** Start and finish in seconds relative to the beginning of the run. */
  start: number;
  end: number;
  tokens: number;
};
```

## AgentBranches (value)

```ts
({ title, lead, leadTokens, contextLimit, duration, elapsed, groups, locale, className }: AgentBranchesProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `lead` | 是 | `string` |  |
| `leadTokens` | 是 | `number` |  |
| `contextLimit` | 是 | `number` |  |
| `duration` | 是 | `number` |  |
| `elapsed` | 是 | `number` |  |
| `groups` | 是 | `AgentBranch[][]` | Each group forks together and rejoins when its last agent finishes. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentBranchesProps (type)

```ts
export type AgentBranchesProps = {
  title: string;
  lead: string;
  leadTokens: number;
  contextLimit: number;
  duration: number;
  elapsed: number;
  /** Each group forks together and rejoins when its last agent finishes. */
  groups: AgentBranch[][];
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 查看主线分派任务、等待子助手和重新汇合的时间。
- 每组同时开始，最晚完成的分支确定汇合点。按秒传入回放进度，分支用量按已运行时长占比估算。
