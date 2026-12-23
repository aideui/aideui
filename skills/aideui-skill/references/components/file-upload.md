# file-upload

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/forms/file-upload.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## FileCard (value)

```ts
({ file, onRemove, onRetry, locale, color, className, }: { file: FileItem; locale?: "zh" | "en"; color?: FileUploadColor; onRemove?: (id: string) => void; onRetry?: (id: string) => void; className?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `file` | 是 | `FileItem` |  |
| `locale` | 否 | `"zh" \| "en" \| undefined` |  |
| `color` | 否 | `AccentColor \| undefined` |  |
| `onRemove` | 否 | `((id: string) => void) \| undefined` |  |
| `onRetry` | 否 | `((id: string) => void) \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## FileItem (type)

```ts
export interface FileItem {
  id: string;
  name: string;
  size: string;
  state?: FileState;
  /** Upload progress supplied by the caller, from 0 to 100. */
  progress?: number;
  uploadedBytes?: number;
  totalBytes?: number;
  /** Estimated seconds remaining, supplied by the transfer service. */
  remainingSeconds?: number;
  errorMessage?: string;
  /** Hide Retry for permanent failures in the dropzone, such as rejected files. */
  retryable?: boolean;
}
```

## FileState (type)

```ts
export type FileState = "uploaded" | "success" | "uploading" | "error";
```

## FileTypeIcon (value)

```ts
({ fileName, dim, className }: { fileName: string; dim?: boolean; className?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `fileName` | 是 | `string` |  |
| `dim` | 否 | `boolean \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## FileUpload (value)

```ts
({ files, dropzone, previewCount, accept, maxSize, hint, emptyAction, onClear, label, buttonLabel, locale, color, onUpload, onRemove, onRetry, className, }: { files?: FileItem[]; dropzone?: boolean; previewCount?: number; accept?: string[]; maxSize?: number; hint?: string; emptyAction?: ReactNode; onClear?: () => void; label?: string; buttonLabel?: string; locale?: "zh" | "en"; color?: FileUploadColor; onUpload?: (files: FileList) => void; onRemove?: (id: string) => void; onRetry?: (id: string) => void; className?: string; }) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `files` | 否 | `FileItem[] \| undefined` |  |
| `dropzone` | 否 | `boolean \| undefined` | Show a full-width drag target with a fan of file icons. |
| `previewCount` | 否 | `number \| undefined` | Preview a drag without sending any files. Actual drag events take precedence. |
| `accept` | 否 | `string[] \| undefined` | Allowed extensions in dropzone mode, for example [".pdf", ".png"]. |
| `maxSize` | 否 | `number \| undefined` | Per-file byte limit for the dropzone. |
| `hint` | 否 | `string \| undefined` |  |
| `emptyAction` | 否 | `ReactNode` |  |
| `onClear` | 否 | `(() => void) \| undefined` |  |
| `label` | 否 | `string \| undefined` |  |
| `buttonLabel` | 否 | `string \| undefined` |  |
| `locale` | 否 | `"zh" \| "en" \| undefined` |  |
| `color` | 否 | `AccentColor \| undefined` |  |
| `onUpload` | 否 | `((files: FileList) => void) \| undefined` |  |
| `onRemove` | 否 | `((id: string) => void) \| undefined` |  |
| `onRetry` | 否 | `((id: string) => void) \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## FileUploadColor (type)

```ts
export type FileUploadColor = AccentColor;
```
