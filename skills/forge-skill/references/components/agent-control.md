# agent-control

自动生成；请勿编辑 API 部分。来源：`core/src/lib/agent-control.ts`；core **0.11.6**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentControl (type)

```ts
export type AgentControl = {
  kind: "select" | "multiselect" | "radio" | "checkboxes" | "switch";
  value: AgentControlValue | null;
  options?: AgentControlOption[];
  disabled?: boolean;
  set: (value: AgentControlValue) => void;
};
```

## AgentControlEntry (type)

```ts
export type AgentControlEntry = { element: HTMLElement; control: AgentControl };
```

## AgentControlOption (type)

```ts
export type AgentControlOption = { value: string; label: string; disabled?: boolean };
```

## agentControls (value)

```ts
() => AgentControlEntry[]
```

## AgentControlValue (type)

```ts
export type AgentControlValue = string | string[] | boolean;
```

## isAgentChange (value)

```ts
() => boolean
```

## useAgentControl (value)

```ts
(ref: RefObject<HTMLElement | null>, control: AgentControl) => void
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `current` | 是 | `HTMLElement \| null` | The current value of the ref. |
