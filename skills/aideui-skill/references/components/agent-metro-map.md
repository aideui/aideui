# agent-metro-map

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-metro-map.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentMetroMap (value)

```ts
({ title, stops: rawStops, lines: rawLines, onDecision, locale, motion, className }: AgentMetroMapProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `stops` | 是 | `MetroStop[]` |  |
| `lines` | 是 | `MetroLine[]` |  |
| `onDecision` | 否 | `((stop: MetroStop, approved: boolean) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentMetroMapProps (type)

```ts
export type AgentMetroMapProps = {
  title: ReactNode;
  stops: MetroStop[];
  lines: MetroLine[];
  onDecision?: (stop: MetroStop, approved: boolean) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## MetroLine (type)

```ts
export type MetroLine = {
  id: string;
  label: string;
  model?: string;
  stops: string[];
  running?: boolean;
  /** Current stop ID. Without it a running line advances automatically. */
  at?: string;
  idle?: boolean;
};
```

## MetroStop (type)

```ts
export type MetroStop = {
  id: string;
  label: string;
  x: number;
  y: number;
  below?: boolean;
  detail?: string;
  side?: "left" | "right" | "above-left" | "above-right";
  status?: "waiting" | "approved" | "rejected";
};
```

## 选型

- 用 `AgentMetroMap` 展示智能体交接。站点坐标按百分比传入，线路按先后顺序引用站点 id，多个线路共享的站点代表交接。
- `running` 控制列车动画。待审批站点通过 `onDecision` 通知宿主，审批结果以宿主返回的状态为准。
- 用 `at` 指定线路当前所在的站点。不同线路交接时复用同一个站点编号，便于在站点详情中核对各条线路的进度。
