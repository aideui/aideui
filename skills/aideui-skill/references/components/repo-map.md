# repo-map

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/repo-map.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## RepoAgent (type)

```ts
export type RepoAgent = { id: string; name: string; path?: string };
```

## RepoFile (type)

```ts
export type RepoFile = { path: string; lines: number; additions?: number; deletions?: number; editors?: string[] };
```

## RepoMap (value)

```ts
({ title, branch, files, agents, locale, className }: RepoMapProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `branch` | 否 | `string \| undefined` |  |
| `files` | 是 | `RepoFile[]` |  |
| `agents` | 是 | `RepoAgent[]` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## RepoMapProps (type)

```ts
export type RepoMapProps = { title: ReactNode; branch?: string; files: RepoFile[]; agents: RepoAgent[]; locale?: AgentLocale; className?: string };
```

## 选型

- 用 `RepoMap` 展示文件行数和改动。文件 path 唯一，editors 保留修改者，智能体 path 表示当前所在文件。
- 点击智能体淡化无关文件，使用方向键切换文件，Home 和 End 到首尾，Esc 关闭详情。
- 可用 branch 展示分支。地图按目录分组，色块表示历史修改，移动标记表示当前所在文件。
