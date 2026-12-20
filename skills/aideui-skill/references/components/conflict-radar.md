# conflict-radar

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/conflict-radar.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ConflictFile (type)

```ts
export type ConflictFile = {
  path: string;
  /** One proposed change per agent. */
  changes: { agent: string; summary: string }[];
};
```

## ConflictRadar (value)

```ts
({ title, agents, files, pending, choices, onChoose, onMerge, disabled, locale, className }: ConflictRadarProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `agents` | 是 | `string[]` |  |
| `files` | 是 | `ConflictFile[]` |  |
| `pending` | 否 | `string[] \| undefined` | Agents still working. Merge stays unavailable until they finish. |
| `choices` | 是 | `Record<string, string>` |  |
| `onChoose` | 是 | `(path: string, agent: string) => void` |  |
| `onMerge` | 是 | `(resolved: Record<string, string>) => void` |  |
| `disabled` | 否 | `boolean \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ConflictRadarProps (type)

```ts
export type ConflictRadarProps = {
  title: ReactNode;
  agents: string[];
  files: ConflictFile[];
  /** Agents still working. Merge stays unavailable until they finish. */
  pending?: string[];
  choices: Record<string, string>;
  onChoose: (path: string, agent: string) => void;
  onMerge: (resolved: Record<string, string>) => void;
  disabled?: boolean;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 用 `ConflictRadar` 检查并行分支改动。每个文件只列一次，每个智能体提供一个方案。
- `choices` 用文件路径映射到选中的智能体。工作尚未结束时传入 `pending`，提交期间传入 `disabled`。
- `onMerge` 只回传当前冲突文件的选择。实际写入由宿主处理，收到新版本时应重新核对选择。
