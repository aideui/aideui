# tool-activity

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/tool-activity.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ActivityDay (type)

```ts
export type ActivityDay = { date: string; counts: Record<string, number> };
```

## ToolActivity (value)

```ts
({ title, days, tools, action, locale, className }: ToolActivityProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `days` | 是 | `ActivityDay[]` |  |
| `tools` | 是 | `string[]` |  |
| `action` | 否 | `ReactNode` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ToolActivityProps (type)

```ts
export type ToolActivityProps = {
  title: ReactNode;
  days: ActivityDay[];
  tools: string[];
  action?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 用 `ToolActivity` 用点阵展示每日调用次数，方向键切换日期与工具。
- 最后一天作为今日，counts 以工具名称为键。颜色按工具区分，深浅按该工具的峰值归一。
