# agent-roadmap

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-roadmap.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentRoadmap (value)

```ts
({ tasks, today, title, locale, className }: AgentRoadmapProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `tasks` | 是 | `RoadmapTask[]` |  |
| `today` | 是 | `string` | Reference date in YYYY-MM-DD format. |
| `title` | 否 | `ReactNode` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentRoadmapProps (type)

```ts
export type AgentRoadmapProps = {
  tasks: RoadmapTask[];
  /** Reference date in YYYY-MM-DD format. */
  today: string;
  title?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};
```

## RoadmapTask (type)

```ts
export type RoadmapTask = {
  id: string;
  label: string;
  /** Inclusive calendar dates, YYYY-MM-DD. */
  start: string;
  due: string;
  /** Expected completion, including any delay beyond the planned end. */
  forecast?: string;
  /** Percentage completed, 0–100. */
  progress: number;
  waitingFor?: string;
  /** IDs of earlier rows. */
  dependsOn?: string[];
  milestones?: string[];
};
```
