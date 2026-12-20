# progress-tracker

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/progress-tracker.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ProgressTracker (value)

```ts
({ items, defaultCompleted, autoPlay, onChange, title, locale, motion, className }: ProgressTrackerProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `items` | 是 | `{ id: string; label: string; }[]` |  |
| `defaultCompleted` | 否 | `string[] \| undefined` |  |
| `autoPlay` | 否 | `boolean \| undefined` | Demonstrate completion in order. Manual edits pause playback. |
| `onChange` | 否 | `((completed: string[]) => void) \| undefined` | Called only for manual changes, never for animated previews. |
| `title` | 否 | `ReactNode` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ProgressTrackerProps (type)

```ts
export type ProgressTrackerProps = {
  items: { id: string; label: string }[];
  defaultCompleted?: string[];
  /** Demonstrate completion in order. Manual edits pause playback. */
  autoPlay?: boolean;
  /** Called only for manual changes, never for animated previews. */
  onChange?: (completed: string[]) => void;
  title?: ReactNode;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```
