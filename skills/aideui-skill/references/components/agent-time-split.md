# agent-time-split

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-time-split.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentTimeSplit (value)

```ts
({ title, minutes, href, onOpen, locale, motion, className }: AgentTimeSplitProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `minutes` | 是 | `{ working: number; tools: number; waiting: number; idle: number; }` | Non-negative minutes in each activity. |
| `href` | 否 | `string \| undefined` | Navigation destination. Takes precedence over onOpen. |
| `onOpen` | 否 | `(() => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentTimeSplitProps (type)

```ts
export type AgentTimeSplitProps = {
  title: ReactNode;
  /** Non-negative minutes in each activity. */
  minutes: { working: number; tools: number; waiting: number; idle: number };
  /** Navigation destination. Takes precedence over onOpen. */
  href?: string;
  onOpen?: () => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## 选型

- 用 `AgentTimeSplit` 查看一天或一周里工作、工具调用、等待确认和空闲各占多久。
- 传入同一统计周期内互不重叠的分钟数。刻度按比例取整，短时段的准确时长可看下方数字。
- 用 `href` 或 `onOpen` 打开运行明细。需要比较每一步的实际耗时与计划时，用 `PlanVsActual`。
