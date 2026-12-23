import {
  NotificationBadge,
  Label,
  CircleIcon,
  ArtisticIcon,
} from "@aideui/core";
import { BellBoldDuotone, ClockCircleLinear, PauseLinear } from "@aideui/core/icons";
import { PageHeading, Section, SubSection } from "../_shared";
import { ApiBlock, DocExample } from "../_doc-blocks";
import { CodeBlock, type ApiTableRow } from "../_api-table";

// ─── 代码片段 ───

const CODE_IMPORT = `import { NotificationBadge, Label, CircleIcon, ArtisticIcon } from "@aideui/core";`;

// NotificationBadge
const CODE_NB_USAGE = `<NotificationBadge>99+</NotificationBadge>
<NotificationBadge color="orange">5</NotificationBadge>
<NotificationBadge color="green">新增</NotificationBadge>`;

const NB_PROPS: ApiTableRow[] = [
  { attr: "max", type: "number", defaultValue: "—", description: "仅限制数字内容的可见上限。超过 99 时可显示 99+，读屏保留实际数值。" },
  { attr: "children", type: "ReactNode", defaultValue: "—", description: "徽章内容，通常是数字或极短文字。" },
  { attr: "color", type: "'blue' | 'purple' | 'orange' | 'green' | 'yellow' | 'cyan' | 'black'", defaultValue: "'blue'", description: "主色，共 7 种。" },
  { attr: "className", type: "string", defaultValue: "—", description: "额外 className。" },
];

// Label
const LABEL_PROPS: ApiTableRow[] = [
  { attr: "dot", type: "boolean | 'live'", defaultValue: "false", description: "显示状态点。live 表示持续运行，系统开启减弱动态效果时静止。" },
  { attr: "icon", type: "ReactNode", defaultValue: "—", description: "文字前的装饰图标。" },
  { attr: "children", type: "ReactNode", defaultValue: "—", description: "标签内容。" },
  { attr: "color", type: "'purple' | 'blue' | 'cyan' | 'green' | 'red' | 'yellow' | 'gray'", defaultValue: "'blue'", description: "主色，共 7 种。" },
  { attr: "size", type: "'lg' | 'md' | 'sm'", defaultValue: "'md'", description: "标签尺寸。" },
  { attr: "variant", type: "'outline' | 'solid' | 'soft'", defaultValue: "'outline'", description: "描边、实底或浅底样式。" },
  { attr: "className", type: "string", defaultValue: "—", description: "额外 className。" },
];

// CircleIcon
const CODE_CIRCLE_VARIANTS = `<CircleIcon variant="solid"><BellBoldDuotone size={18} /></CircleIcon>
<CircleIcon variant="light"><BellBoldDuotone size={18} /></CircleIcon>
<CircleIcon variant="neutral"><BellBoldDuotone size={18} /></CircleIcon>`;

const CODE_CIRCLE_SIZES = `<CircleIcon size="lg"><BellBoldDuotone size={24} /></CircleIcon>
<CircleIcon size="md"><BellBoldDuotone size={18} /></CircleIcon>
<CircleIcon size="sm"><BellBoldDuotone size={16} /></CircleIcon>
<CircleIcon size="xs"><BellBoldDuotone size={12} /></CircleIcon>`;

const CIRCLE_PROPS: ApiTableRow[] = [
  { attr: "children", type: "ReactNode", defaultValue: "—", description: "内嵌图标，推荐 @aideui/core/icons BoldDuotone。" },
  { attr: "color", type: "'purple' | 'blue' | 'red' | 'orange' | 'green' | 'yellow' | 'cyan' | 'black'", defaultValue: "'blue'", description: "主色，共 8 种。" },
  { attr: "variant", type: "'solid' | 'light' | 'neutral'", defaultValue: "'solid'", description: "实底 / 浅底 / 中性灰底。" },
  { attr: "size", type: "'lg' | 'md' | 'sm' | 'xs'", defaultValue: "'md'", description: "圆形直径，分别对应 40/32/28/20 px。" },
];

// ArtisticIcon
const CODE_ART_VARIANTS = `<ArtisticIcon variant="gradient"><BellBoldDuotone size={24} /></ArtisticIcon>
<ArtisticIcon variant="orbs"><BellBoldDuotone size={24} /></ArtisticIcon>`;

const CODE_NB_ALL = `${CODE_NB_USAGE}
<NotificationBadge color="blue">99+</NotificationBadge>
<NotificationBadge color="purple">99+</NotificationBadge>
<NotificationBadge color="yellow">99+</NotificationBadge>
<NotificationBadge color="cyan">99+</NotificationBadge>
<NotificationBadge color="black">99+</NotificationBadge>`;

const CODE_LABEL_ALL = `import { Label, NotificationBadge } from "@aideui/core";
import { ClockCircleLinear, PauseLinear } from "@aideui/core/icons";

export default function RunLabelsDemo() {
  const runs = [
    { title: "同步账单", detail: "2 分钟前开始", state: "运行中", color: "gray", dot: "live" },
    { title: "回复 14 条工单", detail: "10:42 起等待确认", state: "待确认", color: "yellow", dot: true },
    { title: "生成每周用量报告", detail: "用时 3 分 12 秒", state: "完成", color: "green" },
    { title: "迁移回调至 v2", detail: "GitHub 请求达到上限", state: "失败", color: "red" },
    { title: "重建帮助中心索引", detail: "明天 06:00", state: "已排期", color: "gray", icon: <ClockCircleLinear size={12} /> },
    { title: "清理旧分支", detail: "林悦已暂停", state: "已暂停", color: "gray", icon: <PauseLinear size={12} /> },
  ] as const;
  const tag = "shrink-0 gap-1 rounded px-1.5 py-px text-[11px] leading-4 [&>span:last-child]:tracking-[0.04em]";
  return <div className="w-full min-w-0 max-w-[400px] space-y-4 text-[13px] leading-5 text-fg-black">
    <section aria-label="任务运行记录" className="rounded-[10px] bg-background shadow-sm ring-1 ring-inset ring-fg-grey-100">
      <header className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-b border-fg-grey-100 px-4 text-xs leading-[18px] text-fg-grey-700">
        <h4 className="flex items-center gap-1.5 font-medium tracking-[0.04em]">任务运行记录
          <span className="min-w-[18px] rounded-md bg-fg-grey-100 px-1 text-center text-[11px] tracking-normal tabular-nums">{runs.length}</span>
        </h4>
        <span className="inline-flex items-center gap-1.5">待处理
          <NotificationBadge max={99} color="yellow" className="bg-fg-yellow-50 py-px [&>span]:text-fg-yellow-900">{126}</NotificationBadge>
        </span>
      </header>
      <ul className="py-1">
        {runs.map(run => <li key={run.title} className="flex min-h-12 items-center justify-between gap-2 px-4 py-1">
          <div className="min-w-0 wrap-anywhere">
            <p className="font-medium">{run.title}</p>
            <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-600">{run.detail}</p>
          </div>
          <Label size="sm" variant="soft" color={run.color} className={tag}
            dot={"dot" in run ? run.dot : undefined} icon={"icon" in run ? run.icon : undefined}>{run.state}</Label>
        </li>)}
      </ul>
      <footer className="flex min-h-11 items-center gap-2 border-t border-fg-grey-100 px-4 text-xs tracking-[0.04em] text-fg-grey-700">
        分诊助手<Label size="sm" variant="soft" color="purple" className={tag}>内测</Label>
      </footer>
    </section>
    <div role="group" aria-label="尺寸与样式" className="flex flex-wrap items-center justify-center gap-3">
      <Label color="gray" size="lg">大</Label>
      <Label color="gray" size="md">中</Label>
      <Label color="gray" size="sm">小</Label>
      <Label color="gray" variant="outline">描边</Label>
      <Label color="gray" variant="solid" className="bg-foreground [&>span]:text-background!">实底</Label>
    </div>
  </div>;
}`;

function RunLabelsDemo() {
  const runs = [
    { title: "同步账单", detail: "2 分钟前开始", state: "运行中", color: "gray", dot: "live" },
    { title: "回复 14 条工单", detail: "10:42 起等待确认", state: "待确认", color: "yellow", dot: true },
    { title: "生成每周用量报告", detail: "用时 3 分 12 秒", state: "完成", color: "green" },
    { title: "迁移回调至 v2", detail: "GitHub 请求达到上限", state: "失败", color: "red" },
    { title: "重建帮助中心索引", detail: "明天 06:00", state: "已排期", color: "gray", icon: <ClockCircleLinear size={12} /> },
    { title: "清理旧分支", detail: "林悦已暂停", state: "已暂停", color: "gray", icon: <PauseLinear size={12} /> },
  ] as const;
  const tag = "shrink-0 gap-1 rounded px-1.5 py-px text-[11px] leading-4 [&>span:last-child]:tracking-[0.04em]";
  return <div className="w-full min-w-0 max-w-[400px] space-y-4 text-[13px] leading-5 text-fg-black">
    <section aria-label="任务运行记录" className="rounded-[10px] bg-background shadow-sm ring-1 ring-inset ring-fg-grey-100">
      <header className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-b border-fg-grey-100 px-4 text-xs leading-[18px] text-fg-grey-700">
        <h4 className="flex items-center gap-1.5 font-medium tracking-[0.04em]">任务运行记录
          <span className="min-w-[18px] rounded-md bg-fg-grey-100 px-1 text-center text-[11px] tracking-normal tabular-nums">{runs.length}</span>
        </h4>
        <span className="inline-flex items-center gap-1.5">待处理
          <NotificationBadge max={99} color="yellow" className="bg-fg-yellow-50 py-px [&>span]:text-fg-yellow-900">{126}</NotificationBadge>
        </span>
      </header>
      <ul className="py-1">
        {runs.map(run => <li key={run.title} className="flex min-h-12 items-center justify-between gap-2 px-4 py-1">
          <div className="min-w-0 wrap-anywhere">
            <p className="font-medium">{run.title}</p>
            <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-600">{run.detail}</p>
          </div>
          <Label size="sm" variant="soft" color={run.color} className={tag}
            dot={"dot" in run ? run.dot : undefined} icon={"icon" in run ? run.icon : undefined}>{run.state}</Label>
        </li>)}
      </ul>
      <footer className="flex min-h-11 items-center gap-2 border-t border-fg-grey-100 px-4 text-xs tracking-[0.04em] text-fg-grey-700">
        分诊助手<Label size="sm" variant="soft" color="purple" className={tag}>内测</Label>
      </footer>
    </section>
    <div role="group" aria-label="尺寸与样式" className="flex flex-wrap items-center justify-center gap-3">
      <Label color="gray" size="lg">大</Label>
      <Label color="gray" size="md">中</Label>
      <Label color="gray" size="sm">小</Label>
      <Label color="gray" variant="outline">描边</Label>
      <Label color="gray" variant="solid" className="bg-foreground [&>span]:text-background!">实底</Label>
    </div>
  </div>;
}

const CODE_CIRCLE_ALL = `${CODE_CIRCLE_SIZES}
${CODE_CIRCLE_VARIANTS}`;

const ART_PROPS: ApiTableRow[] = [
  { attr: "children", type: "ReactNode", defaultValue: "—", description: "内嵌图标，推荐 @aideui/core/icons 24px BoldDuotone。" },
  { attr: "color", type: "'black' | 'blue' | 'purple' | 'green' | 'red' | 'yellow' | 'cyan'", defaultValue: "'blue'", description: "主色，共 7 种。" },
  { attr: "variant", type: "'gradient' | 'orbs'", defaultValue: "'gradient'", description: "渐变底 或 浮光球装饰。" },
];

export default function BadgeCasePage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeading
        title="徽章与标签"
        hint="同一个组件的颜色、尺寸和样式放在一起，代码按行跟在这组下面。"
      />

      <Section title="用法" description="未读数、文字标签、圆形图标和装饰图标各是一组。">
        <SubSection title="导入" stack>
          <CodeBlock code={CODE_IMPORT} />
        </SubSection>
        <DocExample id="notificationbadge" title="NotificationBadge" summary="短文字和七种颜色都是计数徽章。" code={CODE_NB_ALL} minHeight={140}>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <NotificationBadge>99+</NotificationBadge>
            <NotificationBadge color="orange">5</NotificationBadge>
            <NotificationBadge color="green">新增</NotificationBadge>
            <NotificationBadge color="blue">99+</NotificationBadge>
            <NotificationBadge color="purple">99+</NotificationBadge>
            <NotificationBadge color="yellow">99+</NotificationBadge>
            <NotificationBadge color="cyan">99+</NotificationBadge>
            <NotificationBadge color="black">99+</NotificationBadge>
          </div>
        </DocExample>
        <DocExample id="label" title="Label" summary="比较三种尺寸和样式。运行中的任务使用动态圆点，待处理数超过 99 时显示 99+。" code={CODE_LABEL_ALL} minHeight={140}>
          <RunLabelsDemo />
        </DocExample>
        <DocExample id="circleicon" title="CircleIcon" summary="四档尺寸，再加上实底、浅底和灰底。" code={CODE_CIRCLE_ALL} minHeight={140}>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <CircleIcon size="lg"><BellBoldDuotone size={24} /></CircleIcon>
            <CircleIcon size="md"><BellBoldDuotone size={18} /></CircleIcon>
            <CircleIcon size="sm"><BellBoldDuotone size={16} /></CircleIcon>
            <CircleIcon size="xs"><BellBoldDuotone size={12} /></CircleIcon>
            <CircleIcon variant="solid"><BellBoldDuotone size={18} /></CircleIcon>
            <CircleIcon variant="light"><BellBoldDuotone size={18} /></CircleIcon>
            <CircleIcon variant="neutral"><BellBoldDuotone size={18} /></CircleIcon>
          </div>
        </DocExample>
        <DocExample id="artisticicon" title="ArtisticIcon" summary="渐变底和光球是两种装饰。" code={CODE_ART_VARIANTS} minHeight={160}>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <ArtisticIcon variant="gradient"><BellBoldDuotone size={24} /></ArtisticIcon>
            <ArtisticIcon variant="orbs"><BellBoldDuotone size={24} /></ArtisticIcon>
          </div>
        </DocExample>
      </Section>

      <Section title="API">
        <ApiBlock id="notificationbadge" title="NotificationBadge" rows={NB_PROPS} />
        <ApiBlock id="label" title="Label" rows={LABEL_PROPS} />
        <ApiBlock id="circleicon" title="CircleIcon" rows={CIRCLE_PROPS} />
        <ApiBlock id="artisticicon" title="ArtisticIcon" rows={ART_PROPS} />
      </Section>
    </div>
  );
}
