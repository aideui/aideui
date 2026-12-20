# recommendation-card

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/recommendation-card.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## RecommendationCard (value)

```ts
({ title, locale, body, confidence, confidenceLabel, alternatives, selectedAlternativeId, acceptLabel, onAccept, accepted, onUndo, compact, onSelectAlternative, confidenceLabels, alternativesLabel, className, }: { title: string; locale?: "zh" | "en"; body: string; confidence?: RecommendationConfidence; confidenceLabel?: string; alternatives?: RecommendationOption[]; selectedAlternativeId?: string; acceptLabel?: string; accepted?: boolean; onUndo?: () => void; compact?: boolean; onAccept?: () => void; onSelectAlternative?: (id: string) => void; confidenceLabels?: Partial<Record<RecommendationConfidence, string>>; alternativesLabel?: string; className?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `locale` | 否 | `"zh" \| "en" \| undefined` |  |
| `body` | 是 | `string` |  |
| `confidence` | 否 | `RecommendationConfidence \| undefined` |  |
| `confidenceLabel` | 否 | `string \| undefined` |  |
| `alternatives` | 否 | `RecommendationOption[] \| undefined` |  |
| `selectedAlternativeId` | 否 | `string \| undefined` |  |
| `acceptLabel` | 否 | `string \| undefined` |  |
| `accepted` | 否 | `boolean \| undefined` |  |
| `onUndo` | 否 | `(() => void) \| undefined` |  |
| `compact` | 否 | `boolean \| undefined` |  |
| `onAccept` | 否 | `(() => void) \| undefined` |  |
| `onSelectAlternative` | 否 | `((id: string) => void) \| undefined` |  |
| `confidenceLabels` | 否 | `Partial<Record<RecommendationConfidence, string>> \| undefined` |  |
| `alternativesLabel` | 否 | `string \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## RecommendationConfidence (type)

```ts
export type RecommendationConfidence = "high" | "review" | "none";
```

## RecommendationOption (type)

```ts
export type RecommendationOption = {
  id: string;
  label: string;
  hint?: string;
  confidence?: RecommendationConfidence;
};
```

## 选型

- 一个推荐方案 + 置信度 + 可替换的备选 → `RecommendationCard`

不要用：
- 要用户确认执行 → `Approval`
- 几个平级选项让用户挑 → `Question`

使用 compact 收起备选，切换后同步更新正文和置信度。由调用方保存 accepted 并通过 onUndo 恢复选择。
