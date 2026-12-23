# permission-request

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/permission-request.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## PermissionDuration (type)

```ts
export type PermissionDuration = "once" | "hour" | "always";
```

## PermissionOutcome (type)

```ts
export type PermissionOutcome = { state: "pending" | "denied" | "revoked" | "expired" }
  | { state: "allowed"; duration: "once" | "always" }
  | { state: "allowed"; duration: "hour"; expiresAt: number };
```

按使用方式选择一组参数。每组只列出该分支声明的字段。

### `分支 1`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `state` | 必填 | `"pending" \| "denied" \| "expired" \| "revoked"` |  |

### `分支 2（duration）`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `state` | 必填 | `"allowed"` |  |
| `duration` | 必填 | `"once" \| "always"` |  |

### `分支 3（duration、expiresAt）`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `state` | 必填 | `"allowed"` |  |
| `duration` | 必填 | `"hour"` |  |
| `expiresAt` | 必填 | `number` |  |

## PermissionRequest (value)

```ts
({ requester, action, reason, effect, riskLabel, preview, onRequestAgain, outcome, onAllow, onDeny, onRevoke, busy, locale, className }: PermissionRequestProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `requester` | 是 | `string` |  |
| `action` | 是 | `string` |  |
| `reason` | 是 | `string` |  |
| `effect` | 是 | `string` |  |
| `riskLabel` | 否 | `string \| undefined` |  |
| `preview` | 否 | `{ label: string; total?: number; items: { label: string; detail?: string; }[]; } \| undefined` |  |
| `onRequestAgain` | 否 | `(() => void) \| undefined` | Return to a fresh pending request. Does not grant access. |
| `outcome` | 是 | `PermissionOutcome` | The host owns the decision, access checks and expiry. Hourly grants use a Unix timestamp in milliseconds. |
| `onAllow` | 是 | `(duration: PermissionDuration) => void` |  |
| `onDeny` | 是 | `() => void` |  |
| `onRevoke` | 是 | `() => void` |  |
| `busy` | 否 | `boolean \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## PermissionRequestProps (type)

```ts
export type PermissionRequestProps = {
  requester: string;
  action: string;
  reason: string;
  effect: string;
  riskLabel?: string;
  preview?: {
    label: string;
    total?: number;
    items: { label: string; detail?: string }[];
  };
  /** Return to a fresh pending request. Does not grant access. */
  onRequestAgain?: () => void;
  /** The host owns the decision, access checks and expiry. Hourly grants use a Unix timestamp in milliseconds. */
  outcome: PermissionOutcome;
  onAllow: (duration: PermissionDuration) => void;
  onDeny: () => void;
  onRevoke: () => void;
  busy?: boolean;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 需要针对一项具体操作选择有效期时，使用 `PermissionRequest`。每次新请求使用不同的 `key`，默认仅允许一次。
- 服务端负责授权、到期和撤销。将已确认的结果传入 `outcome`，小时授权使用毫秒时间戳 `expiresAt`。等待响应时传入 `busy`。
- 通过 preview 提供受影响对象的总数、名称及补充信息。riskLabel 来自宿主。重新请求只返回选择界面，不能据此授权。
