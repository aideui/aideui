# agent-flame-graph

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-flame-graph.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentFlameGraph (value)

```ts
({ title, root, onRetry, locale, motion, className }: AgentFlameGraphProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `root` | 是 | `FlameSpan` |  |
| `onRetry` | 否 | `((span: FlameSpan) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentFlameGraphProps (type)

```ts
export type AgentFlameGraphProps = {
  title: ReactNode;
  root: FlameSpan;
  onRetry?: (span: FlameSpan) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## FlameSpan (type)

```ts
export type FlameSpan = {
  id: string;
  label: string;
  ms: number;
  /** Milliseconds from the start of the parent span. Only used by the time axis. */
  startMs?: number;
  tokens: number;
  cost: number;
  failed?: boolean;
  kind?: "agent" | "model" | "tool";
  running?: boolean;
  children?: FlameSpan[];
};
```

## 选型

- 要定位慢调用或高成本步骤，先切换耗时、用量或费用，再选择色块放大分支。沿上方路径返回父级。
- 每个调用节点使用唯一的 `id`。`ms`、`tokens` 和 `cost` 均包含子调用。搜索占比按当前视图计算，父子同时命中时只统计一次。
- 放大失败的调用后，可通过 `onRetry` 请求重试。由调用方把新的运行状态写回调用树。
