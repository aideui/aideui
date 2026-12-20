# root-cause-tree

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/root-cause-tree.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## CauseNode (type)

```ts
export type CauseNode = {
  id: string;
  label: string;
  source?: string;
  state: "failure" | "pending" | "checking" | "excluded" | "confirmed";
  evidence?: ReactNode;
  operator?: "AND" | "OR";
  children?: CauseNode[];
};
```

## RootCauseTree (value)

```ts
({ title, root, locale, className }: RootCauseTreeProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `root` | 是 | `CauseNode` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## RootCauseTreeProps (type)

```ts
export type RootCauseTreeProps = {
  title: ReactNode;
  root: CauseNode;
  locale?: AgentLocale;
  className?: string;
};
```

## 选型

- 用 `RootCauseTree` 展示故障与假设的关系。状态由宿主检查结果驱动，AND 和 OR 描述子假设关系。
- 上下键访问父子节点，左右键切换同层节点。按 Enter 展开证据，Esc 收起。未检查或检查中不会展示结论。
