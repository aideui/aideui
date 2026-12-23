# diff-timeline

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/diff-timeline.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## DiffTimeline (value)

```ts
({ edits, title, autoPlay, maxRows, durationSeconds, motion, locale, className }: DiffTimelineProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `edits` | 是 | `TimelineEdit[]` |  |
| `title` | 否 | `ReactNode` |  |
| `autoPlay` | 否 | `boolean \| undefined` |  |
| `maxRows` | 否 | `number \| undefined` |  |
| `durationSeconds` | 否 | `number \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## DiffTimelineProps (type)

```ts
export type DiffTimelineProps = {
  edits: TimelineEdit[];
  title?: ReactNode;
  autoPlay?: boolean;
  maxRows?: number;
  durationSeconds?: number;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```

## TimelineEdit (type)

```ts
export type TimelineEdit = {
  file: string;
  /** Elapsed seconds since the run started, in chronological order. */
  at: number;
  /** Each entry represents one line, without a diff prefix. */
  added: string[];
  removed: string[];
  /** Full counts when added/removed contain only the excerpt shown on hover. */
  lineCounts?: { added: number; removed: number };
  binary?: boolean;
};
```
