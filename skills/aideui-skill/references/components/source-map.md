# source-map

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/source-map.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## SourceMap (value)

```ts
({ title, heading, metadata, actions, navigation, text, fields, locale, className }: SourceMapProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `heading` | 否 | `ReactNode` | Optional document heading and metadata, separate from the quoted body. |
| `metadata` | 否 | `ReactNode` |  |
| `actions` | 否 | `ReactNode` | Host-owned playback or document controls. |
| `navigation` | 否 | `ReactNode` | Optional pagination below the input document. |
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
  /** Optional document heading and metadata, separate from the quoted body. */
  heading?: ReactNode;
  metadata?: ReactNode;
  /** Host-owned playback or document controls. */
  actions?: ReactNode;
  /** Optional pagination below the input document. */
  navigation?: ReactNode;
  text: string;
  fields: SourceMapField[];
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 从结构化字段回看原文，缺少依据时保留空值。
- quote 必须与原文一致，重复引文请传 offset。需要逐项更正时使用 ExtractionReview。
- 用 `heading` 和 `metadata` 展示文档标题与来源信息。只有 `text` 正文可作为引文依据，`offset` 从正文起点计数。
- 点击或用键盘激活原文和字段可双向定位，再次激活取消选中。窄屏下纵向排列，保留选中高亮。
- 用 `actions` 放置宿主管理的暂停、重播或切换文档按钮。读取中的字段设置 `pending`，核对完成前不展示其值。
