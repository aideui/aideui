# onboarding

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/onboarding.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## PanelTip (type)

```ts
export type PanelTip = {
  id: string;
  title: string;
  description: ReactNode;
  action: string;
  done?: boolean;
  primary?: boolean;
};
```

## SetupGroup (type)

```ts
export type SetupGroup = {
  id: string;
  title: string;
  tasks: { id: string; label: string; done: boolean }[];
};
```

## SetupGuide (value)

```ts
({ groups, sequential, onToggle, title, onEdit, onClose, locale, className }: SetupGuideProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `groups` | 是 | `SetupGroup[]` |  |
| `sequential` | 否 | `boolean \| undefined` | Only the first unfinished task in each group is available. Completed tasks can still be unchecked. |
| `onToggle` | 是 | `(groupId: string, taskId: string, done: boolean) => void` |  |
| `title` | 否 | `string \| undefined` |  |
| `onEdit` | 否 | `(() => void) \| undefined` |  |
| `onClose` | 否 | `(() => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## SetupGuideProps (type)

```ts
export type SetupGuideProps = {
  groups: SetupGroup[];
  /** Only the first unfinished task in each group is available. Completed tasks can still be unchecked. */
  sequential?: boolean;
  onToggle: (groupId: string, taskId: string, done: boolean) => void;
  title?: string;
  onEdit?: () => void;
  onClose?: () => void;
  locale?: AgentLocale;
  className?: string;
};
```

## TipsPanel (value)

```ts
({ tips, onAction, onClose, footerNote, locale, className }: TipsPanelProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `tips` | 是 | `PanelTip[]` |  |
| `footerNote` | 否 | `ReactNode` |  |
| `onAction` | 是 | `(id: string) => void` | Mark the tip complete in the parent after its action succeeds. |
| `onClose` | 否 | `(() => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## TipsPanelProps (type)

```ts
export type TipsPanelProps = {
  tips: PanelTip[];
  footerNote?: ReactNode;
  /** Mark the tip complete in the parent after its action succeeds. */
  onAction: (id: string) => void;
  onClose?: () => void;
  locale?: AgentLocale;
  className?: string;
};
```
