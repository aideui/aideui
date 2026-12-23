# taint-flow

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/taint-flow.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## FlowMessage (type)

```ts
export type FlowMessage = {
  id: string;
  from: string;
  to: string;
  label: string;
  detail: ReactNode;
  untrusted?: boolean;
  blocked?: boolean;
  /** Set to false for an isolated endpoint that cannot carry taint into its response. */
  propagate?: boolean;
};
```

## TaintFlow (value)

```ts
({ title, actors, actorMeta, messages, locale, className }: TaintFlowProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `actors` | 是 | `string[]` |  |
| `actorMeta` | 否 | `Record<string, { icon?: ReactNode; external?: boolean; }> \| undefined` | Actor presentation only. Message flags determine propagation. |
| `messages` | 是 | `FlowMessage[]` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## TaintFlowProps (type)

```ts
export type TaintFlowProps = {
  title: ReactNode;
  actors: string[];
  /** Actor presentation only. Message flags determine propagation. */
  actorMeta?: Record<string, { icon?: ReactNode; external?: boolean }>;
  messages: FlowMessage[];
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 用 `TaintFlow` 沿时序检查不可信消息怎样传播，以及护栏在哪里阻止写入。
- 参与者名称唯一，消息按发生顺序追加。untrusted 标记来源，blocked 阻止传播到接收端。用 Enter 展开消息，详情应预先脱敏。
- `actorMeta` 可为参与者配图标，并用 `external` 标出外部来源。外部标识只影响显示。实际风险从第一条 `untrusted` 消息开始，摘要持续记录拦截次数。
- 默认沿消息传递风险。仅对已确认隔离的端点设 `propagate={false}`，例如独立发送回执。该消息仍显示发送方的风险。风险判断与拦截由调用方负责。
- 窄屏可横向滚动。点击或用键盘展开某条消息可查看来源、目的地、风险状态和详情。
