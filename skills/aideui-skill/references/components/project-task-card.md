# project-task-card

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/project-task-card.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ProjectTask (type)

```ts
export type ProjectTask = { id: string; title: string; member: string; done: boolean };
```

## ProjectTaskCard (value)

```ts
({ title, due, tasks, status, onStatusChange, onToggle, onOpen, locale, className }: ProjectTaskCardProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `due` | 是 | `string` |  |
| `tasks` | 是 | `ProjectTask[]` |  |
| `status` | 是 | `"done" \| "running" \| "planned"` |  |
| `onStatusChange` | 是 | `(status: ProjectTaskCardProps["status"]) => void` |  |
| `onToggle` | 是 | `(id: string) => void` |  |
| `onOpen` | 否 | `(() => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ProjectTaskCardProps (type)

```ts
export type ProjectTaskCardProps = {
  title: string;
  due: string;
  tasks: ProjectTask[];
  status: "planned" | "running" | "done";
  onStatusChange: (status: ProjectTaskCardProps["status"]) => void;
  onToggle: (id: string) => void;
  onOpen?: () => void;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 悬停或点击展开任务，通过分段进度环、成员筛选和状态选择器核对项目进展。
- 用于单项目任务交互。概览卡片继续用 ProjectCard。
