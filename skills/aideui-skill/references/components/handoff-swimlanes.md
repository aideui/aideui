# handoff-swimlanes

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/handoff-swimlanes.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## HandoffStep (type)

```ts
export type HandoffStep = {
  id: string;
  lane: string;
  /** Zero-based column. Dependencies must occupy earlier columns. */
  column: number;
  label: string;
  description?: string;
  durationSeconds?: number;
  after?: string[];
  approval?: boolean;
  state: "pending" | "running" | "done" | "rejected";
};
```

## HandoffSwimlanes (value)

```ts
({ title, lanes, steps, onDecision, endLabel, motion, locale, className }: HandoffSwimlanesProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `lanes` | 是 | `{ id: string; name: string; role: string; kind?: "person" \| "agent" \| "tool"; icon?: ReactNode; }[]` |  |
| `steps` | 是 | `HandoffStep[]` |  |
| `onDecision` | 否 | `((id: string, approve: boolean) => void) \| undefined` |  |
| `endLabel` | 否 | `string \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## HandoffSwimlanesProps (type)

```ts
export type HandoffSwimlanesProps = {
  title: string;
  lanes: { id: string; name: string; role: string; kind?: "person" | "agent" | "tool"; icon?: ReactNode }[];
  steps: HandoffStep[];
  onDecision?: (id: string, approve: boolean) => void;
  endLabel?: string;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 按参与者展示并行任务、依赖关系和审批节点。
- 审批节点需处于运行中且前置步骤全部完成。由业务侧校验权限和推进状态。
