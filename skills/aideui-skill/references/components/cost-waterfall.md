# cost-waterfall

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/cost-waterfall.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## CostStep (type)

```ts
export type CostStep = {
  id: string;
  name: string;
  kind: "model" | "tool" | "agent";
  cost: number;
  input: number;
  output: number;
  duration: number;
  running?: boolean;
  model?: string;
  request?: string;
  response?: string;
  error?: string;
  children?: CostStep[];
};
```

## CostWaterfall (value)

```ts
({ title, task, steps, order, defaultCollapsed, defaultOpenId, maxHeight, mode, onModeChange, locale, className, motion }: CostWaterfallProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `steps` | 是 | `CostStep[]` |  |
| `task` | 否 | `string \| undefined` |  |
| `order` | 否 | `"rank" \| "run" \| undefined` |  |
| `defaultCollapsed` | 否 | `string[] \| undefined` |  |
| `defaultOpenId` | 否 | `string \| undefined` |  |
| `maxHeight` | 否 | `number \| undefined` |  |
| `mode` | 否 | `"tokens" \| "cost" \| undefined` |  |
| `onModeChange` | 否 | `((mode: "cost" \| "tokens") => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |

## CostWaterfallProps (type)

```ts
export type CostWaterfallProps = {
  title: ReactNode;
  steps: CostStep[];
  task?: string;
  order?: "rank" | "run";
  defaultCollapsed?: string[];
  defaultOpenId?: string;
  maxHeight?: number;
  mode?: "cost" | "tokens";
  onModeChange?: (mode: "cost" | "tokens") => void;
  locale?: AgentLocale;
  className?: string;
  motion?: MotionPreference;
};
```

## 选型

- 用 `CostWaterfall` 按费用或 Token 用量排序。`cost` 以美元为单位，`duration` 为毫秒。父项包含子项费用与用量，避免重复统计。
- 运行时更新 steps，完成后允许折叠子调用。长记录在卡片内滚动。
- 设置 `order="run"` 按执行顺序累计展示，负费用会使累计值回退。方向键浏览步骤或展开子任务，回车查看请求与结果，Esc 关闭详情。
