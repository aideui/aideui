# approval-gates

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/approval-gates.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ApprovalGates (value)

```ts
({ title, requests, onDecide, busy, locale, className }: ApprovalGatesProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `requests` | 是 | `GateRequest[]` | Host-owned requests. Keep decided entries in the list for review. |
| `onDecide` | 是 | `(id: string, decision: "approved" \| "denied", message?: string) => void` | The host records the decision and the exact content reviewed. |
| `busy` | 否 | `boolean \| undefined` | Lock the queue while a decision is being saved. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ApprovalGatesProps (type)

```ts
export type ApprovalGatesProps = {
  title: ReactNode;
  /** Host-owned requests. Keep decided entries in the list for review. */
  requests: GateRequest[];
  /** The host records the decision and the exact content reviewed. */
  onDecide: (id: string, decision: "approved" | "denied", message?: string) => void;
  /** Lock the queue while a decision is being saved. */
  busy?: boolean;
  locale?: AgentLocale;
  className?: string;
};
```

## GateRequest (type)

```ts
export type GateRequest = {
  /** Stable and unique within a run. */
  id: string;
  title: string;
  requester?: string;
  risk?: ApprovalRisk;
  context?: string;
  fields?: ApprovalField[];
  /** Editable content. Omit for a read-only change set. */
  message?: string;
  blockedStep?: string;
  decision?: "approved" | "denied";
};
```
