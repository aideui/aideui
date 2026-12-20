# agent-control

自动生成；请勿编辑 API 部分。来源：`core/src/lib/agent-control.ts`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentControl (type)

```ts
export type AgentControl = AgentFieldControl | AgentTableControl;
```

按使用方式选择一组参数。每组只列出该分支声明的字段。

### `kind="number" / "checkbox" / "radio" / "slider" / "switch" / "date" / "range" / "select" / "cascader" / "multiselect" / "checkboxes" / "transfer" / "rating" / "daterange" / "tags"`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `kind` | 必填 | `AgentFieldKind` |  |
| `label` | 选填 | `string \| undefined` | The field's name when the registered element has no accessible name of its own (aria-label, label). |
| `value` | 必填 | `AgentControlValue \| null` |  |
| `options` | 选填 | `AgentControlOption[] \| undefined` |  |
| `disabled` | 选填 | `boolean \| undefined` |  |
| `min` | 选填 | `string \| number \| undefined` | Bounds: numbers for number kinds, values in `format` for dates. |
| `max` | 选填 | `string \| number \| undefined` |  |
| `step` | 选填 | `number \| undefined` |  |
| `format` | 选填 | `AgentDateFormat \| undefined` | Date kinds: the text format of `value` and of what `set` receives. |
| `maxCount` | 选填 | `number \| undefined` | Tags: how many values it holds at most. |
| `clearable` | 选填 | `boolean \| undefined` | False when the field cannot be emptied; empty values are then refused. |
| `normalize` | 选填 | `((value: AgentControlValue) => AgentControlValue \| null) \| undefined` | What `set(value)` would end up storing, when the component rewrites it: a tree folding a full branch into its parent, tags trimmed or deduplicated. The agent compares its readback against this. |
| `set` | 必填 | `(value: AgentControlValue) => void` |  |

### `kind="table"`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `kind` | 必填 | `"table"` |  |
| `columns` | 必填 | `AgentTableColumn[]` |  |
| `rowCount` | 必填 | `number` | Rows the table holds right now (all of them, including ones a virtualized body has not rendered). |
| `selected` | 选填 | `string[] \| undefined` | Selected row keys; omitted when rows cannot be selected. |
| `sort` | 选填 | `{ column: string; direction?: "asc" \| "desc"; } \| undefined` |  |
| `page` | 选填 | `{ current: number; total: number; } \| undefined` |  |
| `loading` | 选填 | `boolean \| undefined` |  |
| `select` | 选填 | `((keys: string[]) => void) \| undefined` | Replaces the selection with these row keys (rows on the current page). |
| `selectable` | 选填 | `string[] \| undefined` | Keys of every row on the current page that can be selected, rendered or not (a virtualized body mounts only some; index-based selection skips child rows). "Select all" means these. |
| `sortBy` | 选填 | `((column: string) => void) \| undefined` | Same as pressing the column's sort button once. |
| `goToPage` | 选填 | `((page: number) => void) \| undefined` |  |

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
export type AgentControlValue = string | string[] | boolean | number | number[];
```

## AgentDateFormat (type)

```ts
export type AgentDateFormat = "YYYY-MM-DD" | "YYYY-MM-DD HH:mm" | "YYYY-MM-DD HH:mm:ss" | "HH:mm" | "HH:mm:ss" | "YYYY-MM" | "YYYY-Qn" | "YYYY";
```

## AgentFieldControl (type)

```ts
export type AgentFieldControl = {
  kind: AgentFieldKind;
  /** The field's name when the registered element has no accessible name of its own (aria-label, label). */
  label?: string;
  value: AgentControlValue | null;
  options?: AgentControlOption[];
  disabled?: boolean;
  /** Bounds: numbers for number kinds, values in `format` for dates. */
  min?: number | string;
  max?: number | string;
  step?: number;
  /** Date kinds: the text format of `value` and of what `set` receives. */
  format?: AgentDateFormat;
  /** Tags: how many values it holds at most. */
  maxCount?: number;
  /** False when the field cannot be emptied; empty values are then refused. */
  clearable?: boolean;
  /**
   * What `set(value)` would end up storing, when the component rewrites it: a tree folding a full
   * branch into its parent, tags trimmed or deduplicated. The agent compares its readback against this.
   */
  normalize?: (value: AgentControlValue) => AgentControlValue | null;
  set: (value: AgentControlValue) => void;
};
```

## AgentFieldKind (type)

```ts
export type AgentFieldKind =
  | "select" | "radio" | "cascader"
  | "multiselect" | "checkboxes" | "transfer"
  | "switch" | "checkbox"
  | "number" | "slider" | "rating" | "range"
  | "date" | "daterange"
  | "tags";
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
  /**
   * Keys of every row on the current page that can be selected, rendered or not (a virtualized body
   * mounts only some; index-based selection skips child rows). "Select all" means these.
   */
  selectable?: string[];
  /** Same as pressing the column's sort button once. */
  sortBy?: (column: string) => void;
  goToPage?: (page: number) => void;
};
```

## formatAgentDate (value)

```ts
(date: Date | null | undefined, format: AgentDateFormat) => string | null
```

## isAgentChange (value)

```ts
() => boolean
```

## parseAgentDate (value)

```ts
(text: string, format: AgentDateFormat) => Date | null
```

## useAgentControl (value)

```ts
(ref: RefObject<HTMLElement | null>, control: AgentControl, enabled?: boolean) => void
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `current` | 是 | `HTMLElement \| null` | The current value of the ref. |
