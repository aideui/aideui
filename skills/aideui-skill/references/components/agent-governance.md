# agent-governance

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-governance.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentCheckpoints (value)

```ts
({ checkpoints, task, cost, currentId, onRewind, title, locale, size, motion: preference, className }: AgentCheckpointsProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `checkpoints` | 是 | `Checkpoint[]` |  |
| `task` | 否 | `string \| undefined` | Task name and a formatted cumulative cost, when available. |
| `cost` | 否 | `string \| undefined` |  |
| `currentId` | 否 | `string \| undefined` |  |
| `onRewind` | 否 | `((id: string) => void) \| undefined` | Go back to this point; the next attempt branches from it. |
| `title` | 否 | `ReactNode` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `size` | 否 | `"md" \| "sm" \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentCheckpointsProps (type)

```ts
export type AgentCheckpointsProps = {
  checkpoints: Checkpoint[];
  /** Task name and a formatted cumulative cost, when available. */
  task?: string;
  cost?: string;
  currentId?: string;
  /** Go back to this point; the next attempt branches from it. */
  onRewind?: (id: string) => void;
  title?: ReactNode;
  locale?: AgentLocale;
  size?: "md" | "sm";
  motion?: MotionPreference;
  className?: string;
};
```

## AutonomyAction (type)

```ts
export type AutonomyAction = { detail?: string; id: string; label: string; icon?: ReactNode; risk: "low" | "medium" | "high" };
```

## AutonomyLevel (type)

```ts
export type AutonomyLevel = "ask" | "balanced" | "auto";
```

## AutonomySelector (value)

```ts
({ value, onChange, motion: preference, pinned, defaultPinned, onPinnedChange, subtitle, actions, title, locale, size, className }: AutonomySelectorProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `pinned` | 否 | `string[] \| undefined` |  |
| `defaultPinned` | 否 | `string[] \| undefined` |  |
| `onPinnedChange` | 否 | `((ids: string[]) => void) \| undefined` |  |
| `subtitle` | 否 | `ReactNode` |  |
| `value` | 是 | `AutonomyLevel` |  |
| `onChange` | 是 | `(value: AutonomyLevel) => void` |  |
| `actions` | 否 | `AutonomyAction[] \| undefined` | Example actions, sorted by what this level lets the agent do on its own. |
| `title` | 否 | `ReactNode` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `size` | 否 | `"md" \| "sm" \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AutonomySelectorProps (type)

```ts
export type AutonomySelectorProps = {
  motion?: MotionPreference;
  pinned?: string[];
  defaultPinned?: string[];
  onPinnedChange?: (ids: string[]) => void;
  subtitle?: ReactNode;
  value: AutonomyLevel;
  onChange: (value: AutonomyLevel) => void;
  /** Example actions, sorted by what this level lets the agent do on its own. */
  actions?: AutonomyAction[];
  title?: ReactNode;
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};
```

## ChangeLedger (value)

```ts
({ entries, title, onUndo, onRedo, locale, motion: preference, size, className }: ChangeLedgerProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `entries` | 是 | `LedgerEntry[]` |  |
| `title` | 否 | `ReactNode` |  |
| `onRedo` | 否 | `((id: string) => void) \| undefined` | Undo one entry; only reversible dependents are passed to the callback. |
| `onUndo` | 否 | `((id: string, alsoUndone: string[]) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `size` | 否 | `"md" \| "sm" \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ChangeLedgerProps (type)

```ts
export type ChangeLedgerProps = {
  entries: LedgerEntry[];
  title?: ReactNode;
  /** Undo one entry; only reversible dependents are passed to the callback. */
  onRedo?: (id: string) => void;
  onUndo?: (id: string, alsoUndone: string[]) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  size?: "md" | "sm";
  className?: string;
};
```

## Checkpoint (type)

```ts
export type Checkpoint = {
  /** Small tool or source mark beside the checkpoint. */
  icon?: ReactNode;
  /** Number of files changed at this step. */
  files?: number;
  failed?: boolean;
  stopped?: boolean;
  /** Marks the first checkpoint in a new attempt. */
  attempt?: number;
  id: string;
  label: string;
  detail?: string;
  time?: string;
  /** Earlier checkpoint this attempt starts from. Omit for a linear run. */
  parentId?: string;
  /** An attempt the run moved away from after a rewind; shown faded beside the line. */
  abandoned?: boolean;
};
```

## LedgerEntry (type)

```ts
export type LedgerEntry = {
  id: string;
  /** What changed, e.g. "张三的角色". */
  title: string;
  /** Where, e.g. "账号管理" or a record number. */
  target?: string;
  icon?: ReactNode;
  fields?: LedgerField[];
  time?: string;
  /** Who made it, e.g. the agent's name. */
  actor?: string;
  status?: "applied" | "undone" | "irreversible";
  /** Entries this one builds on; irreversible changes remain in the ledger. */
  dependsOn?: string[];
};
```

## LedgerField (type)

```ts
export type LedgerField = { label: string; before?: string; after: string };
```

## 选型

- 用 `ChangeLedger` 对比改动前后的内容。用 `dependsOn` 声明依赖，`onUndo` 分别接收选中项 ID 和需要一起撤销的后续项 ID。已发送的邮件等无法收回的操作应标记为 `irreversible`。
- 回到某一步重来 → `AgentCheckpoints`
- 智能体能自己做多少 → `AutonomySelector`。高风险动作在三档中都需要确认。
- 方向键切换自主程度。锁定操作后，即使切到自动执行也要先询问。用 pinned 与 onPinnedChange 保存锁定项。

不要用：
- 单次确认 → `Approval`
