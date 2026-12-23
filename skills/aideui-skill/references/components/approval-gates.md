# approval-gates

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/approval-gates.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ApprovalGates (value)

```ts
({ title, requests, onDecide, onRequestChanges, busy, locale, motion, className }: ApprovalGatesProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `requests` | 是 | `GateRequest[]` | Host-owned requests. Keep decided entries in the list for review. |
| `onDecide` | 是 | `(id: string, decision: "approved" \| "denied", message?: string) => void` | The host records the decision and the exact content reviewed. |
| `onRequestChanges` | 否 | `((id: string, note: string) => void) \| undefined` | Request a revision without approving the proposed change. |
| `busy` | 否 | `boolean \| undefined` | Lock the queue while a decision is being saved. |
| `motion` | 否 | `MotionPreference \| undefined` |  |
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
  /** Request a revision without approving the proposed change. */
  onRequestChanges?: (id: string, note: string) => void;
  /** Lock the queue while a decision is being saved. */
  busy?: boolean;
  motion?: MotionPreference;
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
  holds?: string[];
  reason?: string;
  when?: string;
  file?: string;
  changes?: { kind: "added" | "removed" | "context"; text: string }[];
  note?: string;
  decision?: "approved" | "denied" | "changes";
};
```

## 选型

- 同一任务有多项请求需要逐条审批时，使用 ApprovalGates。左右方向键切换请求，已处理的记录可以展开查看。
- 通过 holds 列出依赖该审批的步骤。文本请求可以编辑后允许，文件变更可通过 onRequestChanges 单独提交修改要求。
- 保存期间设置 busy 防止重复操作。实际审批结果和历史记录由调用方维护。
