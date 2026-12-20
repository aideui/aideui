# notification-stack

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/notification-stack.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## NotificationStack (value)

```ts
({ items, onDismiss, empty, locale, motion, className }: NotificationStackProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `items` | 是 | `readonly StackNotice[]` | The first item is the current notification. |
| `onDismiss` | 是 | `(id: string) => void` |  |
| `empty` | 否 | `ReactNode` |  |
| `locale` | 否 | `"zh" \| "en" \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## NotificationStackProps (type)

```ts
export interface NotificationStackProps {
  /** The first item is the current notification. */
  items: readonly StackNotice[];
  onDismiss: (id: string) => void;
  empty?: ReactNode;
  locale?: "zh" | "en";
  motion?: MotionPreference;
  className?: string;
}
```

## StackNotice (type)

```ts
export type StackNotice = {
  id: string;
  title: string;
  description: ReactNode;
  badge?: ReactNode;
  action?: ReactNode;
};
```
