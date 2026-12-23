# full-calendar

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/full-calendar.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## CalendarEvent (type)

```ts
export interface CalendarEvent {
  day: number;
  /** Full year. Defaults to the calendar's source year (`year` prop or the initial year). */
  year?: number;
  /** Zero-based month, same as FullCalendar `month`. Defaults to the source month. */
  month?: number;
  label: string;
  color: EventTagColor;
  avatar?: string;
  /** Local hour 0–23. Omit for an all-day event. */
  hour?: number;
  minute?: number;
  /** Duration within the local day. Defaults to 60. */
  durationMinutes?: number;
  attendees?: { name: string; src?: string }[];
  joinUrl?: string;
  onJoin?: () => void;
}
```

## CalendarView (type)

```ts
export type CalendarView = "month" | "week" | "day";
```

## FullCalendar (value)

```ts
({ view, color, year: yearProp, month: monthProp, day: dayProp, events, schedule, weekStartsOn, now, detailPanel, onCloseDetail, onViewChange, enableYearView, onEdit, onMore, className, }: ViewOptions & { color?: AccentColor; year?: number; month?: number; day?: number; events?: CalendarEvent[]; schedule?: boolean; weekStartsOn?: 0 | 1; now?: Date; detailPanel?: ReactNode; onCloseDetail?: () => void; onEdit?: () => void; onMore?: () => void; className?: string; }) => JSX.Element
```

按使用方式选择一组参数。每组只列出该分支声明的字段。

### `分支 1`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `enableYearView` | 选填 | `false \| undefined` |  |
| `view` | 选填 | `CalendarView \| undefined` |  |
| `onViewChange` | 选填 | `((view: CalendarView) => void) \| undefined` |  |
| `color` | 选填 | `AccentColor \| undefined` |  |
| `year` | 选填 | `number \| undefined` | Shown until the user moves the calendar. |
| `month` | 选填 | `number \| undefined` |  |
| `day` | 选填 | `number \| undefined` |  |
| `events` | 选填 | `CalendarEvent[] \| undefined` |  |
| `schedule` | 选填 | `boolean \| undefined` |  |
| `weekStartsOn` | 选填 | `0 \| 1 \| undefined` | First weekday for week, month and year views. Sunday (0) by default. |
| `now` | 选填 | `Date \| undefined` | Override the local clock for demonstrations and replay. |
| `detailPanel` | 选填 | `ReactNode` | Floating detail overlay. Pass ReactNode to show, omit to hide. |
| `onCloseDetail` | 选填 | `(() => void) \| undefined` |  |
| `onEdit` | 选填 | `(() => void) \| undefined` |  |
| `onMore` | 选填 | `(() => void) \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |

### `分支 2`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `enableYearView` | 必填 | `true` |  |
| `view` | 选填 | `ScheduleView \| undefined` |  |
| `onViewChange` | 选填 | `((view: ScheduleView) => void) \| undefined` |  |
| `color` | 选填 | `AccentColor \| undefined` |  |
| `year` | 选填 | `number \| undefined` | Shown until the user moves the calendar. |
| `month` | 选填 | `number \| undefined` |  |
| `day` | 选填 | `number \| undefined` |  |
| `events` | 选填 | `CalendarEvent[] \| undefined` |  |
| `schedule` | 选填 | `boolean \| undefined` |  |
| `weekStartsOn` | 选填 | `0 \| 1 \| undefined` | First weekday for week, month and year views. Sunday (0) by default. |
| `now` | 选填 | `Date \| undefined` | Override the local clock for demonstrations and replay. |
| `detailPanel` | 选填 | `ReactNode` | Floating detail overlay. Pass ReactNode to show, omit to hide. |
| `onCloseDetail` | 选填 | `(() => void) \| undefined` |  |
| `onEdit` | 选填 | `(() => void) \| undefined` |  |
| `onMore` | 选填 | `(() => void) \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |

### `分支 3`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `enableYearView` | 选填 | `undefined` |  |
| `view` | 选填 | `ScheduleView \| undefined` |  |
| `onViewChange` | 选填 | `undefined` |  |
| `color` | 选填 | `AccentColor \| undefined` |  |
| `year` | 选填 | `number \| undefined` | Shown until the user moves the calendar. |
| `month` | 选填 | `number \| undefined` |  |
| `day` | 选填 | `number \| undefined` |  |
| `events` | 选填 | `CalendarEvent[] \| undefined` |  |
| `schedule` | 选填 | `boolean \| undefined` |  |
| `weekStartsOn` | 选填 | `0 \| 1 \| undefined` | First weekday for week, month and year views. Sunday (0) by default. |
| `now` | 选填 | `Date \| undefined` | Override the local clock for demonstrations and replay. |
| `detailPanel` | 选填 | `ReactNode` | Floating detail overlay. Pass ReactNode to show, omit to hide. |
| `onCloseDetail` | 选填 | `(() => void) \| undefined` |  |
| `onEdit` | 选填 | `(() => void) \| undefined` |  |
| `onMore` | 选填 | `(() => void) \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |

## 选型建议

<!-- 待补：什么场景用这个 -->
