# petri-net

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/petri-net.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## PetriNet (value)

```ts
({ title, places, steps, paused, intervalMs, onPauseChange, onReset, onFire, locale, className }: PetriNetProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `places` | 是 | `PetriPlace[]` |  |
| `steps` | 是 | `PetriStep[]` |  |
| `paused` | 是 | `boolean` |  |
| `intervalMs` | 否 | `number \| undefined` |  |
| `onPauseChange` | 是 | `(value: boolean) => void` |  |
| `onReset` | 是 | `() => void` |  |
| `onFire` | 是 | `(step: PetriStep, next: PetriPlace[]) => void` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## PetriNetProps (type)

```ts
export type PetriNetProps = {
  title: ReactNode;
  places: PetriPlace[];
  steps: PetriStep[];
  paused: boolean;
  intervalMs?: number;
  onPauseChange: (value: boolean) => void;
  onReset: () => void;
  onFire: (step: PetriStep, next: PetriPlace[]) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## PetriPlace (type)

```ts
export type PetriPlace = Position & { tokens: number };
```

## PetriStep (type)

```ts
export type PetriStep = Position & { agent: string; inputs: string[]; outputs: string[]; human?: boolean; fired?: number };
```

## 选型

- 用 `PetriNet` 表达并行任务汇合。places 与 steps 通过行列定位，输入和输出通过位置 id 关联。重复输入需要相应数量的 Token。
- onFire 返回步骤及新标记，宿主更新 places。intervalMs 控制自动触发间隔，暂停时可手动触发。human 步骤只允许人工批准。
- 每步显示当前可用输入与所需总数。节点详情中可检查输入、产出和手动触发条件。窄屏可在图内横向滚动。
