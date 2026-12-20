# threat-model

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/threat-model.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## ThreatFlow (type)

```ts
export type ThreatFlow = {
  id: string;
  from: string;
  to: string;
  data: string;
  encrypted: boolean;
  personalData: "none" | "redacted" | "raw";
  mitigation?: string;
  /** Host-reported remediation status. The original flow remains visible. */
  fixed?: boolean;
};
```

## ThreatModel (value)

```ts
({ zones, flows, onMarkFixed, title, locale, className }: ThreatModelProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `zones` | 是 | `TrustZone[]` |  |
| `flows` | 是 | `ThreatFlow[]` |  |
| `onMarkFixed` | 否 | `((id: string) => void) \| undefined` |  |
| `title` | 否 | `ReactNode` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ThreatModelProps (type)

```ts
export type ThreatModelProps = {
  zones: TrustZone[];
  flows: ThreatFlow[];
  onMarkFixed?: (id: string) => void;
  title?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};
```

## TrustZone (type)

```ts
export type TrustZone = {
  id: string;
  label: string;
  nodes: { id: string; label: string; detail?: string }[];
};
```
