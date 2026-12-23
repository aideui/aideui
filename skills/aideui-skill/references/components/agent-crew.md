# agent-crew

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-crew.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentCrew (value)

```ts
({ projects, value, onChange, onSteer, handoff, locale, motion, className }: AgentCrewProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `projects` | 是 | `CrewProject[]` |  |
| `value` | 是 | `string` |  |
| `onChange` | 是 | `(projectId: string) => void` |  |
| `onSteer` | 否 | `((projectId: string, memberId: string, instruction: CrewInstruction) => void) \| undefined` |  |
| `handoff` | 否 | `{ id: string; target: string; source?: string; } \| undefined` | A new ID replays the handoff. Specify a child as source for a return trip. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentCrewProps (type)

```ts
export type AgentCrewProps = {
  projects: CrewProject[];
  value: string;
  onChange: (projectId: string) => void;
  onSteer?: (projectId: string, memberId: string, instruction: CrewInstruction) => void;
  /** A new ID replays the handoff. Specify a child as source for a return trip. */
  handoff?: { id: string; target: string; source?: string };
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
```

## CrewInstruction (type)

```ts
export type CrewInstruction = { kind: "message"; text: string } | { kind: "pause" | "resume" };
```

按使用方式选择一组参数。每组只列出该分支声明的字段。

### `kind="message"`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `kind` | 必填 | `"message"` |  |
| `text` | 必填 | `string` |  |

### `kind="pause" / "resume"`

| 属性 | 要求 | 类型 | 说明 |
|---|---|---|---|
| `kind` | 必填 | `"pause" \| "resume"` |  |

## CrewMember (type)

```ts
export type CrewMember = Omit<TreeAgent, "children"> & {
  used: number;
  limit: number;
  tools: string[];
  paused?: boolean;
  detail?: string;
  model?: string;
  children?: CrewMember[];
};
```

## CrewProject (type)

```ts
export type CrewProject = { id: string; title: string; root: CrewMember };
```

## 选型

- 需要追踪谁分派了任务、谁回传了结果时，用团队树展示上下级关系。打开成员详情可查看工具用量、发送指令或暂停任务。
- 同一项目内的成员 ID 必须唯一。每次交接使用新的 `handoff.id`，用 `source` 指定发起成员，用 `target` 指定接收成员。
- 处理 `onSteer` 时同时核对项目与成员，并将暂停或继续后的状态写回 `projects`。
