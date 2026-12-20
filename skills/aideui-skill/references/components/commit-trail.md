# commit-trail

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/commit-trail.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## CommitEntry (type)

```ts
export type CommitEntry = {
  id: string;
  message: string;
  author: string;
  time: string;
  kind?: "fix" | "release" | "feature" | "merge";
  details?: ReactNode;
  children?: CommitEntry[];
};
```

## CommitTrail (value)

```ts
({ branch, commits, committing, defaultExpanded, locale, motion, className }: CommitTrailProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `branch` | 是 | `string` |  |
| `commits` | 是 | `CommitEntry[]` |  |
| `committing` | 否 | `boolean \| undefined` |  |
| `defaultExpanded` | 否 | `string[] \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## CommitTrailProps (type)

```ts
export type CommitTrailProps = {
  branch: string;
  commits: CommitEntry[];
  committing?: boolean;
  defaultExpanded?: string[];
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## 选型

- 用 `CommitTrail` 查看分支的提交历史。按从新到旧排列，用 `children` 表示合并带来的提交。
- 整棵历史使用唯一提交 ID。`defaultExpanded` 决定首次展开的提交，`committing` 表示有新提交正在写入。
- 展开后显示作者和补充说明。需要逐行审查代码改动时，用 `InlineDiff`。
