# email-draft

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/email-draft.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## DraftMessage (type)

```ts
export type DraftMessage = { recipient: DraftRecipient; tone: DraftTone; body: string; subject: string; attachments: string[] };
```

## DraftRecipient (type)

```ts
export type DraftRecipient = { id: string; name: string; email: string };
```

## DraftTone (type)

```ts
export type DraftTone = { id: string; label: string };
```

## EmailDraft (value)

```ts
({ subject, record, agent, onDiscard, onUndoSend, recipients, tones, compose, bodyAction, attachments, onSend, locale, motion, className }: EmailDraftProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `subject` | 是 | `string` |  |
| `record` | 否 | `{ reference: string; account: string; badge: string; amount: string; } \| undefined` |  |
| `agent` | 否 | `string \| undefined` |  |
| `onDiscard` | 否 | `(() => void) \| undefined` |  |
| `onUndoSend` | 否 | `(() => void \| Promise<void>) \| undefined` | Only offer undo when the host can reverse a completed send. |
| `recipients` | 是 | `DraftRecipient[]` |  |
| `tones` | 是 | `DraftTone[]` |  |
| `compose` | 是 | `(recipient: DraftRecipient, tone: DraftTone) => string` | Generate the initial body for a pairing. Switching back restores its edits. |
| `bodyAction` | 否 | `{ label: string; onClick: () => void; } \| undefined` | Make the final phrase actionable while keeping the editable body plain text. |
| `attachments` | 否 | `string[] \| undefined` |  |
| `onSend` | 是 | `(message: DraftMessage) => void \| Promise<void>` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## EmailDraftProps (type)

```ts
export type EmailDraftProps = {
  subject: string;
  record?: { reference: string; account: string; badge: string; amount: string };
  agent?: string;
  onDiscard?: () => void;
  /** Only offer undo when the host can reverse a completed send. */
  onUndoSend?: () => void | Promise<void>;
  recipients: DraftRecipient[];
  tones: DraftTone[];
  /** Generate the initial body for a pairing. Switching back restores its edits. */
  compose: (recipient: DraftRecipient, tone: DraftTone) => string;
  /** Make the final phrase actionable while keeping the editable body plain text. */
  bodyAction?: { label: string; onClick: () => void };
  attachments?: string[];
  onSend: (message: DraftMessage) => void | Promise<void>;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## 选型

- 需要先审阅收件人、语气、正文和附件再发送时，使用 `EmailDraft`。
- `compose` 为收件人和语气生成初稿。修改按组合保存，切换到另一封邮件时使用新的 `key`。
- 仅在用户点击发送或按下快捷键时调用 `onSend`。发送服务应在确认成功后完成请求，失败时抛出错误以保留草稿。
