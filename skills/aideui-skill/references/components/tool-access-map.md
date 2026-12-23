# tool-access-map

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/tool-access-map.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AccessCall (type)

```ts
export type AccessCall = {
  id: string;
  label: string;
  input?: string;
  status: "running" | "success" | "failed";
  durationMs?: number;
  result?: string;
};
```

## AccessTool (type)

```ts
export type AccessTool = {
  id: string;
  name: string;
  icon?: ReactNode;
  context?: string;
  allowed: boolean;
  calls: AccessCall[];
};
```

## ToolAccessMap (value)

```ts
({ agents, initialAgentId, onReplay, locale, className }: ToolAccessMapProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `agents` | 是 | `{ id: string; name: string; model: string; task: string; tools: AccessTool[]; icon?: ReactNode; running?: boolean; }[]` |  |
| `initialAgentId` | 否 | `string \| undefined` |  |
| `onReplay` | 否 | `((agentId: string, toolId: string, callId: string, input?: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ToolAccessMapProps (type)

```ts
export type ToolAccessMapProps = {
  agents: { id: string; name: string; model: string; task: string; tools: AccessTool[]; icon?: ReactNode; running?: boolean }[];
  initialAgentId?: string;
  onReplay?: (agentId: string, toolId: string, callId: string, input?: string) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 切换助手查看可用工具、使用记录和当前调用。
- 只允许重放有权限的已结束调用，重放由调用方实现。示例仅修改本地状态。
