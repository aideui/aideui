# agent-flame-graph

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-flame-graph.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentFlameGraph (value)

```ts
({ title, root, onRetry, locale, className }: AgentFlameGraphProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `root` | 是 | `FlameSpan` |  |
| `onRetry` | 否 | `((span: FlameSpan) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentFlameGraphProps (type)

```ts
export type AgentFlameGraphProps = {
  title: ReactNode;
  root: FlameSpan;
  onRetry?: (span: FlameSpan) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## FlameSpan (type)

```ts
export type FlameSpan = {
  id: string;
  label: string;
  ms: number;
  tokens: number;
  cost: number;
  failed?: boolean;
  children?: FlameSpan[];
};
```

## 选型

- 用 `AgentFlameGraph` 查看调用树。`root` 的每个节点使用唯一 id，ms、tokens、cost 均包含子调用。
- 点击色块放大，点击路径返回上层。搜索的占比按当前视图宽度计算，命中父子节点只算一次。失败节点由 `onRetry` 请求重试。
