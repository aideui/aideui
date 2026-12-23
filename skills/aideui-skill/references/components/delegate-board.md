# delegate-board

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/delegate-board.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## DelegateBoard (value)

```ts
({ tasks, agents, startMinute, onChange, motion, actions, locale, className }: DelegateBoardProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `tasks` | 是 | `DelegateTask[]` |  |
| `agents` | 是 | `{ id: string; name: string; model: string; perMinute: number; icon?: ReactNode; }[]` |  |
| `startMinute` | 是 | `number` | Minutes since midnight at the start of the queue. |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `actions` | 否 | `ReactNode` |  |
| `onChange` | 是 | `(tasks: DelegateTask[]) => void` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## DelegateBoardProps (type)

```ts
export type DelegateBoardProps = {
  tasks: DelegateTask[];
  agents: { id: string; name: string; model: string; perMinute: number; icon?: ReactNode }[];
  /** Minutes since midnight at the start of the queue. */
  startMinute: number;
  motion?: MotionPreference;
  actions?: ReactNode;
  onChange: (tasks: DelegateTask[]) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## DelegateTask (type)

```ts
export type DelegateTask = { id: string; name: string; minutes: number; agentId?: string; remainingMinutes?: number; tools?: ReactNode };
```

## 选型

- 拖动或点击分派任务，预览忙碌时间和队列费用。
- 开启自动分派后，新任务依次交给最早空闲的助手。用受控列表接收分派结果。
