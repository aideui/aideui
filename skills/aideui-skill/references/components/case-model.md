# case-model

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/case-model.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## CaseModel (value)

```ts
({ stages, motion, completed, planned, documents, onInspect, onAction, locale, className }: CaseModelProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `stages` | 是 | `CaseStage[]` |  |
| `completed` | 是 | `string[]` |  |
| `planned` | 是 | `string[]` |  |
| `documents` | 否 | `{ id: string; label: string; received: boolean; }[] \| undefined` | Named external prerequisites, such as documents received by the case. |
| `onInspect` | 否 | `((id?: string) => void) \| undefined` | Hold a host-driven run during inspection. Actions move inside the detail card. |
| `onAction` | 否 | `((id: string, action: "plan" \| "complete") => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## CaseModelProps (type)

```ts
export type CaseModelProps = {
  stages: CaseStage[];
  completed: string[];
  planned: string[];
  /** Named external prerequisites, such as documents received by the case. */
  documents?: { id: string; label: string; received: boolean }[];
  /** Hold a host-driven run during inspection. Actions move inside the detail card. */
  onInspect?: (id?: string) => void;
  onAction?: (id: string, action: "plan" | "complete") => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## CaseStage (type)

```ts
export type CaseStage = {
  title: string;
  tasks: CaseTask[];
  milestone: { id: string; title: string };
};
```

## CaseTask (type)

```ts
export type CaseTask = {
  id: string;
  title: string;
  owner: string;
  /** Task or milestone IDs. A missing prerequisite keeps the task blocked. */
  requires?: string[];
  optional?: boolean;
  manual?: boolean;
  icon?: ReactNode;
  /** Time spent on this step, in seconds. */
  seconds?: number;
};
```

## 选型

- 按前置条件推进多阶段案例，安排可选任务，查看人工确认和里程碑。
- 任务和里程碑使用全局唯一的编号。已计划的可选任务也要完成，阶段才能结束。
- 点击任务或里程碑查看已满足和仍在等待的条件。演示在详情打开时暂停，人工复核需要主动确认。
- documents 中的材料通过编号参与前置条件判断。使用 onInspect 在查看详情时暂停外部计时。
