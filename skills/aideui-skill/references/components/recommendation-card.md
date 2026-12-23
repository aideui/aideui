# recommendation-card

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/recommendation-card.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## RecommendationCard (value)

```ts
({ title, locale, body, confidence, confidenceLabel, alternatives, selectedAlternativeId, recommendedAlternativeId, acceptLabel, onAccept, accepted, onUndo, compact, onSelectAlternative, confidenceLabels, alternativesLabel, className, }: { title: string; locale?: "zh" | "en"; body: ReactNode; confidence?: RecommendationConfidence; confidenceLabel?: string; alternatives?: RecommendationOption[]; selectedAlternativeId?: string; recommendedAlternativeId?: string; acceptLabel?: string; accepted?: boolean; onUndo?: () => void; compact?: boolean; onAccept?: () => void; onSelectAlternative?: (id: string) => void; confidenceLabels?: Partial<Record<RecommendationConfidence, string>>; alternativesLabel?: string; className?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `locale` | 否 | `"zh" \| "en" \| undefined` |  |
| `body` | 是 | `ReactNode` |  |
| `confidence` | 否 | `RecommendationConfidence \| undefined` |  |
| `confidenceLabel` | 否 | `string \| undefined` |  |
| `alternatives` | 否 | `RecommendationOption[] \| undefined` |  |
| `selectedAlternativeId` | 否 | `string \| undefined` |  |
| `recommendedAlternativeId` | 否 | `string \| undefined` |  |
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

- 用 `RecommendationCard` 展示一个主推方案、判断依据和可替换选项。正文 `body` 支持强调当前方案名。
- 紧凑模式 `compact` 可折叠正文，操作栏保留。传入 `recommendedAlternativeId` 标记原推荐，`selectedAlternativeId` 表示当前选择。备选菜单支持方向键切换和 Esc 关闭。
- 在 `onSelectAlternative` 中同步更新当前选择、正文、置信度和接受按钮。由调用方保存 `accepted`，通过 `onUndo` 恢复选择。
- 涉及执行授权时用 `Approval`。多个平级选项交给用户决定时用 `Question`。
