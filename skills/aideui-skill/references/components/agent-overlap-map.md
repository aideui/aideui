# agent-overlap-map

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-overlap-map.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentConflict (type)

```ts
export type AgentConflict = {
  id: string;
  label: string;
  agents: string[];
  severity: "decision" | "warning" | "info";
  detail: string;
};
```

## AgentOverlapMap (value)

```ts
({ title, agents, conflicts, locale, motion: preference, className }: AgentOverlapMapProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `agents` | 是 | `OverlapAgent[]` |  |
| `conflicts` | 是 | `AgentConflict[]` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentOverlapMapProps (type)

```ts
export type AgentOverlapMapProps = {
  title: ReactNode;
  agents: OverlapAgent[];
  conflicts: AgentConflict[];
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```

## OverlapAgent (type)

```ts
export type OverlapAgent = { id: string; name: string; model: string; logo?: ReactNode; side: "left" | "right" };
```

## 选型

- 用 `AgentOverlapMap` 排查多人协作冲突。`agents` 按 side 分列，`conflicts` 通过成员 id 建立关联。
- 决策、提醒、提示按紧急程度排列。聚焦或悬停查看关联，点击查看详情，Esc 关闭。无冲突的成员单独列出。
