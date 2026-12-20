# memory-panel

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/memory-panel.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## MemoryItem (type)

```ts
export type MemoryItem = { id: string; text: string; category: string; source: string; paused?: boolean };
```

## MemoryPanel (value)

```ts
({ items, enabled, onEnabledChange, onChange, onAdd, locale, className }: MemoryPanelProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `items` | 是 | `MemoryItem[]` |  |
| `enabled` | 是 | `boolean` |  |
| `onEnabledChange` | 是 | `(enabled: boolean) => void` |  |
| `onChange` | 是 | `(items: MemoryItem[]) => void` |  |
| `onAdd` | 否 | `((text: string, category: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## MemoryPanelProps (type)

```ts
export type MemoryPanelProps = {
  items: MemoryItem[];
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  onChange: (items: MemoryItem[]) => void;
  onAdd?: (text: string, category: string) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 按分类和关键词管理记忆，逐条编辑、暂停、忘记或撤销最近一次忘记。
- 关闭总开关时仍可管理条目。宿主负责持久化、暂停生效和忘记操作。
