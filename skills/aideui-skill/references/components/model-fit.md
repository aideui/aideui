# model-fit

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/model-fit.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ModelFit (value)

```ts
({ title, deviceIcon, preview, total, available, models, quantizations, initialQuantization, onQuantizationChange, locale, className }: ModelFitProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `deviceIcon` | 否 | `ReactNode` |  |
| `preview` | 否 | `boolean \| undefined` |  |
| `total` | 是 | `number` |  |
| `available` | 是 | `number` |  |
| `models` | 是 | `ModelProfile[]` |  |
| `quantizations` | 是 | `string[]` |  |
| `initialQuantization` | 否 | `string \| undefined` |  |
| `onQuantizationChange` | 否 | `((value: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ModelFitProps (type)

```ts
export type ModelFitProps = {
  title: ReactNode;
  deviceIcon?: ReactNode;
  preview?: boolean;
  total: number;
  available: number;
  models: ModelProfile[];
  quantizations: string[];
  initialQuantization?: string;
  onQuantizationChange?: (value: string) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## ModelProfile (type)

```ts
export type ModelProfile = {
  id: string;
  name: string;
  icon?: ReactNode;
  parameters?: string;
  contextWindow?: string;
  /** Estimated total runtime memory in GB by quantization. */
  requirements: Partial<Record<string, number>>;
};
```

## 选型

- `ModelFit` 以 GB 比较可用内存 available 与各精度下的估算值 requirements。竖线表示可用容量，条长使用统一刻度，基准取总内存和首档最大估算值的 1.06 倍中的较大值。超出刻度时条形封顶，以数字为准。
- 缺失估算单独标注。该组件不读取设备信息，内存满足要求不保证硬件与运行时兼容。
