# model-picker

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/model-picker.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ModelChoice (type)

```ts
export type ModelChoice = {
  id: string;
  name: string;
  description: string;
  /** Speed, quality and cost on a one-to-five scale. Omit for automatic routing. */
  ratings?: { speed: number; quality: number; cost: number };
  firstToken?: string;
  price?: string;
};
```

## ModelEffort (type)

```ts
export type ModelEffort = "low" | "medium" | "high";
```

## ModelPicker (value)

```ts
({ models, value, onChange, effort, onEffortChange, webSearch, onWebSearchChange, locale, className }: ModelPickerProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `models` | 是 | `ModelChoice[]` |  |
| `value` | 是 | `string` |  |
| `onChange` | 是 | `(id: string) => void` |  |
| `effort` | 否 | `ModelEffort \| null \| undefined` |  |
| `onEffortChange` | 否 | `((value: ModelEffort \| null) => void) \| undefined` |  |
| `webSearch` | 否 | `boolean \| undefined` |  |
| `onWebSearchChange` | 否 | `((enabled: boolean) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ModelPickerProps (type)

```ts
export type ModelPickerProps = {
  models: ModelChoice[];
  value: string;
  onChange: (id: string) => void;
  effort?: ModelEffort | null;
  onEffortChange?: (value: ModelEffort | null) => void;
  webSearch?: boolean;
  onWebSearchChange?: (enabled: boolean) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 比较速度、质量、成本和首个词元耗时，设置思考强度和联网搜索。
- 悬停或用方向键预览，点击或回车确认。评分范围为 1 到 5，自动路由可省略评分。仅需名称时使用 ComposerModelMenu。
