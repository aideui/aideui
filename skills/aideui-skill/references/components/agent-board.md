# agent-board

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-board.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentBoard (value)

```ts
({ agents, projects, outputs, onOpen, highlight, onReview, locale, motion, className }: AgentBoardProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `agents` | 是 | `AgentBoardCard[]` |  |
| `projects` | 是 | `AgentBoardProject[]` |  |
| `outputs` | 是 | `AgentBoardCard[]` |  |
| `onOpen` | 否 | `((kind: "agent" \| "project" \| "output", id: string) => void) \| undefined` |  |
| `highlight` | 否 | `{ kind: "agent" \| "project" \| "output"; id: string; } \| null \| undefined` | Pin a card and its path even when focus leaves the board. |
| `onReview` | 否 | `((projectId: string) => void) \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentBoardCard (type)

```ts
export type AgentBoardCard = {
  id: string;
  title: string;
  subtitle: string;
  icon?: ReactNode;
};
```

## AgentBoardProject (type)

```ts
export type AgentBoardProject = AgentBoardCard & {
  agentIds: string[];
  outputIds: string[];
  update: string;
  /** Recent updates, oldest to newest, identified by author. */
  activity?: string[];
  /** Total including updates no longer in the recent history. */
  updateCount?: number;
  /** Change to replay the project's connector animation. */
  revision?: string | number;
  needsReview?: boolean;
};
```

## AgentBoardProps (type)

```ts
export type AgentBoardProps = {
  agents: AgentBoardCard[];
  projects: AgentBoardProject[];
  outputs: AgentBoardCard[];
  onOpen?: (kind: "agent" | "project" | "output", id: string) => void;
  /** Pin a card and its path even when focus leaves the board. */
  highlight?: { kind: "agent" | "project" | "output"; id: string } | null;
  onReview?: (projectId: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## 选型

- 查看助手参与的项目、交付物和待确认事项。
- 用 agentIds 与 outputIds 建立项目关联。悬停或聚焦卡片可追踪路径，点击审阅只打开确认入口。项目更新时更换 revision。
