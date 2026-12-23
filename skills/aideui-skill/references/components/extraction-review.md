# extraction-review

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/extraction-review.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ExtractionDocument (type)

```ts
export type ExtractionDocument = {
  id: string;
  title: string;
  text: string;
  fields: ExtractionField[];
  channel?: string;
  subject?: string;
  metadata?: string;
  icon?: ReactNode;
};
```

## ExtractionField (type)

```ts
export type ExtractionField = {
  id: string;
  label: string;
  value: string;
  /** Unique passage in the source text. */
  quote: string;
  /** Origin and lookup steps for fields enriched outside the document. */
  source?: string;
  trail?: string[];
  avoided?: number;
  type: string;
  status?: "verified" | "wrong";
  correction?: string;
};
```

## ExtractionReview (value)

```ts
({ documents, onReview, animate, locale, className }: ExtractionReviewProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `documents` | 是 | `ExtractionDocument[]` |  |
| `animate` | 否 | `boolean \| undefined` | Reveal fields progressively on document changes. |
| `onReview` | 否 | `((documentId: string, fieldId: string, correction: string \| null) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ExtractionReviewProps (type)

```ts
export type ExtractionReviewProps = {
  documents: ExtractionDocument[];
  /** Reveal fields progressively on document changes. */
  animate?: boolean;
  onReview?: (documentId: string, fieldId: string, correction: string | null) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 对照文档原文审阅提取字段，确认原值或保存更正，回看错误样例。
- 用不重叠的原文片段定位字段。回调的更正值为 null 时表示原值正确。
