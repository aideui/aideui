# token-forecast

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/token-forecast.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ForecastWeek (type)

```ts
export type ForecastWeek = { date: string; value: number; likely: [number, number]; possible: [number, number] };
```

## TokenForecast (value)

```ts
({ title, history, forecast, locale, className }: TokenForecastProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `history` | 是 | `TokenWeek[]` |  |
| `forecast` | 是 | `ForecastWeek[]` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## TokenForecastProps (type)

```ts
export type TokenForecastProps = {
  title: ReactNode;
  history: TokenWeek[];
  forecast: ForecastWeek[];
  locale?: AgentLocale;
  className?: string;
};
```

## TokenWeek (type)

```ts
export type TokenWeek = {
  date: string;
  value: number;
  event?: { icon: ReactNode; label: string; highlight?: boolean };
};
```

## 选型

- 用 `TokenForecast` 切换半年和全年趋势，逐周查看模型事件、历史用量和预测区间。
- 按周升序传入历史与预测。预测周数少于 26，likely 在 possible 内。首个 highlight 事件改变线色，使用左右键读取每周数值。
