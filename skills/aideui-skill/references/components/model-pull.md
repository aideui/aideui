# model-pull

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/model-pull.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ModelLayer (type)

```ts
export type ModelLayer = { id: string; name: string; part?: string; icon?: ReactNode; size: number; received: number };
```

## ModelPull (value)

```ts
({ icon, verifiedLayers, loadPercent, motion, title, layers, stage, bytesPerSecond, error, onRun, onRetry, locale, className }: ModelPullProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `icon` | 否 | `ReactNode` |  |
| `verifiedLayers` | 否 | `number \| undefined` |  |
| `loadPercent` | 否 | `number \| undefined` |  |
| `motion` | 否 | `"auto" \| "none" \| undefined` |  |
| `layers` | 是 | `ModelLayer[]` |  |
| `stage` | 是 | `"idle" \| "failed" \| "ready" \| "pull" \| "verify" \| "load"` |  |
| `bytesPerSecond` | 否 | `number \| undefined` |  |
| `error` | 否 | `string \| undefined` |  |
| `onRun` | 否 | `(() => void) \| undefined` |  |
| `onRetry` | 否 | `(() => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ModelPullProps (type)

```ts
export type ModelPullProps = {
  title: ReactNode;
  icon?: ReactNode;
  verifiedLayers?: number;
  loadPercent?: number;
  motion?: "none" | "auto";
  layers: ModelLayer[];
  stage: "idle" | "pull" | "verify" | "load" | "ready" | "failed";
  bytesPerSecond?: number;
  error?: string;
  onRun?: () => void;
  onRetry?: () => void;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- `ModelPull` 由宿主提供下载阶段和每层已接收字节数，速度单位为字节每秒。计算总进度时按字节计权。
- 失败时调用 onRetry，就绪时调用 onRun。组件只展示进度和操作入口，不访问网络或执行模型。
