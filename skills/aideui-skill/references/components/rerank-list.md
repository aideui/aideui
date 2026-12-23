# rerank-list

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/rerank-list.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## RerankChunk (type)

```ts
export type RerankChunk = {
  id: string;
  title: string;
  excerpt: string;
  source?: "document" | "thread";
  similarity: number;
  relevance: number;
};
```

## RerankList (value)

```ts
({ query, chunks, keep, evaluated, paused, onPauseChange, locale, motion, className }: RerankListProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `query` | 是 | `ReactNode` |  |
| `chunks` | 是 | `RerankChunk[]` |  |
| `keep` | 是 | `number` | Top results included in the prompt. |
| `evaluated` | 否 | `number \| undefined` | Number of chunks evaluated in retrieval order. Defaults to all. |
| `paused` | 否 | `boolean \| undefined` |  |
| `onPauseChange` | 否 | `((paused: boolean) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## RerankListProps (type)

```ts
export type RerankListProps = {
  query: ReactNode;
  chunks: RerankChunk[];
  /** Top results included in the prompt. */
  keep: number;
  /** Number of chunks evaluated in retrieval order. Defaults to all. */
  evaluated?: number;
  paused?: boolean;
  onPauseChange?: (paused: boolean) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## 选型

- 用 `RerankList` 比较检索结果的初始相似度和重排相关度。两种分数均按 0 到 1 传入。
- `evaluated` 表示按原始检索顺序已完成打分的片段数。未完成的片段暂按相似度排列。
- 暂停或完成后可展开片段，用上下键逐条检查。`keep` 控制提示词选取数量。
- 未评分的行显示初始相似度。展开行可核对两种分数，箭头表示相对原检索顺序的名次变化。
