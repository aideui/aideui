# agent-cursors

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-cursors.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentCursors (value)

```ts
({ title, suggestions, layout, preview, onAccept, locale, className }: AgentCursorsProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `suggestions` | 是 | `CursorSuggestion[]` |  |
| `layout` | 否 | `"document" \| "table" \| undefined` |  |
| `preview` | 否 | `ReactNode` |  |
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
};
```

## 选型

- 在文档或表格中展示多位助手的逐字建议、费用和批注。
- 按建议 ID 采纳，切换布局时由调用方保留采纳结果。
