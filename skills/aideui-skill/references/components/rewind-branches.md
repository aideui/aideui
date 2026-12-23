# rewind-branches

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/rewind-branches.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## RewindAttempt (type)

```ts
export type RewindAttempt = {
  id: string;
  name: string;
  start: number;
  from?: { attempt: string; checkpoint: string };
  checkpoints: { id: string; label: string; at: number; tokens: number }[];
};
```

## RewindBranches (value)

```ts
({ title, attempts, now, duration, capacity, controls, locale, className }: RewindBranchesProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `attempts` | 是 | `RewindAttempt[]` |  |
| `now` | 是 | `number` |  |
| `duration` | 是 | `number` |  |
| `capacity` | 是 | `number` |  |
| `controls` | 否 | `ReactNode` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## RewindBranchesProps (type)

```ts
export type RewindBranchesProps = {
  title: ReactNode;
  attempts: RewindAttempt[];
  now: number;
  duration: number;
  capacity: number;
  controls?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 用 `RewindBranches` 展示检查点回退。尝试按开始时间排序，检查点时间均从运行起点算起，单位为毫秒，tokens 为每个检查点的增量。
- from 指向父尝试和检查点。回退后仅保留祖先分支至对应检查点的上下文，聚焦尝试名查看祖先。
- 点击检查点查看增量及保留状态，按 Esc 清除选择。可通过 controls 传入回放控制。
