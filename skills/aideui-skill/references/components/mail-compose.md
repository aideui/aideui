# mail-compose

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/mail-compose.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## MailCompose (value)

```ts
({ from, to, contacts, subject, lines, writing, speed, activity, models, model, onModelChange, onDraft, onPrompt, onWritten, onChange, onRecipientsChange, onAttach, onSend, onDiscard, locale, className }: MailComposeProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `from` | 是 | `MailPerson` |  |
| `to` | 是 | `MailPerson[]` |  |
| `contacts` | 否 | `MailPerson[] \| undefined` |  |
| `subject` | 是 | `string` |  |
| `lines` | 是 | `MailSegment[][]` |  |
| `writing` | 否 | `boolean \| undefined` |  |
| `speed` | 否 | `number \| undefined` |  |
| `activity` | 否 | `string \| undefined` |  |
| `models` | 否 | `string[] \| undefined` |  |
| `model` | 否 | `string \| undefined` |  |
| `onModelChange` | 否 | `((name: string) => void) \| undefined` |  |
| `onDraft` | 否 | `(() => void) \| undefined` |  |
| `onPrompt` | 否 | `((prompt: string) => void) \| undefined` |  |
| `onWritten` | 否 | `(() => void) \| undefined` |  |
| `onChange` | 否 | `((draft: MailDraft) => void) \| undefined` |  |
| `onRecipientsChange` | 否 | `((to: MailPerson[]) => void) \| undefined` |  |
| `onAttach` | 否 | `((files: File[]) => void) \| undefined` |  |
| `onSend` | 否 | `((mail: MailDraft & { to: MailPerson[]; model?: string; files: File[]; }) => void) \| undefined` |  |
| `onDiscard` | 否 | `(() => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## MailComposeProps (type)

```ts
export type MailComposeProps = {
  from: MailPerson;
  to: MailPerson[];
  contacts?: MailPerson[];
  subject: string;
  lines: MailSegment[][];
  writing?: boolean;
  speed?: number;
  activity?: string;
  models?: string[];
  model?: string;
  onModelChange?: (name: string) => void;
  onDraft?: () => void;
  onPrompt?: (prompt: string) => void;
  onWritten?: () => void;
  onChange?: (draft: MailDraft) => void;
  onRecipientsChange?: (to: MailPerson[]) => void;
  onAttach?: (files: File[]) => void;
  onSend?: (mail: MailDraft & { to: MailPerson[]; model?: string; files: File[] }) => void;
  onDiscard?: () => void;
  locale?: AgentLocale;
  className?: string;
};
```

## MailDraft (type)

```ts
export type MailDraft = { subject: string; text: string };
```

## MailPerson (type)

```ts
export type MailPerson = { id: string; name: string; email: string; avatar?: ReactNode };
```

## MailSegment (type)

```ts
export type MailSegment = string | { variable: string } | { chip: string; href?: string };
```
