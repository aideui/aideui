"use client";

import { useEffect, useRef, useState } from "react";
import { Button, DeepResearchProgress, EmailDraft, FileUpload, type FileItem } from "@aideui/core";

const sections = [
  { id: "models", title: "常见定价模式", summary: "席位费逐步转向套餐额度加超量计费", words: 580, citations: 6 },
  { id: "platforms", referenceIds: ["github"], title: "主流平台如何收费", summary: "企业版包含智能体功能，按需购买额外额度", words: 520, citations: 5 },
  { id: "outcomes", referenceIds: ["salesforce"], title: "按结果付费", summary: "按解决的工单数结算，先明确验收方式", words: 410 },
  { id: "cost", referenceIds: ["billing"], title: "模型成本与利润率", summary: "单次推理的成本随上下文长度而变", words: 460 },
  { id: "advice", title: "定价建议", summary: "用订阅覆盖固定成本，为高频使用设置阶梯价", words: 380 },
];
const sources = [
  { id: "billing", title: "AI 产品如何计费", domain: "stripe.com", sectionId: "models", excerpt: "从按席位付费到按量计费，比较不同定价方式。" },
  { id: "github", title: "Copilot 高级请求", domain: "github.blog", sectionId: "models" },
  { id: "figma", title: "各套餐中的 AI 额度", domain: "figma.com", sectionId: "models" },
  { id: "vercel", title: "v0 转向额度计费", domain: "vercel.com", sectionId: "models" },
  { id: "salesforce", title: "Agentforce 定价", domain: "salesforce.com", sectionId: "platforms" },
  { id: "hubspot", title: "Breeze 智能体与额度", domain: "hubspot.com", sectionId: "platforms" },
  { id: "notion", title: "商业版中的 Notion AI", domain: "notion.com", sectionId: "platforms" },
  { id: "linear", title: "Linear 中的智能体", domain: "linear.app", sectionId: "platforms" },
  { id: "tips", title: "AI 定价的十个技巧", domain: "medium.com", sectionId: "outcomes", skipped: true },
  { id: "fin", title: "Fin 按解决量收费", domain: "intercom.com", sectionId: "outcomes" },
  { id: "report", title: "智能体定价报告", domain: "gartner.com · PDF", sectionId: "outcomes" },
  { id: "openai", title: "API 价格", domain: "openai.com", sectionId: "cost" },
  { id: "claude", title: "Claude 价格", domain: "claude.com", sectionId: "cost" },
  { id: "gemini", title: "Gemini API 价格", domain: "ai.google.dev", sectionId: "cost" },
  { id: "yc", title: "以人工成本为定价参考", domain: "ycombinator.com", sectionId: "advice" },
];

function researchIcon(id: string) {
  const tile = "grid size-full place-items-center";
  switch (id) {
    case "billing": return <span className={tile + " bg-fg-violet-600 text-white"}>S</span>;
    case "figma": return <svg viewBox="0 0 24 24" className="size-full">
      <rect x="6" y="3" width="12" height="6" rx="3" className="fill-fg-red-500"/>
      <circle cx="9" cy="12" r="3" className="fill-fg-violet-500"/><circle cx="15" cy="12" r="3" className="fill-fg-cyan-500"/>
      <circle cx="9" cy="18" r="3" className="fill-fg-green-500"/>
    </svg>;
    case "vercel": return <svg viewBox="0 0 24 24" className="size-full fill-current"><path d="M4 18 12 5 20 18Z"/></svg>;
    case "salesforce": return <svg viewBox="0 0 24 24" className="size-full fill-fg-cyan-500"><circle cx="8" cy="12" r="5"/><circle cx="12" cy="10" r="5"/><circle cx="16" cy="12" r="5"/><circle cx="12" cy="14" r="5"/></svg>;
    case "hubspot": return <svg viewBox="0 0 24 24" className="size-full text-fg-red-500" stroke="currentColor" fill="none" strokeWidth="2"><circle cx="14" cy="13" r="4"/><path d="M14 9V4M11 10 5 5M11 16 7 20"/></svg>;
    case "notion": return <span className="rounded-sm px-0.5 font-serif leading-tight ring-1 ring-current">N</span>;
    case "linear": return <span className="size-3/5 rounded-full bg-fg-violet-500"/>;
    case "tips": return <span className={tile + " bg-fg-black text-background"}>M</span>;
  }
}

export function ResearchDemo({ preview = false }: { preview?: boolean } = {}) {
  const [count, setCount] = useState(4);
  const [stopped, setStopped] = useState(false);
  const [reading, reorder] = useState(sources);
  const [open, show] = useState(false);
  const chapters = sections.map(section => {
    const deeper = reading.some(source => source.id === "extra-" + section.id);
    const assigned = reading.filter(item => item.sectionId === section.id && !item.skipped);
    const processed = reading.slice(0, count);
    const read = assigned.filter(item => processed.includes(item)).length;
    const draftWords = !read ? 0 : section.id === "platforms" && !deeper ? [0, 170, 310, 430, 520][read] :
      Math.round(section.words * read / assigned.length);
    return { ...section, draftWords, deeper, citations: deeper && section.citations ? section.citations + 1 : section.citations };
  });
  useEffect(() => {
    if (preview || stopped || count >= reading.length) return;
    const timer = setTimeout(() => setCount(count + 1), 1600);
    return () => clearTimeout(timer);
  }, [count, stopped, reading, preview]);
  return <div inert={preview} className={preview ? "w-full max-w-[756px] [&_*]:animate-none! [&_*]:transition-none!" : "flex w-full max-w-[756px] flex-col items-center gap-3"}>
    <DeepResearchProgress motion={preview ? "none" : "auto"} title="调研助手" model="Claude Opus 5.5" sources={reading.map(item => ({ ...item, icon: researchIcon(item.id) }))} sections={chapters} onOpen={() => show(true)} completed={count} elapsedSeconds={69 + Math.round(count * 1.5)}
      stopped={stopped} onStop={() => setStopped(true)} onExplore={id => {
        const pending = reading.slice(count);
        const title = sections.find(section => section.id === id)?.title;
        const extra = { id: "extra-" + id, title: title + " · 补充访谈", domain: "调研组", sectionId: id };
        reorder([...reading.slice(0,count),...pending.filter(item => item.sectionId === id),extra,...pending.filter(item => item.sectionId !== id)]);
      }} />
    {stopped && <Button size="sm" onClick={() => setStopped(false)}>继续调研</Button>}
    {open && <article aria-label="调研报告" className="w-full space-y-3 rounded-xl bg-background p-4 text-[13px] text-fg-grey-700 ring-1 ring-fg-grey-200">
      {chapters.map(section => <div key={section.id}><h4 className="font-medium text-fg-black">{section.title}</h4>
        <p className="mt-0.5 text-xs leading-[18px]">{section.summary}</p><p className="mt-0.5 text-xs leading-[18px]">来源 · {reading.filter(source => (source.sectionId === section.id || section.referenceIds?.includes(source.id)) && !source.skipped).map(source => source.title).join("、")}</p></div>)}
      <Button size="sm" onClick={() => show(false)}>收起报告</Button>
    </article>}
    {count === reading.length && <Button size="sm" onClick={() => { show(false); reorder(sources); setCount(0); }}>重新调研</Button>}
  </div>;
}

type Transfer = FileItem & { startedAt?: number; duration?: number; simulateFailure?: boolean };
function transfer(id: string, name: string, size: string, duration = 3, simulateFailure = false): Transfer {
  return { id, name, size, startedAt: performance.now(), state: "uploading", progress: 0, remainingSeconds: duration, duration, simulateFailure };
}

export function DropzoneDemo({ preview = false }: { preview?: boolean } = {}) {
  const serial = useRef(0);
  const [files, setFiles] = useState<Transfer[]>([]);
  const [phase, setPhase] = useState<"start" | "drag" | "demo" | "manual">("start");
  const active = files.some(file => file.state === "uploading");
  useEffect(() => {
    if (preview || phase === "manual") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => { if (media.matches) setPhase("manual"); };
    media.addEventListener("change", stop);
    const timer = setTimeout(() => {
      if (phase === "start") { setPhase(media.matches ? "manual" : "drag"); return; }
      if (phase === "demo") {
        setFiles([]);
        setPhase("start");
        return;
      }
      setFiles([
        transfer(String(++serial.current), "第三季度董事会报告.pdf", "4.2 MB", 3.2),
        transfer(String(++serial.current), "商品主图.png", "2.6 MB", 4),
        transfer(String(++serial.current), "2027 年预算.xlsx", "680 KB", 3.6, true),
        { id: String(++serial.current), name: "产品演示.mp4", size: "32 MB", state: "error", errorMessage: "文件过大，最大 25 MB", retryable: false },
      ]);
      setPhase(media.matches ? "manual" : "demo");
    }, phase === "start" ? 700 : phase === "drag" ? 1100 : 10000);
    return () => { clearTimeout(timer); media.removeEventListener("change", stop); };
  }, [phase, preview]);
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      const now = performance.now();
      setFiles(items => items.map(file => {
        if (file.state !== "uploading" || file.startedAt === undefined) return file;
        const duration = file.duration ?? 3;
        const progress = Math.min(100, Math.max(0, now - file.startedAt) / (duration * 10));
        if (file.simulateFailure && progress >= 62) return { ...file, state: "error", errorMessage: "连接中断", progress: 62 };
        return { ...file, progress, remainingSeconds: duration * (1 - progress / 100), state: progress >= 100 ? "success" : "uploading" };
      }));
    }, 100);
    return () => clearInterval(timer);
  }, [active]);
  const interrupt = () => setPhase("manual");
  return <div inert={preview} className={preview ? "w-full max-w-[520px] [&_*]:animate-none! [&_*]:transition-none!" : "w-full max-w-[520px] sm:min-h-[544px]"} onFocusCapture={interrupt} onPointerDownCapture={interrupt} onDragEnterCapture={interrupt} onDropCapture={interrupt} onClickCapture={interrupt} onChangeCapture={interrupt}>
    <FileUpload dropzone previewCount={phase === "drag" ? 4 : 0} files={files}
      accept={[".pdf",".png",".jpg",".jpeg",".xlsx",".docx",".csv",".mp4"]} maxSize={25 * 1024 * 1024}
      hint="支持 PDF、PNG、JPG 等 · 每个文件最大 25 MB" onClear={() => setFiles([])}
      emptyAction={phase === "manual" && <button type="button" className="cursor-pointer rounded-md px-2 py-1 tracking-[0.04em] hover:bg-fg-grey-100 focus-visible:outline-accent" onClick={() => setPhase("drag")}>自动播放示例</button>}
      onUpload={list => {
        const added = Array.from(list, file => transfer(String(++serial.current), file.name, file.size >= 1048576 ? (file.size / 1048576).toFixed(1) + " MB" : Math.ceil(file.size / 1024) + " KB"));
        setFiles(items => [...items, ...added]);
      }}
      onRetry={id => {
        const file = files.find(item => item.id === id);
        if (!file) return;
        const retry = transfer(id, file.name, file.size);
        setFiles(items => items.map(item => item.id === id ? retry : item));
      }}
      onRemove={id => setFiles(items => items.filter(file => file.id !== id))} />
  </div>;
}

export function EmailDraftDemo({ preview = false }: { preview?: boolean } = {}) {
  const quote = useRef<HTMLDialogElement>(null);
  const [revision, setRevision] = useState(0);
  const [sent, setSent] = useState("");
  const draft = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (revision && !preview) draft.current?.querySelector<HTMLButtonElement>('[aria-haspopup="listbox"]')?.focus();
  }, [revision, preview]);
  return <div ref={draft} inert={preview || undefined} className="flex w-full max-w-[520px] flex-col items-center gap-3">
    <EmailDraft motion={preview ? "none" : "auto"} key={revision} subject="请核对年度续订报价" attachments={["续订报价.pdf"]} agent="续订助手"
      record={{ reference: "SUB-1182", account: "远航物流", badge: "5 天后续订", amount: "¥8,900" }}
      recipients={[{ id: "lin", name: "林晓", email: "lin@example.com" }, { id: "chen", name: "陈雨", email: "chen@example.com" }]}
      tones={[{ id: "friendly", label: "友好" }, { id: "brief", label: "简短" }, { id: "formal", label: "正式" }]}
      compose={({ name }, { id }) => id === "brief" ? name + "，年度方案将于 10 月 9 日续订，费用为 8,900 元。查看报价"
        : id === "formal" ? name + "，您好！贵司的年度方案将于 10 月 9 日续订，费用为人民币 8,900 元。如需调整席位或改为按月结算，烦请于续订前告知。查看报价"
          : name + "，你好！你们的成长版方案将在 10 月 9 日续订，年费是 8,900 元。如果需要增加席位或改成按月付费，直接回复这封邮件就好。请在续订前核对一下费用明细。查看报价"}
      bodyAction={{ label: "查看报价", onClick: () => quote.current?.showModal() }}
      onUndoSend={() => setSent("")}
      onSend={async message => {
        await new Promise<void>(resolve => setTimeout(resolve,600));
        setSent("本地演示 · " + message.tone.label + " · " + message.attachments.length + " 个附件");
      }} />
    {!preview && <dialog ref={quote} aria-label="续订报价" className="m-auto w-80 max-w-[90vw] rounded-xl bg-background p-5 text-sm text-foreground shadow-lg backdrop:bg-black/30">
      <strong className="text-base font-medium">远航物流 · 续订报价</strong>
      <p className="my-3">成长版年度方案于 10 月 9 日续订，年费为 8,900 元。</p>
      <Button size="sm" className="tracking-[0.04em]" onClick={() => quote.current?.close()}>关闭报价</Button>
    </dialog>}
    {sent && <><span className="text-xs leading-[18px] text-fg-grey-700">{sent}</span>
      <Button size="sm" className="tracking-[0.04em]" onClick={() => { setSent(""); setRevision(value => value + 1); }}>重新起草</Button></>}
  </div>;
}
