# workflow-run-timeline

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/workflow-run-timeline.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## WorkflowPhase (type)

```ts
export type WorkflowPhase = {
  id: string;
  label: string;
  start: number;
  end: number;
  kind: "lookup" | "agent" | "approval" | "send" | "waiting" | "crm";
  needsReview?: boolean;
  failed?: boolean;
};
```

## WorkflowRunTimeline (value)

```ts
({ start, end, now, tracks, onReview, locale, motion, className }: WorkflowRunTimelineProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `start` | 是 | `number` | UTC timestamps in milliseconds. |
| `end` | 是 | `number` |  |
| `now` | 是 | `number` |  |
| `tracks` | 是 | `WorkflowTrack[]` |  |
| `onReview` | 否 | `((trackId: string, phaseId: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## WorkflowRunTimelineProps (type)

```ts
export type WorkflowRunTimelineProps = {
  /** UTC timestamps in milliseconds. */
  start: number;
  end: number;
  now: number;
  tracks: WorkflowTrack[];
  onReview?: (trackId: string, phaseId: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## WorkflowTrack (type)

```ts
export type WorkflowTrack = {
  id: string;
  title: string;
  phases: WorkflowPhase[];
  upcoming?: boolean;
  /** Optional scheduled end beyond the actual phases. */
  plannedEnd?: number;
};
```

## 选型

- 用同一时间轴比较多次执行，查看阶段持续时间和待审批事项。
- 时间使用毫秒时间戳，刻度采用 UTC。每条轨道按开始时间提供阶段，查看审批仅打开预览。
