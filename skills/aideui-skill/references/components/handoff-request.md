# handoff-request

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/handoff-request.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## HandoffAgent (type)

```ts
export type HandoffAgent = {
  id: string;
  name: string;
  logo?: ReactNode;
  color?: string;
};
```

## HandoffRequest (value)

```ts
(props: HandoffRequestProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `customer` | 是 | `string` |  |
| `topic` | 否 | `string \| undefined` |  |
| `icon` | 否 | `ReactNode` |  |
| `ticket` | 否 | `string \| number \| undefined` |  |
| `channel` | 否 | `string \| undefined` |  |
| `channelIcon` | 否 | `ReactNode` |  |
| `waitingSince` | 否 | `number \| Date \| undefined` | Escalation time as a Date or Unix timestamp in milliseconds. |
| `previewAt` | 否 | `number \| undefined` | Freeze elapsed time at this Unix timestamp (milliseconds) for static previews. |
| `agents` | 否 | `HandoffAgent[] \| undefined` |  |
| `taken` | 否 | `boolean \| undefined` |  |
| `defaultTaken` | 否 | `boolean \| undefined` |  |
| `onTakeOver` | 否 | `(() => void \| Promise<void>) \| undefined` |  |
| `onHandBack` | 否 | `(() => void \| Promise<void>) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## HandoffRequestProps (type)

```ts
export type HandoffRequestProps = {
  customer: string;
  topic?: string;
  icon?: ReactNode;
  ticket?: string | number;
  channel?: string;
  channelIcon?: ReactNode;
  /** Escalation time as a Date or Unix timestamp in milliseconds. */
  waitingSince?: number | Date;
  /** Freeze elapsed time at this Unix timestamp (milliseconds) for static previews. */
  previewAt?: number;
  agents?: HandoffAgent[];
  taken?: boolean;
  defaultTaken?: boolean;
  onTakeOver?: () => void | Promise<void>;
  onHandBack?: () => void | Promise<void>;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 客户需要人工协助时，在收件箱或对话上方展示等待时长、渠道和参与过的助手。助手之间的任务移交使用 `AgentHandoff`。
- 将请求人工协助的时间传给 `waitingSince`。在 `onTakeOver` 与 `onHandBack` 中返回分配或释放会话的 Promise，等待期间按钮会锁定，失败后可以重试。
- 由服务端决定当前归属时传入 `taken`，请求完成后同步归属。切换工单时更新 `ticket` 和等待时间。
