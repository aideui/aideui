# run-window

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/run-window.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## RunInterval (type)

```ts
export type RunInterval = { start: number; end: number };
```

## RunWindow (value)

```ts
({ title, label, range, value, step, now, onChange, href, locale, motion, className }: RunWindowProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `label` | 是 | `string` |  |
| `range` | 是 | `RunInterval` | Minute offsets, within one day. |
| `value` | 是 | `RunInterval` |  |
| `step` | 否 | `number \| undefined` |  |
| `now` | 否 | `number \| undefined` |  |
| `onChange` | 是 | `(interval: RunInterval) => void` |  |
| `href` | 否 | `string \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## RunWindowProps (type)

```ts
export type RunWindowProps = {
  title: ReactNode;
  label: string;
  /** Minute offsets, within one day. */
  range: RunInterval;
  value: RunInterval;
  step?: number;
  now?: number;
  onChange: (interval: RunInterval) => void;
  href?: string;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## 选型

- 用 `RunWindow` 设置一天内单个任务允许运行的时段。所有时间都按从零点起算的分钟数传入。
- `range` 指定可选区间，`step` 从区间起点开始对齐。中间手柄移动整个时段，左右手柄分别调整开始和结束时间。
- 可用左右键按步长移动，Home 和 End 到达边界，拖动途中按 Esc 取消。
- 传入 `now` 显示当前时刻、窗口内已过的比例及距开始时间或运行状态。时间由调用方更新，`href` 可链接到任务详情。
- 上下键也可按步长调整。窄屏、短时段或靠近边界时，起止时间合并居中显示，底部仍保留任务名和时长。
