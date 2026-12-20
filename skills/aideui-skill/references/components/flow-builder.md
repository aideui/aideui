# flow-builder

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/flow-builder.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## BuilderPath (type)

```ts
export type BuilderPath = { name: string; steps: BuilderStep[] };
```

## BuilderStep (type)

```ts
export type BuilderStep = {
  id: string;
  title: string;
  detail?: string;
  branches?: [BuilderPath, BuilderPath];
};
```

## FlowBuilder (value)

```ts
({ title, trigger, steps, onChange, onTestStep, locale, className }: FlowBuilderProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `trigger` | 是 | `BuilderStep` |  |
| `steps` | 是 | `BuilderStep[]` |  |
| `onChange` | 否 | `((steps: BuilderStep[]) => void) \| undefined` |  |
| `onTestStep` | 否 | `((step: BuilderStep) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## FlowBuilderProps (type)

```ts
export type FlowBuilderProps = {
  title: string;
  trigger: BuilderStep;
  steps: BuilderStep[];
  onChange?: (steps: BuilderStep[]) => void;
  onTestStep?: (step: BuilderStep) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 在连线上插入操作或条件，命名两条路径并试运行选中分支。
- 每个步骤使用唯一编号。试运行只演示顺序，onTestStep 用于观察进度。
