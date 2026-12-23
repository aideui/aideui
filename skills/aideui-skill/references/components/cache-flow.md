# cache-flow

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/cache-flow.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## CacheFlow (value)

```ts
({ title, subtitle, ranges, range, defaultRange, onRangeChange, locale, motion, className }: CacheFlowProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `string` |  |
| `subtitle` | 否 | `string \| undefined` |  |
| `ranges` | 是 | `{ id: string; label: string; description: string; previousHitRate?: number; sources: { id: string; label: string; icon?: ReactNode; rate: number; hitRate: number; }[]; models: { id: string; label: string; share: number; errorRate: number; }[]; }[]` |  |
| `range` | 否 | `string \| undefined` |  |
| `defaultRange` | 否 | `string \| undefined` |  |
| `onRangeChange` | 否 | `((id: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## CacheFlowProps (type)

```ts
export type CacheFlowProps = {
  title: string;
  subtitle?: string;
  ranges: { id: string; label: string; description: string; previousHitRate?: number;
    sources: { id: string; label: string; icon?: ReactNode; rate: number; hitRate: number }[];
    models: { id: string; label: string; share: number; errorRate: number }[];
  }[];
  range?: string;
  defaultRange?: string;
  onRangeChange?: (id: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```
