# agent-crew

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/agent-crew.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## AgentCrew (value)

```ts
({ projects, value, onChange, onSteer, handoff, locale, className }: AgentCrewProps) => JSX.Element | null
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `projects` | 是 | `CrewProject[]` |  |
| `value` | 是 | `string` |  |
| `onChange` | 是 | `(projectId: string) => void` |  |
| `onSteer` | 否 | `((projectId: string, memberId: string, instruction: CrewInstruction) => void) \| undefined` |  |
| `handoff` | 否 | `{ id: string; target: string; } \| undefined` | A new ID replays the handoff along the target member's incoming edge. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## AgentCrewProps (type)

```ts
export type AgentCrewProps = {
  projects: CrewProject[];
  value: string;
  onChange: (projectId: string) => void;
  onSteer?: (projectId: string, memberId: string, instruction: CrewInstruction) => void;
  /** A new ID replays the handoff along the target member's incoming edge. */
  handoff?: { id: string; target: string };
  locale?: AgentLocale;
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
  children?: CrewMember[];
};
```

## CrewProject (type)

```ts
export type CrewProject = { id: string; title: string; root: CrewMember };
```

## 选型

- 切换项目查看任务分工、占用与工具，在成员详情中补充指令或暂停任务。
- 项目内成员 ID 唯一。收到交接事件时传入新事件 ID 与目标成员 ID。处理指令时同时核对项目与成员，暂停和继续由调用方回填。
