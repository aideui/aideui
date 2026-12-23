# agent-recap

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-recap.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentRecap (value)

```ts
({ start, end, events, onAction, motion, locale, className }: AgentRecapProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `start` | 是 | `string` |  |
| `end` | 是 | `string` |  |
| `events` | 是 | `RecapEvent[]` |  |
| `onAction` | 否 | `((id: string, action: "approve" \| "retry" \| "undo") => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentRecapProps (type)

```ts
export type AgentRecapProps = {
  start: string;
  end: string;
  events: RecapEvent[];
  onAction?: (id: string, action: "approve" | "retry" | "undo") => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## RecapEvent (type)

```ts
export type RecapEvent = {
  id: string;
  title: string;
  detail: string;
  icon?: ReactNode;
  time: string;
  dateTime?: string;
  /** Optional condensed result for the closed card. */
  summary?: string;
  count?: number;
  /** Keep an acted-on event in its original lane until the next recap. */
  lane?: "needs-you" | "failed" | "done";
  result?: string;
  /** Relative position in the displayed period, from 0 to 1. */
  position: number;
  status: "needs-you" | "failed" | "done";
  actionLabel?: string;
  canUndo?: boolean;
};
```

## 选型

- 在时间曲线上定位事件，按待处理、失败和已完成分组审阅、重试或撤销。
- position 表示事件在时间范围内的相对位置。仅可逆的完成项传入 canUndo。
