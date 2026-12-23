"use client";

import { useState } from "react";
import { Pagination, Stepper, PageDot, StepperForm, TextField, ButtonGroup } from "@aideui/core";
import { PageHeading, Section, SubSection } from "../_shared";
import { ApiBlock, DocExample, ExampleGrid } from "../_doc-blocks";
import { CodeBlock, type ApiTableRow } from "../_api-table";

const CODE_RUNPAGES = `"use client";
import { useState } from "react";
import { Pagination } from "@aideui/core";

export default function RunPagesDemo() {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(25);
  const total = 1284;
  const start = (page - 1) * size;
  const end = Math.min(total, start + size);
  const tasks = ["工单摘要", "检查异常", "整理发布说明", "校对周报"];
  return <div className="w-full min-w-0 max-w-xl text-sm tabular-nums">
    <strong>运行记录</strong>
    <ol key={page + "-" + size} aria-label="当前页记录" className="my-3 max-h-60 overflow-y-auto">
      {Array.from({ length: end - start }, (_, index) => {
        const id = total - start - index;
        return <li key={id} className="flex h-10 items-center gap-2 border-b border-fg-grey-100">
          <span className="w-12 text-fg-grey-700">#{id}</span>
          <span className="flex-1 truncate">{tasks[id % tasks.length]}</span>
          <span className="text-xs text-fg-grey-700">{id % 2 ? "运营助手" : "支持助手"} · {id % 50 + 1}s</span>
        </li>;
      })}
    </ol>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <label>每页 <select className="rounded-lg border border-fg-grey-200 bg-background p-1" value={size} onChange={event => {
        setSize(Number(event.target.value));
        setPage(1);
      }}>{[10, 25, 50].map(n => <option key={n}>{n}</option>)}</select> 条</label>
      <span role="status">{start + 1}–{end} / {total.toLocaleString("zh-CN")}</span>
    </div>
    <Pagination boundaries totalPages={Math.ceil(total / size)} currentPage={page} onPageChange={setPage} />
  </div>;
}`;

function RunPagesDemo() {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(25);
  const total = 1284;
  const start = (page - 1) * size;
  const end = Math.min(total, start + size);
  const tasks = ["工单摘要", "检查异常", "整理发布说明", "校对周报"];
  return <div className="w-full min-w-0 max-w-xl text-sm tabular-nums">
    <strong>运行记录</strong>
    <ol key={page + "-" + size} aria-label="当前页记录" className="my-3 max-h-60 overflow-y-auto">
      {Array.from({ length: end - start }, (_, index) => {
        const id = total - start - index;
        return <li key={id} className="flex h-10 items-center gap-2 border-b border-fg-grey-100">
          <span className="w-12 text-fg-grey-700">#{id}</span>
          <span className="flex-1 truncate">{tasks[id % tasks.length]}</span>
          <span className="text-xs text-fg-grey-700">{id % 2 ? "运营助手" : "支持助手"} · {id % 50 + 1}s</span>
        </li>;
      })}
    </ol>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <label>每页 <select className="rounded-lg border border-fg-grey-200 bg-background p-1" value={size} onChange={event => {
        setSize(Number(event.target.value));
        setPage(1);
      }}>{[10, 25, 50].map(n => <option key={n}>{n}</option>)}</select> 条</label>
      <span role="status">{start + 1}–{end} / {total.toLocaleString("zh-CN")}</span>
    </div>
    <Pagination boundaries totalPages={Math.ceil(total / size)} currentPage={page} onPageChange={setPage} />
  </div>;
}

const CODE_IMPORT = `import { Pagination, Stepper, PageDot } from "@aideui/core";`;

const CODE_PAGINATION_USAGE = `<Pagination totalPages={10} currentPage={3} onPageChange={(p) => setPage(p)} />`;

const CODE_SETUP = `"use client";
import { useState } from "react";
import { StepperForm, TextField, ButtonGroup } from "@aideui/core";

export default function SetupDemo() {
  const [name, setName] = useState("北辰研究");
  const [slug, setSlug] = useState("northstar");
  const [team, setTeam] = useState("产品组");
  const [plan, setPlan] = useState(0);
  const [created, setCreated] = useState("");
  const plans = ["基础版", "团队版", "企业版"];
  return <StepperForm
    className="max-w-[480px]! rounded-[10px]! border-0 px-4 pt-4 pb-2.5 text-[13px] leading-5 shadow-xs ring-1 ring-fg-grey-200 sm:px-5
      [&_ol]:mb-4 [&_ol_li>div]:mb-1 [&_ol_li>div]:h-0.5 [&_ol_li>div>div]:bg-foreground [&_ol_li>span]:tracking-[0.04em]
      [&_h3]:font-medium [&_h3]:tracking-[0.04em] [&_h3+p]:mt-0.5 [&_h3+p]:leading-[18px]
      [&_label]:text-xs [&_label]:leading-4 [&_label]:tracking-[0.04em]
      [&_form>div:last-child]:pt-2.5 [&_form>div:last-child>button]:min-h-7 [&_form>div:last-child>button]:rounded-md [&_form>div:last-child>button]:py-1.5 [&_form>div:last-child>button]:tracking-[0.04em]
      [&_button[type=submit]]:bg-foreground [&_button[type=submit]]:text-background"
    onComplete={() => setCreated(name.trim())} success={created + " 已完成设置（仅演示）"}
    steps={[
      { id: "workspace", label: "空间", title: "命名工作区", description: "团队的项目和调研记录将保存在这里。",
        validate: () => !name.trim() ? "请填写工作区名称" : !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ? "地址请用小写字母或数字，单词之间可加短横线" : undefined,
        content: <>
          <TextField label="工作区名称" height={32} color="black" className="rounded-lg" inputClassName="text-[13px]" required value={name} onChange={setName} />
          <div className="grid min-w-0 grid-cols-1 gap-1">
            <TextField label="工作区地址" height={32} color="black" required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={setSlug}
              className="gap-0 rounded-lg [&>span:first-child]:w-auto" inputClassName="text-[13px]"
              iconLeft={<span className="text-xs whitespace-nowrap text-fg-grey-700">aide.example.com/</span>} />
            <p className="text-xs leading-[18px] text-fg-grey-700">可用小写字母、数字和连字符。</p>
          </div>
        </> },
      { id: "team", label: "团队", title: "设置团队", validate: () => team.trim() ? undefined : "请填写团队名称",
        content: <TextField label="团队名称" height={32} color="black" className="rounded-lg" inputClassName="text-[13px]" required value={team} onChange={setTeam} /> },
      { id: "plan", label: "方案", title: "选择方案", description: "此处仅演示选择，不会产生费用。",
        content: <ButtonGroup ariaLabel="选择方案" color="black" className="max-w-full overflow-x-auto" variant="raised" items={plans.map(label => ({ label }))} activeIndex={plan} onChange={setPlan} /> },
      { id: "review", label: "核对", title: "核对设置", content: edit => <>
        {[[ "workspace", "工作区", name.trim() + " · " + slug ], [ "team", "团队", team.trim() ], [ "plan", "方案", plans[plan] ]].map(([id, label, text]) =>
          <div key={id} className="flex items-center gap-3">
            <span className="text-fg-grey-800">{label}</span>
            <strong className="min-w-0 flex-1 wrap-anywhere">{text}</strong>
            <button type="button" className="shrink-0 cursor-pointer text-xs tracking-[0.04em] underline" aria-label={"编辑" + label} onClick={() => edit(id)}>编辑</button>
          </div>)}
      </> },
    ]} />;
}`;

function SetupDemo() {
  const [name, setName] = useState("北辰研究");
  const [slug, setSlug] = useState("northstar");
  const [team, setTeam] = useState("产品组");
  const [plan, setPlan] = useState(0);
  const [created, setCreated] = useState("");
  const plans = ["基础版", "团队版", "企业版"];
  return <StepperForm
    className="max-w-[480px]! rounded-[10px]! border-0 px-4 pt-4 pb-2.5 text-[13px] leading-5 shadow-xs ring-1 ring-fg-grey-200 sm:px-5
      [&_ol]:mb-4 [&_ol_li>div]:mb-1 [&_ol_li>div]:h-0.5 [&_ol_li>div>div]:bg-foreground [&_ol_li>span]:tracking-[0.04em]
      [&_h3]:font-medium [&_h3]:tracking-[0.04em] [&_h3+p]:mt-0.5 [&_h3+p]:leading-[18px]
      [&_label]:text-xs [&_label]:leading-4 [&_label]:tracking-[0.04em]
      [&_form>div:last-child]:pt-2.5 [&_form>div:last-child>button]:min-h-7 [&_form>div:last-child>button]:rounded-md [&_form>div:last-child>button]:py-1.5 [&_form>div:last-child>button]:tracking-[0.04em]
      [&_button[type=submit]]:bg-foreground [&_button[type=submit]]:text-background"
    onComplete={() => setCreated(name.trim())} success={created + " 已完成设置（仅演示）"}
    steps={[
      { id: "workspace", label: "空间", title: "命名工作区", description: "团队的项目和调研记录将保存在这里。",
        validate: () => !name.trim() ? "请填写工作区名称" : !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ? "地址请用小写字母或数字，单词之间可加短横线" : undefined,
        content: <>
          <TextField label="工作区名称" height={32} color="black" className="rounded-lg" inputClassName="text-[13px]" required value={name} onChange={setName} />
          <div className="grid min-w-0 grid-cols-1 gap-1">
            <TextField label="工作区地址" height={32} color="black" required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={setSlug}
              className="gap-0 rounded-lg [&>span:first-child]:w-auto" inputClassName="text-[13px]"
              iconLeft={<span className="text-xs whitespace-nowrap text-fg-grey-700">aide.example.com/</span>} />
            <p className="text-xs leading-[18px] text-fg-grey-700">可用小写字母、数字和连字符。</p>
          </div>
        </> },
      { id: "team", label: "团队", title: "设置团队", validate: () => team.trim() ? undefined : "请填写团队名称",
        content: <TextField label="团队名称" height={32} color="black" className="rounded-lg" inputClassName="text-[13px]" required value={team} onChange={setTeam} /> },
      { id: "plan", label: "方案", title: "选择方案", description: "此处仅演示选择，不会产生费用。",
        content: <ButtonGroup ariaLabel="选择方案" color="black" className="max-w-full overflow-x-auto" variant="raised" items={plans.map(label => ({ label }))} activeIndex={plan} onChange={setPlan} /> },
      { id: "review", label: "核对", title: "核对设置", content: edit => <>
        {[[ "workspace", "工作区", name.trim() + " · " + slug ], [ "team", "团队", team.trim() ], [ "plan", "方案", plans[plan] ]].map(([id, label, text]) =>
          <div key={id} className="flex items-center gap-3">
            <span className="text-fg-grey-800">{label}</span>
            <strong className="min-w-0 flex-1 wrap-anywhere">{text}</strong>
            <button type="button" className="shrink-0 cursor-pointer text-xs tracking-[0.04em] underline" aria-label={"编辑" + label} onClick={() => edit(id)}>编辑</button>
          </div>)}
      </> },
    ]} />;
}

const CODE_STEPPER_USAGE = `<Stepper total={5} current={3} />`;

const CODE_PAGEDOT_USAGE = `<PageDot active>1</PageDot>
<PageDot onClick={() => {}}>2</PageDot>
<PageDot>...</PageDot>`;

const PAGINATION_PROPS: ApiTableRow[] = [
  { attr: "boundaries", type: "boolean", defaultValue: "false", description: "空间允许时保留首尾页，围绕当前页展开。" },
  { attr: "locale", type: "'zh' | 'en'", defaultValue: "'zh'", description: "前后翻页与当前页的可访问名称。" },
  { attr: "motion", type: "'auto' | 'none'", defaultValue: "'auto'", description: "选中背景平滑移动；none 立即切换。" },
  { attr: "totalPages", type: "number", defaultValue: "—", description: "总页数。" },
  { attr: "currentPage", type: "number", defaultValue: "—", description: "当前页码（1-based）。" },
  { attr: "onPageChange", type: "(page: number) => void", defaultValue: "—", description: "切换页码回调。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "选中页主色。" },
  { attr: "className", type: "string", defaultValue: "—", description: "额外 className。" },
];

const STEPPER_PROPS: ApiTableRow[] = [
  { attr: "total", type: "number", defaultValue: "—", description: "步骤总数。" },
  { attr: "current", type: "number", defaultValue: "1", description: "当前完成到第几步（active 胶囊数量）。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "active 胶囊颜色。" },
  { attr: "className", type: "string", defaultValue: "—", description: "额外 className。" },
];

const PAGEDOT_PROPS: ApiTableRow[] = [
  { attr: "children", type: "ReactNode", defaultValue: "—", description: "显示内容，通常是数字或 \"...\"。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "active 态主色。" },
  { attr: "active", type: "boolean", defaultValue: "false", description: "是否选中态（实心填充）。" },
  { attr: "onClick", type: "() => void", defaultValue: "—", description: "点击回调。传了就渲染成 button，没传是 span。" },
];

export default function PaginationStepperCasePage() {
  const [page, setPage] = useState(3);

  return (
    <div className="flex flex-col gap-10">
      <PageHeading
        title="分页与步骤"
        hint="翻页、步骤条和单个页码点是三件东西。主色相同，不单独再摆一套颜色。"
      />

      <Section title="用法" description="分页用总页数和当前页驱动。点击后通过 onPageChange 更新。">
        <SubSection title="导入" stack>
          <CodeBlock code={CODE_IMPORT} />
        </SubSection>
        <SubSection title="最小示例" stack>
          <DocExample id="pagination" title="Pagination" summary="当前页可以点击切换。" code={CODE_PAGINATION_USAGE}>
            <Pagination totalPages={10} currentPage={page} onPageChange={setPage} />
          </DocExample>
        </SubSection>
      </Section>

      <Section title="例子" description="步骤条表示流程走到哪一步。页码点是分页里的一个位置，省略号不可点。">
        <DocExample id="runpages" apiId="pagination" title="运行记录分页" summary="切换每页条数会回到第一页。点击末页可查看不足一页的记录。" code={CODE_RUNPAGES} minHeight={435}>
          <RunPagesDemo />
        </DocExample>
        <ExampleGrid minItemWidth={420}>
          <DocExample id="setupform" apiId="stepperform" title="工作区设置（StepperForm）" summary="按回车继续。核对时可返回修改，确认只在当前示例生效。" code={CODE_SETUP} minHeight={410}>
            <SetupDemo />
          </DocExample>
          <DocExample id="stepper" title="Stepper" summary="current 是已经到达的步数。" code={CODE_STEPPER_USAGE}>
            <Stepper total={5} current={3} />
          </DocExample>
          <DocExample id="pagedot" title="PageDot" summary="选中是实心。传入 onClick 才能点击，省略号保持纯展示。" code={CODE_PAGEDOT_USAGE}>
            <PageDot active>1</PageDot>
            <PageDot onClick={() => {}}>2</PageDot>
            <PageDot>...</PageDot>
          </DocExample>
        </ExampleGrid>
      </Section>

      <Section title="API" description="三个组件都有 color。分页负责页码，步骤条负责进度，页码点负责单个位置。">
        <ApiBlock id="pagination" title="Pagination" rows={PAGINATION_PROPS} />
        <ApiBlock id="stepperform" title="StepperForm" rows={[
          { attr: "steps", type: "StepperFormProps['steps']", defaultValue: "—", description: "按顺序提供唯一 id、标签、标题和内容。validate 返回错误文字时停留在当前步。请在外部保存字段值。" },
          { attr: "onComplete", type: "() => void", defaultValue: "—", description: "最终确认通过后同步调用。" },
          { attr: "success", type: "ReactNode", defaultValue: "—", description: "完成后显示的内容。重新开始时保留已填信息。" },
        ]} />
        <ApiBlock id="stepper" title="Stepper" rows={STEPPER_PROPS} />
        <ApiBlock id="pagedot" title="PageDot" rows={PAGEDOT_PROPS} />
      </Section>
    </div>
  );
}
