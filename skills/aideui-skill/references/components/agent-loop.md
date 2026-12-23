# agent-loop

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-loop.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentLoop (value)

```ts
({ title, subtitle, actions, stages, visits, returns, artifacts, onInspect, complete, locale, motion, className }: AgentLoopProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `subtitle` | 否 | `string \| undefined` |  |
| `actions` | 否 | `ReactNode` |  |
| `stages` | 是 | `{ id: string; name: string; icon?: ReactNode; model?: string; tools?: string[]; }[]` |  |
| `visits` | 是 | `LoopVisit[]` | Ordered visits through the current stage, including repeated visits. |
| `returns` | 是 | `{ from: string; to: string; reason: string; }[]` |  |
| `artifacts` | 是 | `{ id: string; name: string; stageId: string; preview: ReactNode; detail: string; status?: "pending" \| "pass" \| "fail"; kind?: string; icon?: ReactNode; }[]` |  |
| `onInspect` | 否 | `((opened: boolean) => void) \| undefined` |  |
| `complete` | 否 | `boolean \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentLoopProps (type)

```ts
export type AgentLoopProps = {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  stages: { id: string; name: string; icon?: ReactNode; model?: string; tools?: string[] }[];
  /** Ordered visits through the current stage, including repeated visits. */
  visits: LoopVisit[];
  returns: { from: string; to: string; reason: string }[];
  artifacts: { id: string; name: string; stageId: string; preview: ReactNode; detail: string; status?: "pending" | "pass" | "fail"; kind?: string; icon?: ReactNode }[];
  onInspect?: (opened: boolean) => void;
  complete?: boolean;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## LoopVisit (type)

```ts
export type LoopVisit = {
  stageId: string;
  task: string;
  tokens: number;
  seconds: number;
  /** Fraction of this visit completed, from zero to one. */
  progress?: number;
};
```

## 选型

- 查看每轮返工的原因和耗时，逐项核对构建日志、页面截图与检查结果。
- 按执行顺序传入 visits，重复进入同一阶段也要保留。用 returns 关联退回原因和目标阶段。交付物缩略图使用非交互内容。
