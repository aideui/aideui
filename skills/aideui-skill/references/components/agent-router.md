# agent-router

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-router.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentRouter (value)

```ts
({ title, count, request, model, confidence, threshold, destination, agents, locale, className }: AgentRouterProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `count` | 是 | `number` |  |
| `request` | 是 | `{ id: string; subject: string; sender: string; body: string; }` |  |
| `model` | 是 | `string` |  |
| `confidence` | 是 | `number` | Confidence between 0 and 1. Uncertain or unknown destinations go to review. |
| `threshold` | 否 | `number \| undefined` |  |
| `destination` | 否 | `string \| undefined` |  |
| `agents` | 是 | `{ id: string; name: string; model: string; queue: number; activity: string; score?: number; reason?: string; }[]` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentRouterProps (type)

```ts
export type AgentRouterProps = {
  title: string;
  count: number;
  request: { id: string; subject: string; sender: string; body: string };
  model: string;
  /** Confidence between 0 and 1. Uncertain or unknown destinations go to review. */
  confidence: number;
  threshold?: number;
  destination?: string;
  agents: { id: string; name: string; model: string; queue: number; activity: string; score?: number; reason?: string }[];
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 按置信度展示请求去向、人工复核和各助手队列。
- 低于阈值或目标失效时转到人工复核。由业务侧传入实际队列。
