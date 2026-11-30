# agent-control

自动生成；请勿编辑 API 部分。来源：`core/src/lib/agent-control.ts`；core **0.12.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentControl (type)

```ts
export type AgentControl = AgentFieldControl | AgentTableControl;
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

## AgentFieldControl (type)

```ts
export type AgentFieldControl = {
  kind: "select" | "multiselect" | "radio" | "checkboxes" | "switch";
  value: AgentControlValue | null;
  options?: AgentControlOption[];
  disabled?: boolean;
  set: (value: AgentControlValue) => void;
};
```

## AgentTableColumn (type)

```ts
export type AgentTableColumn = { key: string; label: string; sortable?: boolean };
```

## AgentTableControl (type)

```ts
export type AgentTableControl = {
  kind: "table";
  columns: AgentTableColumn[];
  /** Rows the table holds right now (all of them, including ones a virtualized body has not rendered). */
  rowCount: number;
  /** Selected row keys; omitted when rows cannot be selected. */
  selected?: string[];
  sort?: { column: string; direction?: "asc" | "desc" };
  page?: { current: number; total: number };
  loading?: boolean;
  /** Replaces the selection with these row keys (rows on the current page). */
  select?: (keys: string[]) => void;
  /** Same as pressing the column's sort button once. */
  sortBy?: (column: string) => void;
  goToPage?: (page: number) => void;
};
```

## isAgentChange (value)

```ts
() => boolean
```

## useAgentControl (value)

```ts
(ref: RefObject<HTMLElement | null>, control: AgentControl, enabled?: boolean) => void
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `current` | 是 | `HTMLElement \| null` | The current value of the ref. |
