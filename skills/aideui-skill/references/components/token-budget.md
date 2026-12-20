# token-budget

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/token-budget.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## BudgetRun (type)

```ts
export type BudgetRun = { id: string; model: string; tokens: number };
```

## TokenBudget (value)

```ts
({ title, runs, limit, action, locale, className }: TokenBudgetProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `runs` | 是 | `BudgetRun[]` |  |
| `limit` | 是 | `number` |  |
| `action` | 否 | `ReactNode` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## TokenBudgetProps (type)

```ts
export type TokenBudgetProps = {
  title: ReactNode;
  runs: BudgetRun[];
  limit: number;
  action?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 用 `TokenBudget` 比较每次模型调用的用量与限额，用方向键逐次查看超出量。
- 每次运行使用稳定 id 和非负 Token 数。限额和用量单位相同，超限部分单独着色，Home 和 End 跳到首尾。
