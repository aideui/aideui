# run-transit

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/run-transit.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## RunTransit (value)

```ts
({ title, from, to, progress, remaining, state, href, locale, motion, className }: RunTransitProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `from` | 是 | `{ name: string; region?: string; }` |  |
| `to` | 是 | `{ name: string; region?: string; }` |  |
| `progress` | 是 | `number` |  |
| `remaining` | 否 | `number \| undefined` | Host updates the estimate in seconds. |
| `state` | 否 | `"failed" \| "running" \| "completed" \| undefined` |  |
| `href` | 否 | `string \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## RunTransitProps (type)

```ts
export type RunTransitProps = {
  title: ReactNode;
  from: { name: string; region?: string };
  to: { name: string; region?: string };
  progress: number;
  /** Host updates the estimate in seconds. */
  remaining?: number;
  state?: "running" | "completed" | "failed";
  href?: string;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## 选型

- 用 `RunTransit` 展示跨系统迁移、批量导入等有明确起点和终点的任务。
- 宿主更新百分比和剩余秒数。失败时保留最后的进度并停止光带，完成时填满。
- `from` 和 `to` 的 `region` 可标明环境或区域。卡片最大宽度为 500px，窄容器中剩余时间移到两端信息下方。
- 传入 `href` 后，标题栏显示「打开」入口，跳转至运行明细。
- 使用 `motion="none"` 可关闭光带和宽度过渡，进度值仍随宿主更新。
