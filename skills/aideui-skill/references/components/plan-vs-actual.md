# plan-vs-actual

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/plan-vs-actual.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## PlanVsActual (value)

```ts
({ title, steps, now, cost, locale, motion, className }: PlanVsActualProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 否 | `ReactNode` |  |
| `steps` | 是 | `TimedPlanStep[]` |  |
| `now` | 是 | `number` | Milliseconds since the start of the run. |
| `cost` | 否 | `ReactNode` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## PlanVsActualProps (type)

```ts
export type PlanVsActualProps = {
  title?: ReactNode;
  steps: TimedPlanStep[];
  /** Milliseconds since the start of the run. */
  now: number;
  cost?: ReactNode;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## TimedPlanStep (type)

```ts
export type TimedPlanStep = {
  id: string;
  label: string;
  /** Planned duration in milliseconds. List dependencies before their consumers. */
  duration: number;
  dependsOn?: string[];
  /** Actual offsets in milliseconds since the run started. */
  start?: number;
  end?: number;
  /** Actual cost shown when inspecting the step. */
  cost?: ReactNode;
};
```
