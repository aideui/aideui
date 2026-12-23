# agent-finder

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-finder.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentFinder (value)

```ts
({ title, entries, onAction, description, locale, motion, className }: AgentFinderProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `entries` | 是 | `FinderEntry[]` |  |
| `onAction` | 否 | `((entry: FinderEntry, action: "pause" \| "restart" \| "retry" \| "remove") => void) \| undefined` |  |
| `description` | 否 | `string \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentFinderProps (type)

```ts
export type AgentFinderProps = {
  title: string;
  entries: FinderEntry[];
  onAction?: (entry: FinderEntry, action: "pause" | "restart" | "retry" | "remove") => void;
  description?: string;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## FinderEntry (type)

```ts
export type FinderEntry = {
  id: string;
  name: string;
  tokens: number;
  cost?: number;
  model?: string;
  /** Fraction from 0 to 1 when completion is known. */
  progress?: number;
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
| `cost` | 选填 | `number \| undefined` |  |
| `model` | 选填 | `string \| undefined` |  |
| `progress` | 选填 | `number \| undefined` | Fraction from 0 to 1 when completion is known. |
| `status` | 必填 | `"done" \| "failed" \| "running" \| "paused"` |  |
| `kind` | 必填 | `"agent"` |  |
| `children` | 必填 | `FinderEntry[]` |  |

### `kind="call"`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `id` | 必填 | `string` |  |
| `name` | 必填 | `string` |  |
| `tokens` | 必填 | `number` |  |
| `cost` | 选填 | `number \| undefined` |  |
| `model` | 选填 | `string \| undefined` |  |
| `progress` | 选填 | `number \| undefined` | Fraction from 0 to 1 when completion is known. |
| `status` | 必填 | `"done" \| "failed" \| "running" \| "paused"` |  |
| `kind` | 必填 | `"call"` |  |
| `input` | 必填 | `string` |  |
| `output` | 必填 | `string` |  |

## 选型

- 如果已知任务名称，先在当前目录搜索。需要比较任务进度、模型和用量时，切换到列表视图。
- 单击进入助手目录，或打开工具调用查看请求和返回结果。键盘操作时，用方向键移动焦点，按空格预览。
- 每个条目的 ID 必须全局唯一。`progress` 取 0 到 1，`tokens` 只填条目自身用量。目录会自动汇总下级用量。
