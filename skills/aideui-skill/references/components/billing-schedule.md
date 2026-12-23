# billing-schedule

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/billing-schedule.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## BillingItem (type)

```ts
export type BillingItem = {
  id: string;
  name: string;
  price: number;
  repeat: "once" | "monthly";
  timing: "advance" | "arrears";
};
```

## BillingPhase (type)

```ts
export type BillingPhase = {
  phase?: string;
  start: string;
  months: number | "milestone";
  items: BillingItem[];
  discount?: number;
  minimum?: number;
};
```

## BillingSchedule (value)

```ts
({ title, value, onChange, catalog, motion, currency, locale, className }: BillingScheduleProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `value` | 是 | `BillingPhase` |  |
| `onChange` | 是 | `(value: BillingPhase) => void` |  |
| `catalog` | 否 | `Omit<BillingItem, "id">[] \| undefined` |  |
| `currency` | 否 | `string \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## BillingScheduleProps (type)

```ts
export type BillingScheduleProps = {
  title: ReactNode;
  value: BillingPhase;
  onChange: (value: BillingPhase) => void;
  catalog?: Omit<BillingItem, "id">[];
  currency?: string;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 用 `BillingSchedule` 编辑单个阶段。`start` 为本地 YYYY-MM-DD，`months` 接受 1 到 120 或 milestone。`onChange` 每次返回完整计划。
- 金额以主币种单位输入，保留两位小数。一次性项目在阶段开始或结束收取，月付项目在月初或月末收取。折扣为百分数，逐笔取整，期末补足最低承诺。首张发票取第一个有费用的结算时点。仅供预览，不处理税费或实际扣款。
