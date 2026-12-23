"use client";

import { useEffect, useRef, useState } from "react";
import {
  AgentCodeBlock,
  AgentDiffTable,
  AgentFlowchart,
  DropdownMenu,
  type AgentFlowNode,
  ButtonGroup,
  CommandSearch,
  ContextCards,
  InsightCards,
  RecommendationCard,
  StreamingAnswer,
  ToolCall,
  ToolCallGroup,
  type ToolCallStatus,
} from "@aideui/core";
import { ClockCircleLinear, PlusLinear, TransferVerticalLinear, BoxLinear, CodeLinear, CloudUploadLinear, DownloadLinear, HomeLinear, InfoCircleLinear, LetterLinear, SettingsBoldDuotone, UserPlusLinear, CalendarLinear, DocumentTextLinear, FolderOpenLinear, ListCheckLinear, ChatRoundLineLinear, MagniferLinear, ChartSquareLinear } from "@aideui/core/icons";
import { useReplay } from "./_use-replay";
import { StreamingAnswerDemo } from "./_streaming-demo";
import { useDemoStream } from "@/app/_demos/use-demo-stream";
import { CODE_DIFF, CODE_LINES, DIFF_ROWS } from "./_agent-data";

const strategies = [
  { id: "incremental", label: "增量同步", hint: "昨天以来只有 4% 的行发生变化。只同步变更行，预计节省 40 分钟。", confidence: "high" },
  { id: "full", label: "全量同步", hint: "逐行重建索引，预计需要 48 分钟。适用于字段结构发生变化的情况。", confidence: "review" },
  { id: "later", label: "夜间同步", hint: "将同步推迟至凌晨两点，目前还没有夜间负载数据。", confidence: "none" },
] as const;

export function RecommendationDemo({ preview = false }: { preview?: boolean } = {}) {
  const [id, select] = useState<string>("incremental");
  const [accepted, accept] = useState(false);
  const choice = strategies.find(option => option.id === id)!;
  const strategy = <strong className="font-medium text-fg-black">{choice.label}</strong>;
  const body = choice.id === "incremental"
    ? <>自昨天起，只有 4% 的数据行发生了变化。<wbr /><span className="inline-block">改用{strategy}，预计可节省 40 分钟。</span></>
    : <>{strategy}。{choice.hint}</>;
  return (
    <div inert={preview} className="w-full min-w-0 max-w-[440px] inert:[&_*]:transition-none">
      <RecommendationCard compact title="智能建议" body={body}
        confidence={choice.confidence} alternatives={[...strategies]} selectedAlternativeId={id} recommendedAlternativeId="incremental"
        onSelectAlternative={select} acceptLabel={`接受${choice.label}`} accepted={accepted}
        onAccept={() => accept(true)} onUndo={() => accept(false)} />
    </div>
  );
}

const flavorAnswers = [
  { question: "这个月哪种口味增长最快？", text: "开心果增长最快，销量从上月的 400 份升至 492 份，增长 **23%**。\n\n薄荷巧克力的周末销量也在上升，最近一个周六只比开心果少卖了 4 份。建议把周末备货分开核算。" },
  { question: "冬季哪些口味最畅销？", text: "去年冬季，开心果和薄荷巧克力合计占销量的 **77%**。其中开心果占 46%，薄荷巧克力占 31%，其余口味合计占 23%。" },
  { question: "下周六如何备货？", text: "上周六卖出 98 份开心果和 94 份薄荷巧克力。按相同客流、额外预留 10% 估算，下周六可备 **108 份开心果、104 份薄荷巧克力**。" },
];

export function StreamingAnswerDocDemo({ preview = false }: { preview?: boolean } = {}) {
  const [index, select] = useState(0);
  const answer = flavorAnswers[index];
  const stream = useDemoStream({ text: answer.text, locale: "zh", jitter: false });
  const running = stream.phase === "waiting" || stream.phase === "streaming" || stream.phase === "settling";
  const follow = flavorAnswers.filter(item => item !== answer);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const frame = body.current;
    const inner = frame?.firstElementChild;
    if (preview || !frame?.animate || !inner || typeof ResizeObserver === "undefined") return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let previous = inner.getBoundingClientRect().height;
    let animation: Animation | undefined;
    const observer = new ResizeObserver(() => {
      const height = inner.getBoundingClientRect().height;
      if (height === previous) return;
      const from = animation?.playState === "running" ? frame.getBoundingClientRect().height : previous;
      animation?.cancel();
      if (!reduce?.matches) animation = frame.animate([{ height: from + "px" }, { height: height + "px" }],
        { duration: 360, easing: "cubic-bezier(.22,1,.36,1)" });
      previous = height;
    });
    observer.observe(inner);
    return () => { observer.disconnect(); animation?.cancel(); };
  }, [preview]);
  return (
    <div inert={preview || undefined} className="mx-auto w-full min-w-0 max-w-[640px]">
      <section className="forge-surface-card @container rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200">
        <div ref={body} className="overflow-clip">
          <div className="px-5 pt-5 pb-4 @max-[380px]:px-3">
            <StreamingAnswer key={stream.runId} question={answer.question} size="sm" format="markdown"
              animation="blur" duration={420} motion={preview ? "none" : "auto"}
              text={stream.phase === "idle" ? answer.text : stream.receivedText}
              status={stream.phase === "stopped" ? "stopped" : stream.phase === "waiting" || stream.phase === "streaming" ? "streaming" : "complete"}
              onDone={() => stream.finish(stream.runId)}
              sources={[
                { name: "门店月报", domain: "各口味销量汇总", icon: <ChartSquareLinear size={14} />, note: "开心果上月售出 400 份，本月售出 492 份。" },
                { name: "收银记录", domain: "最近六个周六", icon: <ListCheckLinear size={14} />, note: "上周六开心果售出 98 份，薄荷巧克力售出 94 份。" },
                { name: "冬季复盘", domain: "去年 12 月至次年 2 月", icon: <CalendarLinear size={14} />, note: "开心果占销量的 46%，薄荷巧克力占 31%。" },
              ]}
              followUpsLabel="相关问题" followUps={follow.map(item => item.question)}
              onFollowUp={(_, i) => { stream.reset(); select(flavorAnswers.indexOf(follow[i])); }} />
          </div>
        </div>
        <footer className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-t border-fg-black/[.06] px-2">
          <button type="button" onClick={running ? stream.stop : stream.start}
            className="inline-flex h-7 cursor-pointer items-center gap-2 rounded-md px-2.5 font-medium tracking-[0.04em] shadow-xs ring-1 ring-inset ring-fg-black/[.07] hover:bg-fg-black/[.04] focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[160ms]">
            {running ? <span aria-hidden className="size-2 rounded-[2px] bg-foreground" /> :
              <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><path d="M2.5 1.5v9L10 6Z" /></svg>}
            {running ? "停止" : stream.phase === "idle" ? "播放回答" : "重新播放"}
          </button>
          <span role="status" className="pr-1 text-xs leading-4 text-fg-grey-700 tabular-nums">
            {running ? "正在回答…" : stream.phase === "stopped" ? "已停止" : stream.phase === "idle" ? "门店经营分析" : "用时 " + (stream.elapsedMs / 1000).toFixed(1) + " 秒"}
          </span>
        </footer>
      </section>
      {!preview && <details className="mt-3 min-w-0 text-[13px] text-fg-grey-700">
        <summary className="mb-2 w-fit cursor-pointer">中英文示例与网络停顿</summary>
        <StreamingAnswerDemo />
      </details>}
    </div>
  );
}

export function ContextCardsDemo({ preview = false }: { preview?: boolean } = {}) {
  return (
    <div inert={preview || undefined} className="mx-auto w-full min-w-0 max-w-[440px]">
      <ContextCards motion={preview ? "none" : "auto"} allChunksLabel="供应商准入 · 检索片段" chunks={[
        { id: "cold", title: "核验冷链认证", body: "新增乳制品供应商前，须核验冷链认证。证书过期时，暂缓加入补货流程。", sourceText: "采购人员应在首次合作前核对供应商资质，登记证书编号和有效期。新增乳制品供应商前，须核验冷链认证。证书过期时，暂缓加入补货流程。收到更新后的证书并完成复核后，再更新供应商档案。", sourceKind: "PDF", sourceLabel: "乳品供应商入驻流程 · 第 3 页" },
        { id: "trial", title: "首批到货验收", body: "到货后核对批次和运输温度。记录缺失时，通知采购负责人复核。", sourceText: "首批到货时，收货人员应按采购单核验商品编号和配送批次。到货后核对批次和运输温度。记录缺失时，通知采购负责人复核。复核完成后，在收货单中记录处理结果、经办人和复核时间。", sourceKind: "DOCX", sourceLabel: "门店收货手册 · 第 2 节" },
        { id: "record", title: "留存验收记录", body: "在供应商档案中保存验收单和温度记录，按批次归档。", sourceText: "每批货物完成验收后，收货人员应汇总随货凭证。在供应商档案中保存验收单和温度记录，按批次归档。登记供应商编号和到货日期，方便后续按批次追溯。", sourceKind: "PDF", sourceLabel: "乳品供应商入驻流程 · 第 5 页" },
      ].map(chunk => ({ ...chunk, charCount: Array.from(chunk.body).length }))} />
    </div>
  );
}

export function InsightCardsDemo({ preview = false }: { preview?: boolean } = {}) {
  const [reply, setReply] = useState("");
  return (
    <div inert={preview || undefined} className="w-full min-w-0 max-w-[440px]">
      <InsightCards motion={preview ? "none" : "auto"}
        cards={[
          { id: "weekend", title: "近六个周六的销量", body: "薄荷巧克力从 42 份增长到 94 份，与开心果的差距缩小到 4 份。", prompt: "下周六如何备货？", chart: { kind: "spark", series: [
            { name: "薄荷巧克力", values: [42, 48, 61, 74, 88, 94] },
            { name: "开心果", values: [80, 84, 86, 93, 96, 98], tone: "green" },
          ] } },
          { id: "mix", title: "坚果巧克力周销量", body: "近五周销量从 86 份降至 28 份，连续四周下滑。", prompt: "如何减少库存损耗？", chart: { kind: "bars", values: [86, 72, 54, 41, 28] } },
          { id: "share", title: "冬季销量占比", body: "开心果和薄荷巧克力合计占去年冬季销量的 77%。", prompt: "冬季主推哪些口味？", chart: { kind: "segments", items: [{ label: "开心果", pct: 46 }, { label: "薄荷巧克力", pct: 31, tone: "green" }, { label: "其他", pct: 23, tone: "yellow" }] } },
        ]}
        onIndexChange={() => setReply("")}
        onAsk={(_, card) => setReply(card.id === "weekend" ? "按上周六销量多备 10%，建议准备 108 份开心果和 104 份薄荷巧克力。" :
          card.id === "mix" ? "下周先按 28 份备货，周三复核剩余库存，再决定是否追加。" : "优先展示开心果和薄荷巧克力，保留少量其他口味用于试吃。")}
      />
      {reply && <p role="status" className="mt-3 rounded-lg bg-background px-3 pt-2.5 pb-3 text-[13px] leading-[22px] text-foreground/[0.88] ring-1 ring-inset ring-foreground/[0.08] motion-safe:animate-[sd-forge-answer-blur_320ms_ease]">{reply}</p>}
    </div>
  );
}

export function AgentCodeBlockDemo({ preview = false }: { preview?: boolean } = {}) {
  const motion = preview ? "none" : "auto";
  return <div inert={preview || undefined} className="mx-auto grid w-full min-w-0 max-w-[480px] grid-cols-1 gap-3">
    <AgentCodeBlock motion={motion} filename="lib/reorder.ts" lines={CODE_LINES} diff={CODE_DIFF} highlightLines={[8, 9]}
      foldRanges={[{ id: "reorder", label: "reorder", startLine: 3, endLine: 10 }]} />
    <AgentCodeBlock motion={motion} filename="Bash" lineNumbers={false} lines={["pnpm test reorder", "pnpm typecheck"]} />
  </div>;
}

export function AgentDiffTableDemo({ preview = false }: { preview?: boolean } = {}) {
  const panel = useRef<HTMLDivElement>(null);
  const [round, reset] = useState(0);
  const [applied, setApplied] = useState<string[]>();
  useEffect(() => {
    if (round) panel.current?.querySelector<HTMLButtonElement>("tbody button")?.focus();
  }, [round]);
  const remaining = DIFF_ROWS.filter(row => row.change === "keep" || (row.change === "add") === applied?.includes(row.id));
  return (
    <div ref={panel} inert={preview || undefined} className="w-full min-w-0 max-w-[520px]">
      <AgentDiffTable key={round} motion={preview ? "none" : "auto"} title="口味排期" columns={[{ key: "flavor", label: "口味" }, { key: "scoops", label: "每周销量" }, { key: "action", label: "操作" }]} rows={DIFF_ROWS} onApply={setApplied} />
      {applied && <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[13px] leading-5 text-fg-grey-700 motion-safe:animate-[forge-fade-up_320ms_ease-out]">
        <span>排期预览 · {remaining.map(row => row.cells.flavor).join("、")}</span>
        <button type="button" className="cursor-pointer rounded-md px-2.5 py-1 font-medium tracking-[0.04em] text-fg-black ring-1 ring-inset ring-foreground/10 hover:bg-fg-grey-100 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[160ms]"
          onClick={() => { setApplied(undefined); reset(round + 1); }}>重新审核</button>
      </div>}
    </div>
  );
}

const safeBranch = "库存充足";
const riskBranch = "存在风险";
const stockSteps: AgentFlowNode[] = [
  { id: "spike", kind: "trigger", title: "汇总周末销量", detail: "周末销售报表", icon: <ChartSquareLinear size={14} />, body: "薄荷巧克力卖出 94 份，超过 80 份。", elapsed: "0.2s" },
  { id: "stock", kind: "action", title: "核对库存和交期", detail: "库存系统", icon: <BoxLinear size={14} />, body: "查询可用库存和供应商的交货周期。", elapsed: "1.3s" },
  { id: "check", kind: "condition", title: "是否存在缺货风险？", detail: "交货周期超过 5 天", body: "华丰食品的交货周期为 7 天，超过 5 天。", elapsed: "1.0s" },
  { id: "record", branch: safeBranch, kind: "action", title: "登记库存", detail: "门店台账", body: "记录当前库存，不新增采购需求。" },
  { id: "remind", branch: safeBranch, kind: "action", title: "安排复查", detail: "下周一", icon: <ClockCircleLinear size={14} />, body: "提醒门店下周复核可售天数。" },
  { id: "target", branch: riskBranch, kind: "action", title: "估算补货量", detail: "销量与安全库存", icon: <ChartSquareLinear size={14} />, body: "按交期和库存缺口估算补货量。", elapsed: "0.8s" },
  { id: "source", branch: riskBranch, kind: "action", title: "核对供应商", detail: "华丰食品", icon: <MagniferLinear size={14} />, body: "确认供应商和交货周期。", elapsed: "1.6s" },
  { id: "draft", branch: riskBranch, kind: "action", title: "起草补货单", detail: "补货草稿", icon: <DocumentTextLinear size={14} />, body: "建议补货 120 份，等待采购员确认。", elapsed: "0.9s" },
];

const flowOptions = [
  { title: "询问助手", detail: "阅读、整理、撰写", icon: <ListCheckLinear size={15} /> },
  { title: "发送邮件", detail: "邮箱", icon: <LetterLinear size={15} /> },
  { title: "发布消息", detail: "团队群聊", icon: <ChatRoundLineLinear size={15} /> },
  { title: "更新记录", detail: "数据库", icon: <BoxLinear size={15} /> },
  { title: "HTTP 请求", detail: "接口", icon: <CodeLinear size={15} /> },
  { title: "检查条件", detail: "核验当前步骤的输入", icon: <TransferVerticalLinear size={15} /> },
  { title: "等待", detail: "1 小时", icon: <ClockCircleLinear size={15} /> },
];

export function AgentFlowchartDemo({ preview = false }: { preview?: boolean } = {}) {
  const [steps, setSteps] = useState(stockSteps);
  const [selected, setSelected] = useState<string>();
  const [step, setStep] = useState(-1);
  const [phase, setPhase] = useState<"sample" | "idle" | "done">("sample");
  const sequence = useRef(0);
  const path = steps.filter(node => node.branch !== safeBranch);
  const running = step >= 0 && step < path.length;
  const current = running ? path[step] : undefined;
  const result = phase !== "idle" && !running;
  useEffect(() => {
    if (!running || preview) return;
    const timer = setTimeout(() => {
      if (step + 1 === path.length) {
        setSelected(current?.id);
        setPhase("done");
        setStep(-1);
      } else setStep(step+1);
    },1000);
    return () => clearTimeout(timer);
  }, [step, running, preview, path.length, current?.id]);

  const nodes = steps.map((node): AgentFlowNode => {
    const index = path.indexOf(node);
    const skipped = index === -1;
    const status = skipped ? result || step > path.findIndex(item => item.id === "check") ? "skipped" : "ready"
      : result || index < step ? "passed" : index === step ? "running" : "ready";
    return { ...node, status };
  });
  const edges = steps.flatMap((node,index) => {
    if (node.id === "check") return [safeBranch,riskBranch].map(branch => ({from:node.id,to:steps.find(item => item.branch === branch)!.id,label:branch}));
    const next = steps[index+1];
    return next && next.branch === node.branch ? [{ from:node.id, to:next.id, label:node.id === "spike" ? "销量达标" : "" }] : [];
  });
  function insert(after: AgentFlowNode, before: AgentFlowNode | undefined, option: typeof flowOptions[number]) {
    if (running || preview) return;
    const id = "extra-" + (++sequence.current);
    const node: AgentFlowNode = { ...option, id, kind:option.title === "检查条件" ? "condition" : "action",
      branch:before?.branch ?? after.branch, body:"本地测试步骤，不执行外部操作。", elapsed:"1.0s" };
    const index = before ? steps.findIndex(item => item.id === before.id) : steps.findIndex(item => item.id === after.id)+1;
    setSteps([...steps.slice(0,index),node,...steps.slice(index)]);
    setPhase("idle");
    setSelected(id);
  }
  return (
    <div inert={preview || undefined} className="mx-auto w-full min-w-0 max-w-[620px]">
      <AgentFlowchart title="补货流程" nodes={nodes} edges={edges} motion={preview ? "none" : "auto"}
        selectedId={current?.id ?? selected ?? stockSteps[0].id}
        onSelect={id => { if (running) setPhase("idle"); setStep(-1); setSelected(id); }}
        action={<button type="button" className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md pr-2.5 pl-2 text-[12.5px] font-medium tracking-[.04em] hover:opacity-85 focus-visible:outline-2 motion-safe:transition-[opacity,background-color,color] motion-safe:duration-[160ms] ${running ? "bg-background text-foreground shadow-xs ring-1 ring-foreground/10" : "bg-foreground text-background"}`}
          onClick={() => { setSelected(current?.id); setPhase("idle"); setStep(running ? -1 : 0); }}>
          <svg aria-hidden viewBox="0 0 16 16" width="13" height="13">{running ? <rect x="4" y="4" width="8" height="8" rx="2" fill="currentColor" /> : <path d="M4 3.5Q4 2 5.5 3L13 7Q14.5 8 13 9L5.5 13Q4 14 4 12.5Z" fill="none" stroke="currentColor" strokeLinejoin="round" />}</svg>
          {running ? "停止测试" : phase === "done" ? "重新测试" : "运行测试"}</button>}
        renderInsert={(after,before) => running ? null : <DropdownMenu accent="black" align="center" motion={preview ? "none" : "auto"} className="w-[248px] rounded-[10px] p-1"
          trigger={<button type="button" aria-label={after.id === "check" ? `在${before?.branch}分支开头添加步骤` : `在${after.title}后添加步骤`}
            className="grid size-5 cursor-pointer place-items-center rounded-full bg-background text-foreground/50 ring-1 ring-foreground/10 hover:scale-110 hover:text-foreground focus-visible:outline-2 aria-expanded:ring-foreground motion-safe:transition-[scale,color,box-shadow] motion-safe:duration-200"><PlusLinear size={12} /></button>}
          items={flowOptions.map(option => ({label:option.title,description:option.detail,icon:option.icon,onSelect:() => insert(after,before,option)}))}
        />}
        note={<span className="flex flex-wrap items-center gap-2">
          <span className={`shrink-0 rounded px-1.5 text-[11px] leading-[18px] font-medium tracking-[.04em] ${result ? "bg-fg-green-500/10 text-fg-green-700 dark:text-fg-green-400" : "bg-foreground/[.06]"}`}>{running ? "运行中" : result ? "通过" : "待测试"}</span>
          <span>{current ? `正在测试 ${step+1} / ${path.length} · ${current.title}` : phase === "done" && selected === path.at(-1)?.id ? "测试完成，已模拟生成草稿，未提交采购单。" : selected ? "当前节点 · " + steps.find(item => item.id === selected)?.title : `已运行 ${path.length} 步`}</span>
        </span>}
      />
    </div>
  );
}

export function CommandSearchPreview() {
  return <CommandExample preview />;
}

export function CommandSearchDemo() {
  return <CommandExample />;
}

function CommandExample({ preview = false }: { preview?: boolean }) {
  const [open, setOpen] = useState(true);
  const [result, setResult] = useState("");
  const launch = useRef<HTMLButtonElement>(null);
  const [reopen, setReopen] = useState(false);
  useEffect(() => { if (!open) launch.current?.focus(); }, [open]);
  return (
    <div inert={preview || undefined} className="w-full max-w-[600px]" onKeyDown={e => {
      if (preview || e.defaultPrevented || e.nativeEvent.isComposing || e.altKey || e.shiftKey || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "k") return;
      // The site search owns this shortcut outside the demo.
      e.preventDefault();
      e.stopPropagation();
      setReopen(true);
      setOpen(true);
      e.currentTarget.querySelector("input")?.focus();
    }}>
      {open ? <CommandSearch menuShortcuts showOpenShortcut motion={preview ? "none" : "auto"} placeholder="输入命令或搜索…" autoFocus={reopen}
        onDismiss={preview ? undefined : () => setOpen(false)} onAsk={query => setResult("提问草稿 · " + query)} onSelect={item => setResult("已选择 · " + item.label)}
        items={[
          { id: "draft", label: "起草周报", keywords: ["mail", "邮件"], hint: "文档", icon: <span className="flex text-fg-red-700"><DocumentTextLinear size={14} /></span>, group: "建议" },
          { id: "ask", label: "询问助手", hint: "摘要、草稿和解答", icon: <span className="flex text-fg-blue-500"><ChatRoundLineLinear size={14} /></span>, group: "建议" },
          { id: "task", label: "创建采购任务", hint: "任务", icon: <span className="flex text-fg-violet-700"><ListCheckLinear size={14} /></span>, group: "建议" },
          { id: "pos", label: "打开销售报表", hint: "文件", icon: <span className="flex text-fg-yellow-700"><FolderOpenLinear size={14} /></span>, group: "建议" },
          { id: "meet", label: "安排会议", hint: "日历", icon: <span className="flex text-fg-blue-500"><CalendarLinear size={14} /></span>, group: "建议" },
          { id: "share", label: "分享进度", hint: "项目群", icon: <span className="flex text-fg-green-700"><ChatRoundLineLinear size={14} /></span>, group: "分享" },
          { id: "save", label: "保存为页面", hint: "会议记录", icon: <DocumentTextLinear size={14} />, group: "分享" },
          { id: "plan", label: "起草项目计划", shortcut: "N", icon: <DocumentTextLinear size={16} />, group: "常用" },
          { id: "invite", label: "邀请同事", shortcut: "I", icon: <UserPlusLinear size={16} />, group: "常用" },
          { id: "upload", label: "上传文件", shortcut: "U", icon: <CloudUploadLinear size={16} />, group: "常用" },
          { id: "export", label: "导出销售报表", shortcut: "⇧ D", keywords: ["数据"], icon: <DownloadLinear size={16} />, group: "常用" },
          { id: "home", label: "首页", shortcut: "G H", icon: <HomeLinear size={16} />, group: "前往" },
          { id: "inbox", label: "收件箱", shortcut: "G I", icon: <LetterLinear size={16} />, group: "前往" },
          { id: "compare", label: "对比上季度数据", shortcut: "G R", icon: <ChartSquareLinear size={16} />, group: "前往" },
          { id: "settings", label: "设置", shortcut: "G S", icon: <SettingsBoldDuotone size={16} />, group: "前往" },
          { id: "help", label: "帮助与反馈", shortcut: "?", icon: <InfoCircleLinear size={16} />, group: "前往" },
        ]}
      /> : <button type="button" ref={launch} className="inline-flex h-9 cursor-pointer items-center rounded-lg bg-foreground px-3 text-[13px] tracking-[.04em] text-background hover:opacity-85 focus-visible:outline-2 motion-safe:transition-opacity" onClick={() => { setReopen(true); setOpen(true); }}>打开命令菜单</button>}
      {!open && result && <p className="mt-2 text-xs leading-[18px] text-fg-grey-700 [overflow-wrap:anywhere]">{result}</p>}

    </div>
  );
}

function DealsDatabase({ size }: { size: number }) {
  return <svg viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
    <ellipse cx="8" cy="4" rx="5" ry="2" />
    <path d="M3 4v8a5 2 0 0 0 10 0V4M3 8a5 2 0 0 0 10 0" />
  </svg>;
}

const pricingCalls = [
  {
    name: "search_web", icon: MagniferLinear, start: 0, end: 22, duration: 2200,
    pending: "正在搜索 2026 年 CRM 价格", done: "已搜索「CRM pricing 2026」",
    args: { query: "CRM pricing 2026 small sales team", max_results: 5 },
    result: { results: [
      { title: "HubSpot Sales Hub pricing", url: "https://www.hubspot.com/pricing/sales", price_per_seat: 90 },
      { title: "Pipedrive plans and pricing", url: "https://www.pipedrive.com/en/pricing", price_per_seat: 49 },
      { title: "Attio pricing", url: "https://attio.com/pricing", price_per_seat: 59 },
      { title: "Salesforce Starter Suite", url: "https://www.salesforce.com/sales/pricing", price_per_seat: 25 },
      { title: "Close CRM pricing", url: "https://www.close.com/pricing", price_per_seat: 49 },
    ], total: 5, cached: false },
  },
  {
    name: "fetch_page", icon: DocumentTextLinear, start: 22, end: 40, duration: 958,
    pending: "正在读取 hubspot.com/pricing", done: "已读取 hubspot.com/pricing",
    args: { url: "https://www.hubspot.com/pricing/sales", timeout_ms: 8000 },
    result: { status: 200, title: "Sales Hub Pricing", words: 2140 },
  },
  {
    name: "crm.list_deals", icon: DealsDatabase, start: 41, end: 51, duration: 947,
    pending: "正在查询谈判中的商机", done: "找到 4 个谈判中的商机",
    args: { stage: "negotiation", owner: "me", limit: 10 },
    result: { count: 4, deals: [
      { name: "北岸设计", value: 18400 }, { name: "星河科技", value: 9600 },
      { name: "东湖传媒", value: 12800 }, { name: "山川印务", value: 5600 },
    ] },
  },
];
const finalFrame = pricingCalls[pricingCalls.length - 1].end;

function ToolCallScene({ frame, preview, retry, retried }: { frame: number; preview?: boolean; retry?: () => void; retried?: boolean }) {
  const calls = pricingCalls.filter(call => frame >= call.start);
  const done = frame >= finalFrame;
  const working = !done && !retry;
  const motion = preview ? "none" : "auto";
  const label = working ? "正在使用工具…" : `已使用 ${calls.length} 个工具`;
  return <div className="flex w-full min-w-0 max-w-[460px] flex-col gap-[18px] pb-[15px]">
    <p className="w-fit max-w-[88%] self-end rounded-[18px] rounded-br-[6px] bg-foreground/[.055] px-3.5 py-2.5 text-sm leading-[1.45] text-fg-black">
      帮我们 10 人销售团队比较一下几款 CRM 的价格，再看看目前有哪些商机还在谈。
    </p>
    <ToolCallGroup variant="cards" defaultOpen className="min-h-[188px] w-full max-w-[426px]" motion={motion}
      status={done ? "success" : retry ? "error" : "running"}
      label={<span className="flex min-w-0 items-center gap-2 font-medium">
        <span aria-hidden className="isolate flex shrink-0 -space-x-1">
          {calls.map(({ name, icon: Icon }, i) => <span key={name} style={{ zIndex: calls.length - i }}
            className={`grid size-[22px] place-items-center rounded-md bg-background text-foreground/55 shadow-xs ring-1 ring-foreground/10 ${preview ? "" : "motion-safe:starting:scale-[.6] motion-safe:starting:opacity-0 motion-safe:transition-[scale,opacity] motion-safe:duration-[420ms] motion-safe:ease-[cubic-bezier(.22,1,.36,1)]"}`}>
            <Icon size={13} />
          </span>)}
        </span>
        <span role="status" className={working ? "forge-text-shimmer [animation-duration:1800ms]!" : undefined}>{label}</span>
      </span>}
      statusLabel={<span aria-live="off" className="inline-flex items-center gap-1.5 text-foreground/55">
        {retry && <span className="text-fg-red">· 1 次失败</span>}· {(frame / 10).toFixed(1)} 秒
      </span>}>
      {calls.map(({ name, icon: Icon, start, end, duration, pending, done: summary, args, result }) => {
        const finished = frame >= end;
        const failed = name === "fetch_page" ? retry : undefined;
        const progress = retried && name === "fetch_page" ? (frame - 30) / (end - 30) : (frame - start) / (end - start);
        const elapsed = Math.round(progress * duration);
        return <ToolCall key={name} name={name} motion={motion} icon={<Icon size={16} />} status={finished ? "success" : failed ? "error" : "running"}
          summary={finished ? summary : pending} args={args} result={finished ? result : undefined}
          duration={finished ? duration : elapsed} error={failed ? "请求超时，hubspot.com 在 8 秒内未响应。" : undefined}
          onRetry={failed}
          className={preview ? undefined : "motion-safe:starting:translate-y-1 motion-safe:starting:opacity-0 motion-safe:transition-[translate,opacity] motion-safe:duration-[380ms]"} />;
      })}
    </ToolCallGroup>
  </div>;
}

export function ToolCallPreview() {
  return <ToolCallScene frame={finalFrame} preview />;
}

export function ToolCallStatesDemo({ preview = false }: { preview?: boolean } = {}) {
  return preview ? <ToolCallPreview /> : <ToolCallPlayback />;
}

function ToolCallPlayback() {
  const [round, setRound] = useState(0);
  const { frame, controls, pause } = useReplay(finalFrame, 100, 0, () => setRound(value => value + 1));
  const failed = round % 2 === 1 && frame === 30;
  useEffect(() => {
    if (failed) pause(true);
  }, [failed, pause]);
  return <div className="group/calls relative w-full min-w-0 max-w-[460px]">
    <ToolCallScene key={round} frame={frame} retried={round % 2 === 1 && frame > 30} retry={failed ? () => pause(false) : undefined} />
    <div className="motion-safe:transition-opacity motion-safe:duration-[160ms] [@media(hover:hover)]:opacity-0 group-hover/calls:opacity-100 group-focus-within/calls:opacity-100 has-[details[open]]:opacity-100">
      {controls}
      <details className="mt-3 text-[13px] text-fg-grey-700">
        <summary className="w-fit cursor-pointer">其他调用状态</summary>
        <ToolCallExamples />
      </details>
    </div>
  </div>;
}

const TOOL_STATES = ["成功", "运行中", "失败重试", "待确认"] as const;

function ToolCallExamples() {
  const [state, setState] = useState(0);
  const [group, setGroup] = useState<{ status: "error" | "running" | "success"; startedAt?: number }>({ status: "error" });
  useEffect(() => {
    if (group.status !== "running") return;
    const timeout = setTimeout(() => setGroup({ status: "success" }), 1400);
    return () => clearTimeout(timeout);
  }, [group.status]);
  const [run, setRun] = useState<{ status: ToolCallStatus; startedAt?: number; note?: string }>({ status: "success" });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const later = (next: typeof run, delay: number) => { clearTimeout(timer.current); timer.current = setTimeout(() => setRun(next), delay); };
  const pick = (index: number) => {
    clearTimeout(timer.current);
    setState(index);
    const now = Date.now();
    setRun([{ status: "success" as const }, { status: "running" as const, startedAt: now }, { status: "error" as const }, { status: "awaiting-approval" as const }][index]);
  };
  const retry = () => { setRun({ status: "running", startedAt: Date.now() }); later({ status: "success", note: "重试成功" }, 1400); };
  const approve = () => { setRun({ status: "running", startedAt: Date.now() }); later({ status: "success", note: "已发起退款" }, 1200); };
  return (
    <div className="mt-3 flex w-full min-w-0 flex-col gap-4">
      <div className="max-w-full overflow-x-auto"><div className="w-fit"><ButtonGroup ariaLabel="调用状态" shape="rounded" color="black" items={TOOL_STATES.map(label => ({ label }))} activeIndex={state} onChange={pick} /></div></div>
      {state < 3 ? (
        <ToolCall
          name="export_excel"
          summary="11 月退款明细"
          status={run.status}
          startedAt={run.startedAt}
          duration={run.status === "success" ? 2310 : undefined}
          args={{ month: "2026-11", type: "refund" }}
          result={run.status === "success" ? { file: "退款明细-11月.xlsx", rows: 128, columns: ["订单编号", "商品名称", "下单日期", "退款日期", "退款金额", "退款原因"] } : undefined}
          error={run.status === "error" ? "导出服务超时（30 秒）" : undefined}
          onRetry={retry}
        />
      ) : (
        <ToolCall
          name="create_refund"
          title="发起退款"
          summary="订单 1024 · ¥860"
          status={run.status}
          startedAt={run.startedAt}
          args={{ orderId: "1024", amount: 860 }}
          result={run.status === "success" ? { refundId: "RF-3381" } : undefined}
          approvalReason="金额超过 500 元，需要你确认。"
          onApprove={approve}
          onDeny={() => setRun({ status: "denied", note: "已拒绝，没有改动" })}
        />
      )}
      <p role="status" className="text-xs text-fg-grey-700">{run.note ?? (run.status === "error" ? "点“重试”看失败后的恢复" : run.status === "awaiting-approval" ? "点“允许”或“拒绝”看结果" : " ")}</p>
      <div className="flex flex-col gap-2 border-t border-fg-grey-200 pt-4">
        <span className="font-medium text-fg-black">分组调用失败后，可单独重试导出</span>
        <ToolCallGroup count={3} status={group.status}>
          <ToolCall variant="row" name="search_orders" summary="本月退款" status="success" duration={1240} args={{ month: "2026-11" }} result={{ total: 128 }} />
          <ToolCall variant="row" name="get_customer" summary="C-20931" status="success" duration={620} args={{ id: "C-20931" }} result={{ name: "华东分公司" }} />
          <ToolCall variant="row" name="export_excel" summary="退款明细" status={group.status} startedAt={group.startedAt}
            duration={group.status === "success" ? 1400 : undefined}
            result={group.status === "success" ? { rows: 128 } : undefined}
            error={group.status === "error" ? "导出服务超时（30 秒）" : undefined}
            onRetry={() => setGroup({ status: "running", startedAt: Date.now() })} />
        </ToolCallGroup>
      </div>
    </div>
  );
}
