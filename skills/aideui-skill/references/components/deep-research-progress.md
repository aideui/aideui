# deep-research-progress

自动生成；请勿编辑 API 部分。来源：`core/src/components/ui/agent/deep-research-progress.tsx`；core **0.16.0**。
默认值和运行行为以源码初始化为准；类型表不推测默认值。

## DeepResearchProgress (value)

```ts
({ motion, sources, sections, completed, discovered, stopped, model, elapsedSeconds, onOpen, onExplore, onStop, title, locale, className }: DeepResearchProgressProps) => JSX.Element
```

| 属性 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `sources` | 是 | `ResearchSource[]` |  |
| `sections` | 是 | `ResearchSection[]` |  |
| `completed` | 是 | `number` | Number of sources already processed, in reading order. |
| `discovered` | 否 | `number \| undefined` | Limit the visible queue while sources are being discovered. |
| `stopped` | 否 | `boolean \| undefined` |  |
| `motion` | 否 | `MotionPreference \| undefined` |  |
| `model` | 否 | `string \| undefined` |  |
| `elapsedSeconds` | 否 | `number \| undefined` |  |
| `onOpen` | 否 | `(() => void) \| undefined` |  |
| `onExplore` | 否 | `((sectionId: string) => void) \| undefined` |  |
| `onStop` | 否 | `(() => void) \| undefined` |  |
| `title` | 否 | `string \| undefined` |  |
| `locale` | 否 | `AgentLocale \| undefined` |  |
| `className` | 否 | `string \| undefined` |  |

## DeepResearchProgressProps (type)

```ts
export type DeepResearchProgressProps = {
  sources: ResearchSource[];
  sections: ResearchSection[];
  /** Number of sources already processed, in reading order. */
  completed: number;
  /** Limit the visible queue while sources are being discovered. */
  discovered?: number;
  stopped?: boolean;
  motion?: import("../../../lib/motion").MotionPreference;
  model?: string;
  elapsedSeconds?: number;
  onOpen?: () => void;
  onExplore?: (sectionId: string) => void;
  onStop?: () => void;
  title?: string;
  locale?: AgentLocale;
  className?: string;
};
```

## ResearchSection (type)

```ts
export type ResearchSection = {
  id: string; title: string; summary?: string; words?: number; citations?: number; deeper?: boolean;
  /** Already processed sources cited here in addition to this chapter's reading queue. */
  referenceIds?: string[];
  /** Confirmed draft length before the chapter is complete. */
  draftWords?: number;
};
```

## ResearchSource (type)

```ts
export type ResearchSource = { id: string; title: string; domain?: string; icon?: ReactNode; excerpt?: string; skipped?: boolean; sectionId: string };
```

## 选型

- 需要解释某份资料正在支撑报告的哪个章节时，使用 `DeepResearchProgress`。
- 按实际读取顺序传入来源，每项的 `sectionId` 指向一个章节。该章节的全部来源读完后才展示摘要。
- 将 `completed` 绑定到已读数量。收到停止请求后，由宿主暂停任务并传入 `stopped`，保留当前进度。
