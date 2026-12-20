# avatar

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/avatar.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## Avatar (value)

```ts
({ src, initials, size, color, alt, online, status, shape, mark, }: { src?: string; initials?: string; size?: AvatarSize; color?: AvatarInitialColor; alt?: string; online?: boolean; status?: "online" | "away" | "busy" | "offline"; shape?: "circle" | "square"; mark?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `src` | 否 | `string \| undefined` |  |
| `initials` | 否 | `string \| undefined` |  |
| `size` | 否 | `"lg" \| "md" \| "sm" \| "xs" \| "2xl" \| "xl" \| undefined` |  |
| `color` | 否 | `"purple" \| "blue" \| "orange" \| "green" \| "yellow" \| "cyan" \| "red" \| undefined` |  |
| `alt` | 否 | `string \| undefined` |  |
| `online` | 否 | `boolean \| undefined` |  |
| `status` | 否 | `"online" \| "away" \| "busy" \| "offline" \| undefined` |  |
| `shape` | 否 | `"circle" \| "square" \| undefined` |  |
| `mark` | 否 | `string \| undefined` | Nine binary digits for an agent's 3 by 3 fallback mark. |

## AvatarGroup (value)

```ts
({ children, max, overflowCount, }: { children: ReactNode; max?: number; overflowCount?: number; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `children` | 是 | `ReactNode` |  |
| `max` | 否 | `number \| undefined` | Maximum visible avatars, excluding the overflow badge. |
| `overflowCount` | 否 | `number \| undefined` | Additional members not supplied as children. |

## AvatarInitialColor (type)

```ts
export type AvatarInitialColor = keyof typeof avatarInitialColors;
```

## AvatarSize (type)

```ts
export type AvatarSize = keyof typeof avatarSizes;
```

## 选型

- 用户列表 / 评论 / 顶部 profile → `Avatar` `md` 或 `sm`
- 项目协作者多人堆叠 → `AvatarGroup`
- Hero 大头像展示 → `xl` / `2xl`
