# computer-use

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/computer-use.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ComputerField (type)

```ts
export type ComputerField = { id: string; label: string; value: string; action: string };
```

## ComputerUse (value)

```ts
({ title, location, model, children, cursor, failed, fields, current, manual, onManualChange, onChange, locale, className }: ComputerUseProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `location` | 是 | `string` |  |
| `model` | 否 | `ReactNode` |  |
| `children` | 否 | `ReactNode` |  |
| `cursor` | 否 | `{ x: number; y: number; click?: number; } \| undefined` |  |
| `failed` | 否 | `boolean \| undefined` |  |
| `fields` | 是 | `ComputerField[]` |  |
| `current` | 是 | `number` | Index of the current target. Pass fields.length when finished. |
| `manual` | 是 | `boolean` |  |
| `onManualChange` | 是 | `(manual: boolean) => void` |  |
| `onChange` | 是 | `(field: string, value: string) => void` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ComputerUseProps (type)

```ts
export type ComputerUseProps = {
  title: string;
  location: string;
  model?: ReactNode;
  children?: ReactNode;
  cursor?: { x: number; y: number; click?: number };
  failed?: boolean;
  fields: ComputerField[];
  /** Index of the current target. Pass fields.length when finished. */
  current: number;
  manual: boolean;
  onManualChange: (manual: boolean) => void;
  onChange: (field: string, value: string) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 观察助手逐项填写表单，随时接管修改，再交还助手继续。演示不会打开外部网站。
- 用 `current` 标出当前目标。接管后暂停自动操作并允许人工编辑，交还时沿用已填内容。
- 可用 `children` 自定义浏览器内容，`cursor` 按窗口百分比定位。自定义页面由宿主管理输入、暂停与恢复，`failed` 标识操作停止。
