# prompt-history

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/prompt-history.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## PromptHistory (value)

```ts
({ title, items, summary, onSelect, onResend, locale, className }: PromptHistoryProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `items` | 是 | `PromptHistoryItem[]` |  |
| `summary` | 否 | `string \| undefined` |  |
| `onSelect` | 是 | `(itemId: string, versionId: string) => void` |  |
| `onResend` | 是 | `(itemId: string, sourceId: string, text: string) => void` | Append a new version to this prompt, keeping the source and its response. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## PromptHistoryItem (type)

```ts
export type PromptHistoryItem = {
  id: string;
  current: string;
  versions: PromptRevision[];
};
```

## PromptHistoryProps (type)

```ts
export type PromptHistoryProps = {
  title: string;
  items: PromptHistoryItem[];
  summary?: string;
  onSelect: (itemId: string, versionId: string) => void;
  /** Append a new version to this prompt, keeping the source and its response. */
  onResend: (itemId: string, sourceId: string, text: string) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## PromptRevision (type)

```ts
export type PromptRevision = {
  id: string;
  text: string;
  file?: string;
  /** Attachment names in display order. Falls back to file when empty. */
  files?: string[];
  cost?: string;
  answer?: string;
};
```

## 选型

- 在原位置修改并重发提示词，保留历史版本和对应回答。
- 重发回调接收条目 ID、源版本 ID 和新文本。追加版本并更新 current，保留旧版本供切回。
- 点击当前提示词可编辑，按 Escape 取消。用行末按钮展开当前版本的回答。
