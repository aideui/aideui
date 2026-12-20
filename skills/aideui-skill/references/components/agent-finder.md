# agent-finder

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-finder.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentFinder (value)

```ts
({ title, entries, onAction, description, locale, className }: AgentFinderProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `entries` | 是 | `FinderEntry[]` |  |
| `onAction` | 否 | `((entry: FinderEntry, action: "pause" \| "restart" \| "retry" \| "remove") => void) \| undefined` |  |
| `description` | 否 | `string \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentFinderProps (type)

```ts
export type AgentFinderProps = {
  title: string;
  entries: FinderEntry[];
  onAction?: (entry: FinderEntry, action: "pause" | "restart" | "retry" | "remove") => void;
  description?: string;
  locale?: AgentLocale;
  className?: string;
};
```

## FinderEntry (type)

```ts
export type FinderEntry = {
  id: string;
  name: string;
  tokens: number;
  status: "done" | "running" | "failed" | "paused";
} & ({ kind: "agent"; children: FinderEntry[] } | { kind: "call"; input: string; output: string });
```

按使用方式选择一组参数。每组只列出该分支声明的字段。

### `kind="agent"`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `id` | 必填 | `string` |  |
| `name` | 必填 | `string` |  |
| `tokens` | 必填 | `number` |  |
| `status` | 必填 | `"done" \| "failed" \| "running" \| "paused"` |  |
| `kind` | 必填 | `"agent"` |  |
| `children` | 必填 | `FinderEntry[]` |  |

### `kind="call"`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `id` | 必填 | `string` |  |
| `name` | 必填 | `string` |  |
| `tokens` | 必填 | `number` |  |
| `status` | 必填 | `"done" \| "failed" \| "running" \| "paused"` |  |
| `kind` | 必填 | `"call"` |  |
| `input` | 必填 | `string` |  |
| `output` | 必填 | `string` |  |

## 选型

- 像浏览文件夹一样查找子助手和工具调用，快速查看请求与返回内容。
- 名称筛选限当前目录，统计包含后代。条目 ID 全局唯一，令牌用量传自身消耗，避免重复计算。
