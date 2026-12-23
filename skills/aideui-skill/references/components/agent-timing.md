# agent-timing

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-timing.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentTiming (value)

```ts
({ title, lanes, handoffs, now, duration, locale, motion, className }: AgentTimingProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `lanes` | 是 | `TimingLane[]` |  |
| `handoffs` | 是 | `TimingHandoff[]` |  |
| `now` | 是 | `number` |  |
| `duration` | 是 | `number` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentTimingProps (type)

```ts
export type AgentTimingProps = {
  title: ReactNode;
  lanes: TimingLane[];
  handoffs: TimingHandoff[];
  now: number;
  duration: number;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## TimingHandoff (type)

```ts
export type TimingHandoff = { id: string; from: string; to: string; at: number; label?: string };
```

## TimingLane (type)

```ts
export type TimingLane = {
  id: string;
  name: string;
  person?: boolean;
  intervals: { id: string; start: number; end?: number; kind: "thinking" | "tool" | "waiting"; label: string; detail?: string }[];
};
```

## 选型

- 用 `AgentTiming` 对照多个智能体的活动时间和交接时刻。所有时间使用毫秒，每条泳道按顺序提供不重叠的时间段。
- now 控制已展示的波形与交接。悬停或聚焦时间段可查看当前累计时长，Esc 关闭详情。
- 用 Tab 进入图表，左右键切换同一泳道的步骤，上下键跳到相邻泳道中开始时间最接近的步骤。Home 和 End 分别跳到本行首尾。
