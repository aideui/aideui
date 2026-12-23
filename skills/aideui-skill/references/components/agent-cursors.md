# agent-cursors

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-cursors.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentCursors (value)

```ts
({ title, suggestions, layout, preview, renderDocument, renderTable, onReject, onAccept, locale, className }: AgentCursorsProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `suggestions` | 是 | `CursorSuggestion[]` |  |
| `layout` | 否 | `"document" \| "table" \| undefined` |  |
| `preview` | 否 | `ReactNode` |  |
| `renderDocument` | 否 | `((edit: (id: string) => ReactNode) => ReactNode) \| undefined` | Place each suggestion at the text it edits by calling edit(id) in the document. |
| `renderTable` | 否 | `((edit: (id: string) => ReactNode) => ReactNode) \| undefined` | Render anchored changes inside cells while retaining native table semantics and scrolling. |
| `onReject` | 否 | `((id: string) => void) \| undefined` |  |
| `onAccept` | 否 | `((ids: string[]) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentCursorsProps (type)

```ts
export type AgentCursorsProps = {
  title: string;
  suggestions: CursorSuggestion[];
  layout?: "document" | "table";
  preview?: ReactNode;
  /** Place each suggestion at the text it edits by calling edit(id) in the document. */
  renderDocument?: (edit: (id: string) => ReactNode) => ReactNode;
  /** Render anchored changes inside cells while retaining native table semantics and scrolling. */
  renderTable?: (edit: (id: string) => ReactNode) => ReactNode;
  onReject?: (id: string) => void;
  onAccept?: (ids: string[]) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## CursorSuggestion (type)

```ts
export type CursorSuggestion = {
  id: string;
  agent: string;
  cost: number;
  comment: string;
  label: string;
  before: string;
  after: string;
  accepted?: boolean;
  rejected?: boolean;
  activity?: string;
  /** Optional playback fraction. Zero waits, one leaves a reviewable edit. */
  progress?: number;
  /** Inline note on the original text. Resolving it preserves the text. An empty original displays a comment pin in anchored layouts. */
  commentOnly?: boolean;
};
```

## 选型

- 多位助手同时编辑文档或表格时，可在原文旁核对修改建议、批注和费用。
- 在 `renderDocument` 或 `renderTable` 中调用 `edit(id)`，将建议放到对应的段落或单元格。播放中可用 `progress` 表示输入进度。
- `onAccept` 接收建议 ID 数组，`onReject` 接收单个 ID。切换布局时根据 ID 保留已经采纳或拒绝的结果。
