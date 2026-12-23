# agent-time-split

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-time-split.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentTimeSplit (value)

```ts
({ title, minutes, slices, ticks, live, icon, formatDuration, href, onOpen, locale, motion, className }: AgentTimeSplitProps) => JSX.Element
```

按使用方式选择一组参数。每组只列出该分支声明的字段。

### `分支 1`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `title` | 必填 | `ReactNode` |  |
| `ticks` | 选填 | `number \| undefined` | Number of marks in the strip, constrained to 12–160. |
| `live` | 选填 | `boolean \| undefined` |  |
| `icon` | 选填 | `ReactNode` |  |
| `formatDuration` | 选填 | `((ms: number) => string) \| undefined` |  |
| `href` | 选填 | `string \| undefined` | Navigation destination. Takes precedence over onOpen. |
| `onOpen` | 选填 | `(() => void) \| undefined` |  |
| `locale` | 选填 | `AgentLocale \| undefined` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |
| `minutes` | 必填 | `{ working: number; tools: number; waiting: number; idle: number; }` |  |
| `slices` | 不传 | `never` |  |

### `分支 2`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `title` | 必填 | `ReactNode` |  |
| `ticks` | 选填 | `number \| undefined` | Number of marks in the strip, constrained to 12–160. |
| `live` | 选填 | `boolean \| undefined` |  |
| `icon` | 选填 | `ReactNode` |  |
| `formatDuration` | 选填 | `((ms: number) => string) \| undefined` |  |
| `href` | 选填 | `string \| undefined` | Navigation destination. Takes precedence over onOpen. |
| `onOpen` | 选填 | `(() => void) \| undefined` |  |
| `locale` | 选填 | `AgentLocale \| undefined` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |
| `slices` | 必填 | `{ id: string; label: string; ms: number; color?: string; }[]` |  |
| `minutes` | 不传 | `never` |  |

## AgentTimeSplitProps (type)

```ts
export type AgentTimeSplitProps = {
  title: ReactNode;
  /** Number of marks in the strip, constrained to 12–160. */
  ticks?: number;
  live?: boolean;
  icon?: ReactNode;
  formatDuration?: (ms: number) => string;
  /** Navigation destination. Takes precedence over onOpen. */
  href?: string;
  onOpen?: () => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
} & (
  | { minutes: { working: number; tools: number; waiting: number; idle: number }; slices?: never }
  | { slices: { id: string; label: string; ms: number; color?: string }[]; minutes?: never }
);
```

按使用方式选择一组参数。每组只列出该分支声明的字段。

### `分支 1`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `title` | 必填 | `ReactNode` |  |
| `ticks` | 选填 | `number \| undefined` | Number of marks in the strip, constrained to 12–160. |
| `live` | 选填 | `boolean \| undefined` |  |
| `icon` | 选填 | `ReactNode` |  |
| `formatDuration` | 选填 | `((ms: number) => string) \| undefined` |  |
| `href` | 选填 | `string \| undefined` | Navigation destination. Takes precedence over onOpen. |
| `onOpen` | 选填 | `(() => void) \| undefined` |  |
| `locale` | 选填 | `AgentLocale \| undefined` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |
| `minutes` | 必填 | `{ working: number; tools: number; waiting: number; idle: number; }` |  |
| `slices` | 不传 | `never` |  |

### `分支 2`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `title` | 必填 | `ReactNode` |  |
| `ticks` | 选填 | `number \| undefined` | Number of marks in the strip, constrained to 12–160. |
| `live` | 选填 | `boolean \| undefined` |  |
| `icon` | 选填 | `ReactNode` |  |
| `formatDuration` | 选填 | `((ms: number) => string) \| undefined` |  |
| `href` | 选填 | `string \| undefined` | Navigation destination. Takes precedence over onOpen. |
| `onOpen` | 选填 | `(() => void) \| undefined` |  |
| `locale` | 选填 | `AgentLocale \| undefined` |  |
| `motion` | 选填 | `MotionPreference \| undefined` |  |
| `className` | 选填 | `string \| undefined` |  |
| `slices` | 必填 | `{ id: string; label: string; ms: number; color?: string; }[]` |  |
| `minutes` | 不传 | `never` |  |

## 选型

- 用 `AgentTimeSplit` 查看一天或一周里工作、工具调用、等待确认和空闲各占多久。
- 传入同一统计周期内互不重叠的分钟数。刻度按比例取整，短时段的准确时长可看下方数字。
- 用 `href` 或 `onOpen` 打开运行明细。需要比较每一步的实际耗时与计划时，用 `PlanVsActual`。
- 自定义分类可改用 slices 数组，每项包含 id、label 和毫秒数 ms。ticks 控制刻度数，范围为 12 到 160。live 会突出工作段的最后一格。
