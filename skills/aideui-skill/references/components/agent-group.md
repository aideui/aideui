# agent-group

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-group.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentGroup (value)

```ts
({ title, lead, members, message, expanded, defaultExpanded, onExpandedChange, locale, motion, className }: AgentGroupProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `lead` | 是 | `Identity` |  |
| `members` | 是 | `AgentGroupMember[]` |  |
| `message` | 否 | `{ from: string; to: string; text: string; } \| undefined` |  |
| `expanded` | 否 | `boolean \| undefined` |  |
| `defaultExpanded` | 否 | `boolean \| undefined` |  |
| `onExpandedChange` | 否 | `((expanded: boolean) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentGroupMember (type)

```ts
export type AgentGroupMember = Identity & {
  id: string;
  task: string;
  status: "queued" | "working" | "done" | "error";
};
```

## AgentGroupProps (type)

```ts
export type AgentGroupProps = {
  title: string;
  lead: Identity;
  members: AgentGroupMember[];
  message?: { from: string; to: string; text: string };
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```
