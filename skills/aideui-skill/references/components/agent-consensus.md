# agent-consensus

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-consensus.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentConsensus (value)

```ts
({ question, agents, options, rounds, autoPlay, loop, locale, className }: AgentConsensusProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `question` | 是 | `string` |  |
| `agents` | 是 | `{ id: string; name: string; }[]` |  |
| `options` | 是 | `{ id: string; name: string; hint?: string; hintIcon?: ReactNode; }[]` |  |
| `rounds` | 是 | `ConsensusVote[][]` |  |
| `autoPlay` | 否 | `boolean \| undefined` | Reveal ballots in order. Manual round navigation stops playback. |
| `loop` | 否 | `boolean \| undefined` | Restart automatic playback after holding the final result. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentConsensusProps (type)

```ts
export type AgentConsensusProps = {
  question: string;
  agents: { id: string; name: string }[];
  options: { id: string; name: string; hint?: string; hintIcon?: ReactNode }[];
  rounds: ConsensusVote[][];
  /** Reveal ballots in order. Manual round navigation stops playback. */
  autoPlay?: boolean;
  /** Restart automatic playback after holding the final result. */
  loop?: boolean;
  locale?: AgentLocale;
  className?: string;
};
```

## ConsensusVote (type)

```ts
export type ConsensusVote = { agentId: string; optionId: string; reason: string };
```

## 选型

- 多位助手在同一组选项中投票时，用连线追踪每一票的去向。选择助手可查看当轮理由。
- 票数超过全部助手的一半才算多数，未投票的助手也计入总人数。
- 按轮次传入 `rounds`，用 `agentId` 和 `optionId` 关联助手与选项。设置 `autoPlay` 和 `loop` 可循环演示。手动切轮会停止自动播放。
