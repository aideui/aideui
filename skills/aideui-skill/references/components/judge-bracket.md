# judge-bracket

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/judge-bracket.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## JudgeAnswer (type)

```ts
export type JudgeAnswer = { id: string; name: string; answer: string; icon?: ReactNode; meta?: string };
```

## JudgeBracket (value)

```ts
({ title, answers, verdicts, judging, onUse, locale, className }: JudgeBracketProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | 是 | `ReactNode` |  |
| `answers` | 是 | `JudgeAnswer[]` |  |
| `verdicts` | 是 | `JudgeVerdict[]` |  |
| `judging` | 否 | `string \| undefined` | Name of the judge currently comparing the next undecided match. |
| `onUse` | 否 | `((answer: JudgeAnswer) => void) \| undefined` | Explicitly select the winning answer in the final. |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## JudgeBracketProps (type)

```ts
export type JudgeBracketProps = {
  title: ReactNode;
  answers: JudgeAnswer[];
  verdicts: JudgeVerdict[];
  /** Name of the judge currently comparing the next undecided match. */
  judging?: string;
  /** Explicitly select the winning answer in the final. */
  onUse?: (answer: JudgeAnswer) => void;
  locale?: AgentLocale;
  className?: string;
};
```

## JudgeVerdict (type)

```ts
export type JudgeVerdict = { round: number; match: number; winner: string; reason: string; scores?: [number, number]; judge?: string };
```

## 选型

- `JudgeBracket` 按答案顺序两两配对，round 和 match 从 0 开始。winner 使用答案 id，只有已晋级的候选可以获胜。奇数轮最后一名轮空。
- 点击场次查看答案和理由。上下切换同轮场次，左右切换轮次，Home 返回首场，End 到决赛，Esc 关闭详情。
