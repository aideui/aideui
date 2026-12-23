# blocked-on-you

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/blocked-on-you.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## BlockedOnYou (value)

```ts
({ title, lanes, blocks, now, windowMs, startMinute, onApprove, busy, locale, motion, className }: BlockedOnYouProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 否 | `ReactNode` |  |
| `lanes` | 是 | `{ id: string; name: string; model?: string; icon?: ReactNode; }[]` |  |
| `blocks` | 是 | `LaneBlock[]` | Non-overlapping intervals per lane. A waiting interval without an end needs a decision. |
| `now` | 是 | `number` | Elapsed milliseconds, updated by the host. |
| `windowMs` | 否 | `number \| undefined` | Visible range in milliseconds, including future space. |
| `startMinute` | 否 | `number \| undefined` | Minute of day at the left edge, e.g. 540 for 09:00. |
| `onApprove` | 否 | `((id: string) => void) \| undefined` | Record the end time on the matching waiting block after approval succeeds. |
| `busy` | 否 | `boolean \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## BlockedOnYouProps (type)

```ts
export type BlockedOnYouProps = {
  title?: ReactNode;
  lanes: AgentLanesProps["lanes"];
  /** Non-overlapping intervals per lane. A waiting interval without an end needs a decision. */
  blocks: LaneBlock[];
  /** Elapsed milliseconds, updated by the host. */
  now: number;
  /** Visible range in milliseconds, including future space. */
  windowMs?: number;
  /** Minute of day at the left edge, e.g. 540 for 09:00. */
  startMinute?: number;
  /** Record the end time on the matching waiting block after approval succeeds. */
  onApprove?: (id: string) => void;
  busy?: boolean;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```
