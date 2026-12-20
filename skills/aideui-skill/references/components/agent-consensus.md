# agent-consensus

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-consensus.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentConsensus (value)

```ts
({ question, agents, options, rounds, locale, className }: AgentConsensusProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `question` | 是 | `string` |  |
| `agents` | 是 | `{ id: string; name: string; }[]` |  |
| `options` | 是 | `{ id: string; name: string; hint?: string; }[]` |  |
| `rounds` | 是 | `ConsensusVote[][]` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentConsensusProps (type)

```ts
export type AgentConsensusProps = {
  question: string;
  agents: { id: string; name: string }[];
  options: { id: string; name: string; hint?: string }[];
  rounds: ConsensusVote[][];
  locale?: AgentLocale;
  className?: string;
};
```

## ConsensusVote (type)

```ts
export type ConsensusVote = { agentId: string; optionId: string; reason: string };
```

## 选型

- 比较多个助手的逐轮投票，查看改票与异议理由。
- 票数超过全部助手一半才算多数，未投票的助手单独标出。点击助手查看理由。
