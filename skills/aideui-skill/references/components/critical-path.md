# critical-path

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/critical-path.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## CriticalPath (value)

```ts
({ title, spans, step, locale, className }: CriticalPathProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `spans` | 是 | `CriticalSpan[]` |  |
| `step` | 否 | `number \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## CriticalPathProps (type)

```ts
export type CriticalPathProps = {
  title: ReactNode;
  spans: CriticalSpan[];
  step?: number;
  locale?: AgentLocale;
  className?: string;
};
```

## CriticalSpan (type)

```ts
export type CriticalSpan = { id: string; agent: string; label: string; duration: number; after?: string[] };
```

## 选型

- 用 `CriticalPath` 预演依赖变动。`after` 是前置任务 id 列表，时长和步长均为毫秒。任务在全部前置完成后立即开始，同一智能体串行作业也需显式传入依赖。
- 拖动末端或用方向键调整，Home 和 End 到达上下限。并列最长路径同时高亮，重置恢复原始时长。切换运行时使用不同的 React key。
