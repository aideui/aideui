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
};
```

## TaintFlow (value)

```ts
({ title, actors, messages, locale, className }: TaintFlowProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `actors` | 是 | `string[]` |  |
| `messages` | 是 | `FlowMessage[]` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## TaintFlowProps (type)

```ts
export type TaintFlowProps = {
  title: ReactNode;
  actors: string[];
  messages: FlowMessage[];
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 用 `TaintFlow` 沿时序检查不可信消息怎样传播，以及护栏在哪里阻止写入。
- 参与者名称唯一，消息按发生顺序追加。untrusted 标记来源，blocked 阻止传播到接收端。用 Enter 展开消息，详情应预先脱敏。
