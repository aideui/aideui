# agent-loop

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-loop.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentLoop (value)

```ts
({ title, stages, visits, returns, artifacts, complete, locale, className }: AgentLoopProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `stages` | 是 | `{ id: string; name: string; icon?: ReactNode; }[]` |  |
| `visits` | 是 | `LoopVisit[]` | Ordered visits through the current stage, including repeated visits. |
| `returns` | 是 | `{ from: string; to: string; reason: string; }[]` |  |
| `artifacts` | 是 | `{ id: string; name: string; stageId: string; preview: ReactNode; detail: string; }[]` |  |
| `complete` | 否 | `boolean \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentLoopProps (type)

```ts
export type AgentLoopProps = {
  title: string;
  stages: { id: string; name: string; icon?: ReactNode }[];
  /** Ordered visits through the current stage, including repeated visits. */
  visits: LoopVisit[];
  returns: { from: string; to: string; reason: string }[];
  artifacts: { id: string; name: string; stageId: string; preview: ReactNode; detail: string }[];
  complete?: boolean;
  locale?: AgentLocale;
  className?: string;
};
```

## LoopVisit (type)

```ts
export type LoopVisit = {
  stageId: string;
  task: string;
  tokens: number;
  seconds: number;
};
```

## 选型

- 展示每一步的执行与返工次数，查看各阶段产生的交付物。
- 按执行顺序传入每次访问，回退到前序阶段会增加轮次。交付物预览应使用非交互内容。
