# stepper-form

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/stepper-form.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## StepperForm (value)

```ts
({ steps, onComplete, success, locale, motion: preference, className }: StepperFormProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `steps` | 是 | `readonly { id: string; label: string; title: string; description?: string; content: ReactNode \| ((edit: (id: string) => void) => ReactNode); validate?: () => string \| undefined; }[]` |  |
| `onComplete` | 是 | `() => void` |  |
| `success` | 是 | `ReactNode` |  |
| `locale` | 否 | `"zh" \| "en" \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## StepperFormProps (type)

```ts
export interface StepperFormProps {
  steps: readonly {
    id: string;
    label: string;
    title: string;
    description?: string;
    content: ReactNode | ((edit: (id: string) => void) => ReactNode);
    /** Return an inline error to stay on this step. */
    validate?: () => string | undefined;
  }[];
  onComplete: () => void;
  success: ReactNode;
  locale?: "zh" | "en";
  motion?: MotionPreference;
  className?: string;
}
```
