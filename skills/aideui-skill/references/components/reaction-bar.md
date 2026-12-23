# reaction-bar

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/reaction-bar.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ReactionBar (value)

```ts
({ counts, active, onToggle, locale, className }: ReactionBarProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `counts` | 是 | `Partial<Record<ReactionKind, number>>` |  |
| `active` | 是 | `ReactionKind[]` |  |
| `onToggle` | 是 | `(kind: ReactionKind, next: boolean) => void` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ReactionBarProps (type)

```ts
export type ReactionBarProps = {
  counts: Partial<Record<ReactionKind, number>>;
  active: ReactionKind[];
  onToggle: (kind: ReactionKind, next: boolean) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## ReactionKind (type)

```ts
export type ReactionKind = "like" | "comment" | "repost" | "share";
```

## 选型

- 在同一行展示点赞、评论、转发和分享，计数逐位滚动。
- 由调用方控制 active 与 counts。省略某个计数时只显示图标。对外分享应先由业务页面确认对象和范围。
- 选中状态使用黑白反差，计数使用非负整数。减少动态效果时直接更新数字。
