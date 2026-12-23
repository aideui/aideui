# agent-island

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-island.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentIsland (value)

```ts
({ name, label, motion, steps, status, elapsed, progress, summary, open, defaultOpen, onOpenChange, onPauseChange, onStop, locale, className }: AgentIslandProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `name` | 是 | `string` |  |
| `label` | 否 | `string \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `steps` | 是 | `{ id: string; label: string; detail?: string; icon?: ReactNode; }[]` |  |
| `status` | 否 | `"error" \| "done" \| "stopped" \| "working" \| "paused" \| undefined` |  |
| `elapsed` | 否 | `number \| undefined` |  |
| `progress` | 否 | `number \| undefined` |  |
| `summary` | 否 | `string \| undefined` |  |
| `open` | 否 | `boolean \| undefined` |  |
| `defaultOpen` | 否 | `boolean \| undefined` |  |
| `onOpenChange` | 否 | `((open: boolean) => void) \| undefined` |  |
| `onPauseChange` | 否 | `((paused: boolean) => void) \| undefined` |  |
| `onStop` | 否 | `(() => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentIslandProps (type)

```ts
export type AgentIslandProps = {
  name: string;
  label?: string;
  motion?: MotionPreference;
  steps: { id: string; label: string; detail?: string; icon?: ReactNode }[];
  status?: "working" | "paused" | "done" | "stopped" | "error";
  elapsed?: number;
  progress?: number;
  summary?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onPauseChange?: (paused: boolean) => void;
  onStop?: () => void;
  locale?: AgentLocale;
  className?: string;
};
```
