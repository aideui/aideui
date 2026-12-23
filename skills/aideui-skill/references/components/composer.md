# composer

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/composer.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## Composer (value)

```ts
({ children, onSend, value: controlled, onValueChange, status, onStop, disabled, placeholder, quickActions, defaultQuickActionsOpen, hasMessages, keepOnSend, restoreOnError, hasAttachments, onFiles, accept, maxFiles, maxFileSize, onFilesRejected, dropLabel, history, locale, className }: ComposerProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `children` | 是 | `ReactNode` |  |
| `onSend` | 是 | `((text: string, quickAction?: ChatInputBarQuickAction) => void) \| ((text: string, quickAction?: ChatInputBarQuickAction) => Promise<unknown>)` | Called with the trimmed text and the quick action picked for it, if any. The text is empty only for an attachment-only send (see hasAttachments). Return a promise to have the message put back when it rejects (see restoreOnError). |
| `value` | 否 | `string \| undefined` | Controlled draft; omit to let the composer keep it. |
| `onValueChange` | 否 | `((value: string) => void) \| undefined` |  |
| `status` | 否 | `ComposerStatus \| undefined` | "running" turns send into stop. |
| `onStop` | 否 | `(() => void) \| undefined` |  |
| `disabled` | 否 | `boolean \| undefined` |  |
| `placeholder` | 否 | `string \| undefined` |  |
| `quickActions` | 否 | `ChatInputBarQuickAction[] \| undefined` | Cards that fan out above the input on an empty conversation, as in ChatInputBar. |
| `defaultQuickActionsOpen` | 否 | `boolean \| undefined` | Set false to start with a compact toolbar. The toggle can still open the cards. |
| `hasMessages` | 否 | `boolean \| undefined` | Folds the quick-action cards once the conversation has messages. |
| `keepOnSend` | 否 | `boolean \| undefined` | Keep the draft after sending, e.g. until the host confirms. |
| `restoreOnError` | 否 | `boolean \| undefined` | When onSend returns a promise that rejects, put the text and quick action back, but only for the latest send and only if nothing was edited since. The composer only puts the draft back: the error is rethrown and still surfaces as an unhandled rejection, so the host should show it. Defaults to true; false leaves the promise untouched. |
| `hasAttachments` | 否 | `boolean \| undefined` | The host has attachments ready, so send is allowed with an empty text, as in ChatInputBar. |
| `onFiles` | 否 | `((files: File[], source: ComposerFileSource) => void) \| undefined` | Files dropped on the composer, pasted into the field or picked through a `pickFiles` action. Turns those three on; the host uploads them and shows them in ComposerHeader. |
| `accept` | 否 | `string \| undefined` | Accepted files, in the input accept syntax: ".pdf,image/*". |
| `maxFiles` | 否 | `number \| undefined` | Most files taken from one drop, paste or pick; pass the room left, e.g. `5 - files.length`. |
| `maxFileSize` | 否 | `number \| undefined` | Largest file in bytes. |
| `onFilesRejected` | 否 | `((rejections: ComposerFileRejection[], source: ComposerFileSource) => void) \| undefined` | Files left out by accept, maxFileSize or maxFiles. |
| `dropLabel` | 否 | `string \| undefined` | Shown over the composer while files are dragged over it. |
| `history` | 否 | `string[] \| undefined` | Earlier messages, oldest first. ↑ on the first line and ↓ on the last walk through them; off when omitted. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ComposerAction (value)

```ts
({ label, icon, onClick, toggleQuickActions, pickFiles, active, showLabel }: ComposerActionProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `label` | 是 | `string` |  |
| `icon` | 否 | `ReactNode` |  |
| `onClick` | 否 | `(() => void) \| undefined` |  |
| `toggleQuickActions` | 否 | `boolean \| undefined` | Toggles the quick-action cards instead of calling onClick. |
| `pickFiles` | 否 | `boolean \| undefined` | Opens the file picker; picked files go to Composer onFiles. |
| `active` | 否 | `boolean \| undefined` |  |
| `showLabel` | 否 | `boolean \| undefined` | Shows the label next to the icon. |

## ComposerActionProps (type)

```ts
export type ComposerActionProps = {
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
  /** Toggles the quick-action cards instead of calling onClick. */
  toggleQuickActions?: boolean;
  /** Opens the file picker; picked files go to Composer onFiles. */
  pickFiles?: boolean;
  active?: boolean;
  /** Shows the label next to the icon. */
  showLabel?: boolean;
};
```

## ComposerFileRejection (type)

```ts
export type ComposerFileRejection = { file: File; reason: "type" | "size" | "count" };
```

## ComposerFileSource (type)

```ts
export type ComposerFileSource = "drop" | "paste" | "picker";
```

## ComposerHeader (value)

```ts
({ children, className }: { children: ReactNode; className?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `children` | 是 | `ReactNode` |  |
| `className` | 否 | `string \| undefined` |  |

## ComposerInput (value)

```ts
({ rows, maxRows, sendOnEnter, label, className }: ComposerInputProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `rows` | 否 | `number \| undefined` | Visible rows before the field grows. |
| `maxRows` | 否 | `number \| undefined` | Rows it grows to before scrolling. |
| `sendOnEnter` | 否 | `boolean \| undefined` | Enter sends and Shift+Enter breaks the line; off makes Enter a line break and ⌘/Ctrl+Enter sends. |
| `label` | 否 | `string \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ComposerInputProps (type)

```ts
export type ComposerInputProps = {
  /** Visible rows before the field grows. */
  rows?: number;
  /** Rows it grows to before scrolling. */
  maxRows?: number;
  /** Enter sends and Shift+Enter breaks the line; off makes Enter a line break and ⌘/Ctrl+Enter sends. */
  sendOnEnter?: boolean;
  label?: string;
  className?: string;
};
```

## ComposerModelMenu (value)

```ts
({ models, model, onModelChange, label }: ComposerModelMenuProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `models` | 是 | `ComposerModel[]` |  |
| `model` | 否 | `string \| undefined` |  |
| `onModelChange` | 否 | `((id: string) => void) \| undefined` |  |
| `label` | 否 | `string \| undefined` |  |

## ComposerModelMenuProps (type)

```ts
export type ComposerModelMenuProps = {
  models: ComposerModel[];
  model?: string;
  onModelChange?: (id: string) => void;
  label?: string;
};
```

## ComposerProps (type)

```ts
export type ComposerProps = {
  children: ReactNode;
  /**
   * Called with the trimmed text and the quick action picked for it, if any. The text is empty only for an
   * attachment-only send (see hasAttachments). Return a promise to have the message put back when it rejects
   * (see restoreOnError).
   */
  onSend: ((text: string, quickAction?: ChatInputBarQuickAction) => void) | ((text: string, quickAction?: ChatInputBarQuickAction) => Promise<unknown>);
  /** Controlled draft; omit to let the composer keep it. */
  value?: string;
  onValueChange?: (value: string) => void;
  /** "running" turns send into stop. */
  status?: ComposerStatus;
  onStop?: () => void;
  disabled?: boolean;
  placeholder?: string;
  /** Cards that fan out above the input on an empty conversation, as in ChatInputBar. */
  quickActions?: ChatInputBarQuickAction[];
  /** Set false to start with a compact toolbar. The toggle can still open the cards. */
  defaultQuickActionsOpen?: boolean;
  /** Folds the quick-action cards once the conversation has messages. */
  hasMessages?: boolean;
  /** Keep the draft after sending, e.g. until the host confirms. */
  keepOnSend?: boolean;
  /**
   * When onSend returns a promise that rejects, put the text and quick action back, but only for the latest
   * send and only if nothing was edited since. The composer only puts the draft back: the error is rethrown and
   * still surfaces as an unhandled rejection, so the host should show it. Defaults to true; false leaves the
   * promise untouched.
   */
  restoreOnError?: boolean;
  /** The host has attachments ready, so send is allowed with an empty text, as in ChatInputBar. */
  hasAttachments?: boolean;
  /**
   * Files dropped on the composer, pasted into the field or picked through a `pickFiles` action. Turns those
   * three on; the host uploads them and shows them in ComposerHeader.
   */
  onFiles?: (files: File[], source: ComposerFileSource) => void;
  /** Accepted files, in the input accept syntax: ".pdf,image/*". */
  accept?: string;
  /** Most files taken from one drop, paste or pick; pass the room left, e.g. `5 - files.length`. */
  maxFiles?: number;
  /** Largest file in bytes. */
  maxFileSize?: number;
  /** Files left out by accept, maxFileSize or maxFiles. */
  onFilesRejected?: (rejections: ComposerFileRejection[], source: ComposerFileSource) => void;
  /** Shown over the composer while files are dragged over it. */
  dropLabel?: string;
  /** Earlier messages, oldest first. ↑ on the first line and ↓ on the last walk through them; off when omitted. */
  history?: string[];
  locale?: AgentLocale;
  className?: string;
};
```

## ComposerSend (value)

```ts
({ label, stopLabel, stoppingLabel }: { label?: string; stopLabel?: string; stoppingLabel?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `label` | 否 | `string \| undefined` |  |
| `stopLabel` | 否 | `string \| undefined` |  |
| `stoppingLabel` | 否 | `string \| undefined` |  |

## ComposerToolbar (value)

```ts
({ children, className }: { children: ReactNode; className?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `children` | 是 | `ReactNode` |  |
| `className` | 否 | `string \| undefined` |  |

## 选型

- 要改输入框布局（工具栏位置、额外按钮、头部放附件和排队）→ `Composer` 及其部件
- 要拖拽、粘贴截图或选文件当附件 → `Composer` 传 `onFiles`（限制用 `accept` / `maxFiles` / `maxFileSize`，被拒的走 `onFilesRejected`），选文件按钮用 `<ComposerAction pickFiles />`；上传和附件列表由宿主管，有附件时传 `hasAttachments` 允许空正文发送
- 要 ↑/↓ 翻发过的消息 → 传 `history`；`onSend` 返回 Promise 时，失败会把内容放回输入框（只放回最近一次、且之后没编辑过的发送；组件只负责放回草稿，错误照常抛出，宿主仍应自行展示；`restoreOnError={false}` 关闭）

不要用：
- 默认布局就够 → `ChatInputBar`
