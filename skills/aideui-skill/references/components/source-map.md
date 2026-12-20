# source-map

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/source-map.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## SourceMap (value)

```ts
({ title, text, fields, locale, className }: SourceMapProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `text` | 是 | `string` |  |
| `fields` | 是 | `SourceMapField[]` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## SourceMapField (type)

```ts
export type SourceMapField = {
  id: string;
  type: string;
  value?: string | number;
  quote?: string;
  /** Required when the quote occurs more than once. */
  offset?: number;
  pending?: boolean;
};
```

## SourceMapProps (type)

```ts
export type SourceMapProps = {
  title: ReactNode;
  text: string;
  fields: SourceMapField[];
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 从结构化字段回看原文，缺少依据时保留空值。
- quote 必须与原文一致，重复引文请传 offset。需要逐项更正时使用 ExtractionReview。
