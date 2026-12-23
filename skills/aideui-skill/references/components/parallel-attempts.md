# parallel-attempts

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/parallel-attempts.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ParallelAttempt (type)

```ts
export type ParallelAttempt = {
  id: string;
  model: string;
  icon?: ReactNode;
  elapsedSeconds?: number;
  strategy: string;
  status: string;
  progress: number;
  cost: number;
  score?: number;
  failed?: boolean;
};
```

## ParallelAttempts (value)

```ts
({ task, attempts, selected, onSelect, currency, locale, motion, className }: ParallelAttemptsProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `task` | 是 | `ReactNode` |  |
| `attempts` | 是 | `ParallelAttempt[]` |  |
| `selected` | 否 | `string \| undefined` |  |
| `onSelect` | 否 | `((id: string) => void) \| undefined` |  |
| `currency` | 否 | `string \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ParallelAttemptsProps (type)

```ts
export type ParallelAttemptsProps = {
  task: ReactNode;
  attempts: ParallelAttempt[];
  selected?: string;
  onSelect?: (id: string) => void;
  currency?: string;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## 选型

- 用 `ParallelAttempts` 比较同一任务的多个候选方案。进度按 0 到 100 传入，费用填写当前累计数。
- 成功方案达到 100 且收到评分后参与排名。失败项计入费用，不能被采用。
- 全部尝试结束后由用户选择，宿主通过 `onSelect` 接收 ID 并更新 `selected`。
- elapsedSeconds 记录各方案耗时。桌面端悬停或将焦点移入已评分的成功方案可选择采用，触屏直接显示操作。
