# tool-call-lens

自动生成；请勿编辑 API 部分。来源：`core/src/internal/tool-call-lens.ts`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## LensCall (type)

```ts
export type LensCall = {
  id: string;
  /** Epoch milliseconds. */
  at: number;
  latencyMs: number;
  status: "ok" | "slow" | "error";
  tool: string;
};
```

## LensPeriod (type)

```ts
export type LensPeriod = "24h" | "7d" | "30d";
```

## ToolCallLens (value)

```ts
({ calls, end, title, agent, defaultPeriod, motion, locale, className }: ToolCallLensProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `calls` | 是 | `readonly LensCall[]` | Calls include the prior period when a comparison is desired. |
| `end` | 是 | `number` | Exclusive end of the displayed interval in UTC epoch milliseconds. |
| `title` | 否 | `ReactNode` |  |
| `agent` | 否 | `string \| undefined` |  |
| `defaultPeriod` | 否 | `LensPeriod \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ToolCallLensProps (type)

```ts
export type ToolCallLensProps = {
  /** Calls include the prior period when a comparison is desired. */
  calls: readonly LensCall[];
  /** Exclusive end of the displayed interval in UTC epoch milliseconds. */
  end: number;
  title?: ReactNode;
  agent?: string;
  defaultPeriod?: LensPeriod;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 用 `ToolCallLens` 查看工具调用的延迟分布。p95 表示至少 95% 的调用能在该时长内完成。要追查单次请求和响应，可用 `ToolCallsNetwork`。
- `at` 和 `end` 使用 UTC 毫秒时间戳，统计包含起点、排除终点。传入前一周期的记录即可比较 p95。由业务方标记正常、慢调用和错误。
- 在图上拖选或聚焦后按 Enter 选择时间段。用方向键移动，Shift 加方向键调整范围，Esc 清除。点选结果类型可单独统计，再点一次恢复全部。
