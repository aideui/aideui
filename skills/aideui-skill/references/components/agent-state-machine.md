# agent-state-machine

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-state-machine.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentStateMachine (value)

```ts
({ title, model, toolIcons, states, transitions, current, lastTransition, outcome, onDecision, onInspectChange, motion, locale, className }: AgentStateMachineProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `states` | 是 | `AgentStateNode[]` |  |
| `transitions` | 是 | `AgentTransition[]` |  |
| `current` | 是 | `string` |  |
| `model` | 否 | `string \| undefined` |  |
| `toolIcons` | 否 | `Record<string, ReactNode> \| undefined` |  |
| `outcome` | 否 | `"done" \| "halted" \| undefined` |  |
| `lastTransition` | 否 | `string \| undefined` |  |
| `motion` | 否 | `"auto" \| "none" \| undefined` |  |
| `onInspectChange` | 否 | `((open: boolean) => void) \| undefined` |  |
| `onDecision` | 否 | `((state: AgentStateNode, approved: boolean) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentStateMachineProps (type)

```ts
export type AgentStateMachineProps = {
  title: ReactNode;
  states: AgentStateNode[];
  transitions: AgentTransition[];
  current: string;
  model?: string;
  toolIcons?: Record<string, ReactNode>;
  outcome?: "done" | "halted";
  lastTransition?: string;
  motion?: "auto" | "none";
  onInspectChange?: (open: boolean) => void;
  onDecision?: (state: AgentStateNode, approved: boolean) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## AgentStateNode (type)

```ts
export type AgentStateNode = {
  id: string;
  label: string;
  column: number;
  row: number;
  visits: number;
  duration: number;
  tool?: string;
  tools?: string[];
  waiting?: boolean;
  failed?: boolean;
  detail?: string;
};
```

## AgentTransition (type)

```ts
export type AgentTransition = { id: string; from: string; to: string; count: number; detail?: string };
```

## 选型

- 用 `AgentStateMachine` 展示状态和转移计数。列与行从零开始，优先将相邻状态排在同行或同列。
- 点击计数查看转移说明。只有 current 指向的 waiting 节点可通过 onDecision 提交审批结果，宿主负责更新状态。
