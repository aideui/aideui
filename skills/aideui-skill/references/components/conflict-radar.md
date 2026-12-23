# conflict-radar

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/conflict-radar.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ConflictFile (type)

```ts
export type ConflictFile = {
  path: string;
  /** One proposed change per agent. */
  changes: { agent: string; summary: string; lines?: [number, number]; writing?: boolean }[];
};
```

## ConflictRadar (value)

```ts
({ title, agents, descriptions, merged, onReset, files, pending, choices, onChoose, onMerge, disabled, locale, motion, className }: ConflictRadarProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `agents` | 是 | `string[]` |  |
| `descriptions` | 否 | `Record<string, string> \| undefined` |  |
| `merged` | 否 | `boolean \| undefined` |  |
| `onReset` | 否 | `(() => void) \| undefined` |  |
| `files` | 是 | `ConflictFile[]` |  |
| `pending` | 否 | `string[] \| undefined` | Agents still working. Merge stays unavailable until they finish. |
| `choices` | 是 | `Record<string, string>` |  |
| `onChoose` | 是 | `(path: string, agent: string) => void` |  |
| `onMerge` | 是 | `(resolved: Record<string, string>) => void` |  |
| `disabled` | 否 | `boolean \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ConflictRadarProps (type)

```ts
export type ConflictRadarProps = {
  title: ReactNode;
  agents: string[];
  descriptions?: Record<string, string>;
  merged?: boolean;
  onReset?: () => void;
  files: ConflictFile[];
  /** Agents still working. Merge stays unavailable until they finish. */
  pending?: string[];
  choices: Record<string, string>;
  onChoose: (path: string, agent: string) => void;
  onMerge: (resolved: Record<string, string>) => void;
  disabled?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 用 `ConflictRadar` 检查并行分支改动。每个文件只列一次，每个智能体提供一个方案。
- `choices` 用文件路径映射到选中的智能体。工作尚未结束时传入 `pending`，提交期间传入 `disabled`。
- `onMerge` 只回传当前冲突文件的选择。实际写入由宿主处理，收到新版本时应重新核对选择。
- `lines` 为包含首尾的行号区间。同文件内各改动范围互不相交时无需选择。省略范围时按整文件比较。任一改动仍标记为 `writing` 时不能合并。
