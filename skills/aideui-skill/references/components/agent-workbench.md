# agent-workbench

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-workbench.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentWorkbench (value)

```ts
({ requester, avatar, prompt, assistant, files, tools, steps, complete, locale, className }: AgentWorkbenchProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `requester` | 是 | `string` |  |
| `avatar` | 否 | `ReactNode` |  |
| `prompt` | 是 | `string` |  |
| `assistant` | 是 | `string` |  |
| `files` | 是 | `{ name: string; detail: string; }[]` |  |
| `tools` | 是 | `{ id: string; icon?: ReactNode; name: string; scope: string; activity: string; }[]` |  |
| `steps` | 是 | `{ label: string; toolId?: string; file?: string; }[]` | Chronological history. The last step is current until complete. |
| `complete` | 否 | `boolean \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentWorkbenchProps (type)

```ts
export type AgentWorkbenchProps = {
  requester: string;
  avatar?: ReactNode;
  prompt: string;
  assistant: string;
  files: { name: string; detail: string }[];
  tools: { id: string; icon?: ReactNode; name: string; scope: string; activity: string }[];
  /** Chronological history. The last step is current until complete. */
  steps: { label: string; toolId?: string; file?: string }[];
  complete?: boolean;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 展示委托人、文件、处理步骤和当前调用的工具。
- 按时间顺序传入步骤，完成时传 complete 结束调用提示。
