# hover-card

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/hover-card.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## HoverCard (value)

```ts
({ trigger, children, delay, closeDelay, side, align, onOpenChange, className, motion }: HoverCardProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `trigger` | 是 | `ReactElement<unknown, string \| JSXElementConstructor<any>>` | A focusable link that forwards its ref and DOM props. |
| `children` | 是 | `ReactNode` |  |
| `delay` | 否 | `number \| undefined` |  |
| `closeDelay` | 否 | `number \| undefined` |  |
| `side` | 否 | `"bottom" \| "top" \| "left" \| "right" \| undefined` |  |
| `align` | 否 | `"start" \| "center" \| "end" \| undefined` |  |
| `onOpenChange` | 否 | `((open: boolean) => void) \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |

## HoverCardProps (type)

```ts
export interface HoverCardProps {
  /** A focusable link that forwards its ref and DOM props. */
  trigger: ReactElement;
  children: ReactNode;
  delay?: number;
  closeDelay?: number;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  onOpenChange?: (open: boolean) => void;
  className?: string;
  motion?: MotionPreference;
}
```
