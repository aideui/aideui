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
({ zones, flows, onMarkFixed, title, overview, locale, className }: ThreatModelProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `zones` | 是 | `TrustZone[]` |  |
| `flows` | 是 | `ThreatFlow[]` |  |
| `onMarkFixed` | 否 | `((id: string) => void) \| undefined` |  |
| `title` | 否 | `ReactNode` |  |
| `overview` | 否 | `boolean \| undefined` | Start with the graph and open details when a node or flow is selected. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## ThreatModelProps (type)

```ts
export type ThreatModelProps = {
  zones: TrustZone[];
  flows: ThreatFlow[];
  onMarkFixed?: (id: string) => void;
  title?: ReactNode;
  /** Start with the graph and open details when a node or flow is selected. */
  overview?: boolean;
  locale?: AgentLocale;
  className?: string;
};
```

## TrustZone (type)

```ts
export type TrustZone = {
  id: string;
  label: string;
  nodes: {
    id: string;
    label: string;
    detail?: string;
    kind?: "person" | "agent" | "store" | "service" | "payment" | "chat";
    note?: string;
  }[];
};
```

## 选型

- 用 `ThreatModel` 检查不同信任区之间的数据传输。节点的 `kind` 决定图标，`note` 展示部署位置、保存期限等补充信息。
- 默认展示首条未处理风险。传入 `overview` 先看全图，点击节点查看流入和流出，点击连线图标查看传输与脱敏详情。按 Esc 关闭浮层并返回触发按钮。
- 未加密传输、个人信息未经脱敏跨区传输都会提示风险。`onMarkFixed` 通知宿主，宿主更新 `fixed` 后保留原始记录。标记本身不会更改传输配置。
