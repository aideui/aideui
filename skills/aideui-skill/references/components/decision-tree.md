# decision-tree

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/decision-tree.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## DecisionBranch (type)

```ts
export type DecisionBranch = {
  id: string;
  label: string;
  consequence: string;
  icon?: ReactNode;
  services?: ReactNode;
  risk?: ApprovalRisk;
  recommended?: boolean;
  /** ID of the next question. Omit to finish this path. */
  next?: string;
};
```

## DecisionNode (type)

```ts
export type DecisionNode = {
  id: string;
  question: string;
  detail?: string;
  agent?: string;
  model?: string;
  risk?: ApprovalRisk;
  branches: DecisionBranch[];
};
```

## DecisionTree (value)

```ts
({ title, queue, nodes, onConfirm, busy, motion, locale, className }: DecisionTreeProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 否 | `ReactNode` |  |
| `queue` | 否 | `{ index: number; count: number; onChange: (index: number) => void; } \| undefined` | Optional host-managed queue. Indices are zero-based. |
| `nodes` | 是 | `DecisionNode[]` | The first node is the root. Node IDs must be unique. |
| `onConfirm` | 是 | `(path: string[], custom?: string) => void` | Receives the selected branch IDs in order, or an empty path with a custom plan. |
| `busy` | 否 | `boolean \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## DecisionTreeProps (type)

```ts
export type DecisionTreeProps = {
  title?: ReactNode;
  /** Optional host-managed queue. Indices are zero-based. */
  queue?: { index: number; count: number; onChange: (index: number) => void };
  /** The first node is the root. Node IDs must be unique. */
  nodes: DecisionNode[];
  /** Receives the selected branch IDs in order, or an empty path with a custom plan. */
  onConfirm: (path: string[], custom?: string) => void;
  busy?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```
