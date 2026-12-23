# inline-diff

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/inline-diff.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## InlineDiff (value)

```ts
({ segments, title, onApply, onDecisionsChange, applyLabel, defaultOpenId, previewDecisions, locale, size, className }: InlineDiffProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `segments` | 是 | `InlineDiffSegment[]` |  |
| `title` | 否 | `ReactNode` |  |
| `onApply` | 否 | `((text: string, decisions: Record<string, InlineDiffDecision>) => void) \| undefined` | Called with the text that results from the current decisions. |
| `onDecisionsChange` | 否 | `((decisions: Record<string, InlineDiffDecision>) => void) \| undefined` |  |
| `applyLabel` | 否 | `string \| undefined` |  |
| `defaultOpenId` | 否 | `string \| undefined` | Show one suggestion's actions on mount without moving keyboard focus. |
| `previewDecisions` | 否 | `readonly ("accepted" \| "rejected")[] \| undefined` | Optional demonstration sequence. Stops on interaction and never calls change or apply callbacks. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `size` | 否 | `"md" \| "sm" \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## InlineDiffDecision (type)

```ts
export type InlineDiffDecision = "pending" | "accepted" | "rejected";
```

## InlineDiffProps (type)

```ts
export type InlineDiffProps = {
  segments: InlineDiffSegment[];
  title?: ReactNode;
  /** Called with the text that results from the current decisions. */
  onApply?: (text: string, decisions: Record<string, InlineDiffDecision>) => void;
  onDecisionsChange?: (decisions: Record<string, InlineDiffDecision>) => void;
  applyLabel?: string;
  /** Show one suggestion's actions on mount without moving keyboard focus. */
  defaultOpenId?: string;
  /** Optional demonstration sequence. Stops on interaction and never calls change or apply callbacks. */
  previewDecisions?: readonly ("accepted" | "rejected")[];
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};
```

## InlineDiffSegment (type)

```ts
export type InlineDiffSegment =
  | { type: "same"; text: string }
  | { type: "change"; id: string; before: string; after: string; /** Why the agent changed it; shown on hover. */ reason?: string };
```

按使用方式选择一组参数。每组只列出该分支声明的字段。

### `type="same"`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `type` | 必填 | `"same"` |  |
| `text` | 必填 | `string` |  |

### `type="change"`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `type` | 必填 | `"change"` |  |
| `id` | 必填 | `string` |  |
| `before` | 必填 | `string` |  |
| `after` | 必填 | `string` |  |
| `reason` | 选填 | `string \| undefined` |  |

## resolveInlineDiff (value)

```ts
(segments: InlineDiffSegment[], decisions: Record<string, InlineDiffDecision>) => string
```

## 选型

- AI 改写文字，用户逐处接受/拒绝 → `InlineDiff`

不要用：
- 表格行的增删改 → `AgentDiffTable`
- 代码改动 → `AgentCodeBlock`
- 字段前后对比后确认 → `Approval`
