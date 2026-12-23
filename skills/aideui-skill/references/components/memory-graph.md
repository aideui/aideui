# memory-graph

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/memory-graph.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## MemoryGraph (value)

```ts
({ agent, memories, tools, activeTool, activeMemory, onSelectTool, disabledMemories, disabledTools, onToggleMemory, onToggleTool, onForget, onFiles, onConnect, locale, className }: MemoryGraphProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `agent` | 是 | `string` |  |
| `memories` | 是 | `MemorySource[]` |  |
| `tools` | 是 | `MemoryTool[]` |  |
| `activeTool` | 否 | `string \| undefined` |  |
| `activeMemory` | 否 | `string \| undefined` |  |
| `disabledMemories` | 否 | `string[] \| undefined` |  |
| `disabledTools` | 否 | `string[] \| undefined` |  |
| `onToggleMemory` | 否 | `((id: string) => void) \| undefined` |  |
| `onToggleTool` | 否 | `((id: string) => void) \| undefined` |  |
| `onForget` | 否 | `((id: string) => void) \| undefined` |  |
| `onFiles` | 否 | `((files: File[]) => void) \| undefined` |  |
| `onConnect` | 否 | `(() => void) \| undefined` |  |
| `onSelectTool` | 否 | `((id: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## MemoryGraphProps (type)

```ts
export type MemoryGraphProps = {
  agent: string;
  memories: MemorySource[];
  tools: MemoryTool[];
  activeTool?: string;
  activeMemory?: string;
  disabledMemories?: string[];
  disabledTools?: string[];
  onToggleMemory?: (id: string) => void;
  onToggleTool?: (id: string) => void;
  onForget?: (id: string) => void;
  onFiles?: (files: File[]) => void;
  onConnect?: () => void;
  onSelectTool?: (id: string) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## MemorySource (type)

```ts
export type MemorySource = { id: string; fact: string; context: string; source: string; learned?: string; uses?: number; outdated?: boolean; icon?: ReactNode };
```

## MemoryTool (type)

```ts
export type MemoryTool = { id: string; name: string; access: string; activity: string; time: string; calls?: number; icon?: ReactNode };
```

## 选型

- 围绕助手展示记忆来源、工具权限和使用记录，高亮当前工具的调用路径。
- 工具选择回调仅表示选中，实际访问受宿主授权控制。
- 点选记忆或工具查看详情。点选助手可使用宿主提供的添加文件和连接工具操作。窄屏以列表展示。
