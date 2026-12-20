# profile-menu

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/profile-menu.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ProfileMenu (value)

```ts
({ trigger, motion, name, email, avatar, items, setup, locale, className }: ProfileMenuProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `name` | 是 | `string` |  |
| `email` | 是 | `string` |  |
| `trigger` | 否 | `ReactElement<unknown, string \| JSXElementConstructor<any>> \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `avatar` | 否 | `ReactNode` |  |
| `items` | 是 | `readonly { label: string; icon?: ReactNode; badge?: string; onSelect: () => void; }[]` |  |
| `setup` | 否 | `{ completed: number; total: number; next?: { label: string; onSelect: () => void; }; } \| undefined` |  |
| `locale` | 否 | `"zh" \| "en" \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ProfileMenuProps (type)

```ts
export interface ProfileMenuProps {
  name: string;
  email: string;
  trigger?: ReactElement;
  motion?: MotionPreference;
  avatar?: ReactNode;
  items: readonly {
    label: string;
    icon?: ReactNode;
    badge?: string;
    onSelect: () => void;
  }[];
  setup?: {
    completed: number;
    total: number;
    next?: { label: string; onSelect: () => void };
  };
  locale?: "zh" | "en";
  className?: string;
}
```
