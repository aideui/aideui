# prompt-library

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/prompt-library.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## PromptLibrary (value)

```ts
({ prompts, onUse, onCopy, locale, className }: PromptLibraryProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `prompts` | 是 | `SavedPrompt[]` |  |
| `onUse` | 是 | `(text: string, prompt: SavedPrompt) => void` |  |
| `onCopy` | 否 | `((text: string) => void \| Promise<void>) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## PromptLibraryProps (type)

```ts
export type PromptLibraryProps = {
  prompts: SavedPrompt[];
  onUse: (text: string, prompt: SavedPrompt) => void;
  onCopy?: (text: string) => void | Promise<void>;
  locale?: AgentLocale;
  className?: string;
};
```

## SavedPrompt (type)

```ts
export type SavedPrompt = {
  id: string;
  title: string;
  category?: string;
  /** Single braces denote inline variables. Repeated names share one value. */
  template: string;
  /** Initial variable values. Clearing a field overrides its default with an empty string. */
  defaultValues?: Record<string, string>;
};
```

## 选型

- 需要从常用模板生成完整指令时，使用 `PromptLibrary`。用单层花括号标记变量，如“整理{项目}的{季度}摘要”。
- 同一模板中同名变量同步更新。全部填好才能复制或使用，宿主通过 `onUse` 接收文本和所选模板。
- 搜索框中可用上下键切换模板。底部 token 数按字符估算，实际用量以模型分词结果为准。
