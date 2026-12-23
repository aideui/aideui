# belief-trail

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/belief-trail.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## BeliefSource (type)

```ts
export type BeliefSource = {
  id: string;
  title: string;
  domain: string;
  reason: string;
  /** Probability of a yes answer, from zero to one. */
  probability: number;
  href?: string;
  icon?: ReactNode;
};
```

## BeliefTrail (value)

```ts
({ question, prior, sources, expected, read, locale, motion, className }: BeliefTrailProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `question` | 是 | `ReactNode` |  |
| `prior` | 否 | `number \| undefined` |  |
| `expected` | 否 | `number \| undefined` |  |
| `sources` | 是 | `BeliefSource[]` |  |
| `read` | 否 | `number \| undefined` | Number of sources already read. Omit to show the final conclusion. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## BeliefTrailProps (type)

```ts
export type BeliefTrailProps = {
  question: ReactNode;
  prior?: number;
  expected?: number;
  sources: BeliefSource[];
  /** Number of sources already read. Omit to show the final conclusion. */
  read?: number;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## 选型

- 用 `BeliefTrail` 回看每一条来源如何改变对同一个问题的判断。
- 按阅读顺序传入来源。`probability` 表示读完这一条后支持“是”的概率，取值从 0 到 1。每行显示相对上一步的百分点变化，起点为 50%。
- 由宿主更新 `read`，只给可访问的来源提供 `href`。没有概率数据时，可用 `SourceMap` 展示字段和出处。
