# critical-path

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/critical-path.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## CriticalPath (value)

```ts
({ title, spans, lanes, agentIcons, hint, step, motion, locale, className }: CriticalPathProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `spans` | 是 | `CriticalSpan[]` |  |
| `step` | 否 | `number \| undefined` |  |
| `lanes` | 否 | `boolean \| undefined` | Group by agent, run each lane serially and use timeline keyboard navigation. |
| `hint` | 否 | `ReactNode` |  |
| `agentIcons` | 否 | `Record<string, ReactNode> \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## CriticalPathProps (type)

```ts
export type CriticalPathProps = {
  title: ReactNode;
  spans: CriticalSpan[];
  step?: number;
  /** Group by agent, run each lane serially and use timeline keyboard navigation. */
  lanes?: boolean;
  hint?: ReactNode;
  agentIcons?: Record<string, ReactNode>;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## CriticalSpan (type)

```ts
export type CriticalSpan = { id: string; agent: string; label: string; duration: number; after?: string[]; wait?: number; kind?: "tool" | "model" | "agent"; failed?: boolean; detail?: string; icon?: ReactNode };
```

## 选型

- 用 `CriticalPath` 预演依赖变动。`after` 是前置任务 id 列表，时长和步长均为毫秒。任务在全部前置完成后立即开始，同一智能体串行作业也需显式传入依赖。
- 拖动末端或用方向键调整，Home 和 End 到达上下限。并列最长路径同时高亮，重置恢复原始时长。切换运行时使用不同的 React key。
- 开启 `lanes` 后，同名助手按输入顺序串行处理。用 `wait` 保留依赖就绪之后的等待毫秒数。方向键浏览任务，Shift 加左右方向键调整时长，Alt 加上下方向键移动任务，R 重置。
