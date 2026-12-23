# tool-calls-network

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/tool-calls-network.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## NetworkCall (type)

```ts
export type NetworkCall = {
  id: string;
  name: string;
  agent: string;
  kind: "llm" | "tool";
  startMs: number;
  durationMs: number;
  bytes: number;
  tokens?: number;
  summary?: string;
  request: unknown;
  response: unknown;
  error?: boolean;
  retries?: unknown[];
  queuedMs?: number;
  waitMs?: number;
  running?: boolean;
  errorLabel?: string;
};
```

## ToolCallsNetwork (value)

```ts
({ title, calls, live, windowMs, locale, className }: ToolCallsNetworkProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `calls` | 是 | `NetworkCall[]` |  |
| `live` | 否 | `boolean \| undefined` |  |
| `windowMs` | 否 | `number \| undefined` | Follow the latest call in a moving waterfall window until the user selects a range. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ToolCallsNetworkProps (type)

```ts
export type ToolCallsNetworkProps = {
  title: ReactNode;
  calls: NetworkCall[];
  live?: boolean;
  /** Follow the latest call in a moving waterfall window until the user selects a range. */
  windowMs?: number;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 用 `ToolCallsNetwork` 按时间范围、状态或名称过滤调用，排序并查看请求、响应和重试。
- startMs 为相对起点的毫秒数。live 按开始时间排序时跟随最新调用。仅传入已脱敏、可序列化的请求和响应。
- 拖动时间窗或两端调整范围，双击还原。键盘聚焦起点或终点后用方向键微调，按 Esc 还原。
- 用 `summary` 标明每次调用的用途，模型调用传入 `tokens`。设置 `windowMs` 可以让时间窗跟随最新调用。
