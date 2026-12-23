"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { BoxLinear, CheckCircleLinear, DangerTriangleLinear, ListCheckLinear, MenuDotsLinear, RefreshLinear, RestartCircleLinear } from "@aideui/core/icons";
import {
  AgentMessage,
  AgentParts,
  Approval,
  ArtifactCard,
  ChatInputBar,
  Conversation,
  DropdownMenu,
  MessageActions,
  PromptSuggestions,
  type AgentMessagePart,
  type MessageFeedback,
} from "@aideui/core";

type Turn = { id: number; role: "user" | "assistant"; text: string; alternative?: string; version?: number };

const replies: Record<string, [string, string]> = {
  "本周退款最多的商品是哪个？": [
    "本周退款最多的是**无线耳机 G1 Pro**，共 18 单，其中 11 单反馈左耳无声。",
    "无线耳机 G1 Pro 排在第一。18 单退款中，左耳无声占 11 单，建议优先核对这批耳机的质检记录。",
  ],
  "帮我写一封补货邮件": [
    "华东仓同事，你好！无线耳机 G1 Pro 目前只剩 12 件，请补货 90 件，并回复预计到货日期。谢谢！",
    "**主题：无线耳机 G1 Pro 补货申请**\n\n华东仓同事，你好！近 30 天共售出 248 件，当前库存 12 件。请确认能否补充 90 件，并告知到货时间。",
  ],
};

export function ConversationDemo({ preview = false }: { preview?: boolean } = {}) {
  const motion = preview ? "none" : "auto";
  const [turns, setTurns] = useState<Turn[]>([
    { id: 1, role: "user", text: "昨天的订单有异常吗？" },
    { id: 2, role: "assistant", text: "昨天共 1,284 单，有 **6 单支付超时**后仍未关闭。建议先核对支付回执，再处理这 6 单。",
      alternative: "需要核对 6 单支付超时的订单，约占昨天全部订单的 0.47%。其余 1,278 单未发现异常。" },
  ]);
  const [feedback, setFeedback] = useState<Record<string, MessageFeedback>>({});
  function ask(input: string) {
    const text = input.trim();
    if (!text) return;
    const [answer, alternative] = Object.hasOwn(replies, text) ? replies[text] :
      ["这份示例数据只包括订单、退款和库存。你可以问我本周哪款商品退款最多。", "目前能查到的是昨天的订单、本周的退款和华东仓库存。也可以让我起草补货邮件。"];
    setTurns(current => [...current, { id: current.length + 1, role: "user", text }, { id: current.length + 2, role: "assistant", text: answer, alternative }]);
  }
  return (
    <section inert={preview || undefined} aria-label="订单与库存" className="forge-surface-card flex h-[381px] w-full min-w-0 max-w-[420px] flex-col overflow-hidden rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200">
      <header className="flex h-[49px] shrink-0 items-center gap-2 border-b border-fg-black/[.06] px-4">
        <h3 className="font-medium tracking-[0.04em]">订单与库存</h3>
        <span className="text-xs leading-4 text-fg-grey-700 tabular-nums">{turns.length} 条消息</span>
      </header>
      <Conversation motion={motion} followKey={turns.length}>
        {turns.map(turn => {
          if (turn.role === "user") return <AgentMessage key={turn.id} role="user" name="我" layout="thread" motion={motion}>{turn.text}</AgentMessage>;
          const version = turn.version ?? 0;
          const text = version ? turn.alternative ?? turn.text : turn.text;
          const key = turn.id + "-" + version;
          const choose = (index: number) => setTurns(current => current.map(item => item.id === turn.id ? { ...item, version: index } : item));
          return <AgentMessage key={turn.id} role="assistant" name="运营助手" layout="thread" motion={motion} time={turn.id === turns.length ? "刚刚" : undefined}
            actions={<MessageActions copyText={text.replaceAll("**", "")} onRetry={() => choose(1 - version)}
              versions={turn.version === undefined ? undefined : { current: version, total: 2, onChange: choose }}
              feedback={feedback[key] ?? null} onFeedback={value => setFeedback(current => ({ ...current, [key]: value }))} />}>
            <AgentParts key={key} size="sm" className={preview || turn.version === undefined ? undefined : "motion-safe:animate-[forge-fade-up_320ms_cubic-bezier(.22,1,.36,1)]"} parts={[{ type: "text", text, state: "done" }]} />
          </AgentMessage>;
        })}
        <PromptSuggestions size="sm" suggestions={Object.keys(replies)} onSelect={ask}
          className={(preview ? "" : "motion-safe:animate-[forge-fade-up_420ms_cubic-bezier(.22,1,.36,1)_860ms_both] ") + "[&_button]:min-h-7 [&_button]:border-fg-black/[.08] [&_button]:px-2 [&_button]:py-[3px] [&_button]:leading-5 [&_button]:tracking-normal [&_button]:duration-[160ms] [&_button]:focus-visible:outline-2"} />
      </Conversation>
      <div className="shrink-0 pt-1 pr-2.5 pb-2.5 pl-4">
        <ChatInputBar motion={motion} inputLabel="问运营助手" placeholder="问运营助手…" onSend={ask} sendOnEnter showAttachment={false} color="black"
          className="rounded-md focus-within:ring-1 focus-within:ring-foreground [&_.forge-composer-surface]:flex-nowrap [&_.forge-composer-surface]:rounded-md [&_.forge-composer-surface]:p-0 [&_.forge-composer-surface]:shadow-none [&_.forge-composer-surface]:outline-none [&_.forge-composer-send]:size-7 [&_.forge-composer-send]:rounded-md [&_.forge-composer-send]:duration-[180ms] [&_.forge-composer-input-wrap]:min-w-0 [&_input]:text-[13px] [&_input]:leading-5 [&_.forge-quick-placeholder]:text-[13px]" />
      </div>
    </section>
  );
}

const inventoryRows = [
  ["商品编号", "仓库", "现有库存", "近30天销量", "建议补货量"],
  ["G1-PRO", "华东仓", "12", "248", "90"],
];
const inventoryCsv = "data:text/csv;charset=utf-8," + encodeURIComponent("\uFEFF" + inventoryRows.map(row => row.join(",")).join("\r\n"));
const partsExample: AgentMessagePart[] = [
  { type: "reasoning", text: "按近 30 天销量计算日均需求，备足约 12 天的用量，再按每箱 10 件向上取整。", state: "done" },
  { type: "tool-getInventory", toolCallId: "call-1", state: "output-available", input: { sku: "G1-PRO" }, output: { stock: 12, warehouse: "华东仓" } },
  { type: "tool-getSales", toolCallId: "call-2", state: "output-available", input: { sku: "G1-PRO", days: 30 }, output: { sold: 248 } },
  { type: "text", text: "建议华东仓补货 **90 件**。近 30 天卖出 248 件，现有 12 件库存只够约 1.5 天。按整箱补货后，可覆盖约 12 天的需求。", state: "done" },
  { type: "source-url", sourceId: "s1", url: "/templates/ecommerce/products", title: "商品库存" },
  { type: "file", mediaType: "text/csv", url: inventoryCsv, filename: "补货清单.csv" },
];

const focusFilePreview = (node: HTMLElement | null) => node?.focus();

const inventoryToolMeta = {
  "call-1": { icon: <BoxLinear size={16} />, summary: "华东仓 · G1-PRO 库存", duration: 1200 },
  "call-2": { icon: <ListCheckLinear size={16} />, summary: "G1-PRO 近 30 天销量", duration: 1900 },
};

export function PartsDemo({ preview = false }: { preview?: boolean } = {}) {
  const [custom, setCustom] = useState(false);
  const [file, setFile] = useState<{ url: string; filename?: string }>();
  const opener = useRef<HTMLElement | null>(null);
  const close = () => {
    setFile(undefined);
    opener.current?.focus({ preventScroll: true });
  };
  return (
    <section inert={preview || undefined} aria-label="补货助手" className="flex w-full min-w-0 max-w-[460px] flex-col gap-3 text-[13px] leading-5 text-fg-black">
      <h3 className="mb-1.5 w-fit max-w-[88%] self-end rounded-[18px] rounded-br-[6px] bg-foreground/[.055] px-3.5 py-2.5 text-sm leading-[1.45] font-normal">华东仓的 G1 Pro 耳机需要补多少货？</h3>
      <AgentParts parts={partsExample} motion={preview ? "none" : "auto"} toolMeta={inventoryToolMeta}
        onOpenFile={part => {
          opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          setFile(part);
        }}
        renderTool={custom ? { getInventory: part => {
          const output = part.output as { stock: number; warehouse: string };
          return <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-background px-3.5 py-2.5 shadow-xs ring-1 ring-inset ring-foreground/10 motion-safe:animate-[forge-ledger-fade_240ms_ease]">
            <div><div className="font-medium">{output.warehouse} · 可用库存</div><div className="mt-0.5 font-mono text-xs leading-[18px] text-fg-grey-700">G1-PRO</div></div>
            <div><span className="text-xl font-medium tabular-nums">{output.stock}</span> 件</div>
          </div>;
        } } : undefined}
      />
      {file && <section aria-label="文件预览" tabIndex={-1} ref={focusFilePreview} className="min-w-0 space-y-2 rounded-[10px] bg-fg-grey-50 px-3.5 py-3 focus-visible:outline-2 motion-safe:animate-[forge-ledger-fade_240ms_ease]" onKeyDown={event => { if (event.key === "Escape") close(); }}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-auto font-medium">{file.filename}</span>
          <a className="rounded-md px-2 py-1 text-xs leading-5 hover:bg-fg-grey-100 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[160ms]" href={file.url} download={file.filename}>下载 CSV</a>
          <button type="button" className="cursor-pointer rounded-md px-2 py-1 text-xs leading-5 hover:bg-fg-grey-100 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[160ms]" onClick={close}>关闭</button>
        </div>
        <div role="region" aria-label="补货明细" tabIndex={0} className="overflow-x-auto focus-visible:outline-2"><table className="w-full text-left whitespace-nowrap tabular-nums">
          <thead><tr>{inventoryRows[0].map(name => <th key={name} className="pr-3 font-normal text-fg-grey-700">{name}</th>)}</tr></thead>
          <tbody><tr>{inventoryRows[1].map(value => <td key={value} className="pr-3">{value}</td>)}</tr></tbody>
        </table></div>
      </section>}
      <footer className="flex flex-wrap items-center gap-1 border-t border-foreground/10 pt-2 text-xs leading-5 tracking-[0.04em]">
        <span className="mr-auto text-fg-grey-700">库存查询结果</span>
        {["工具调用", "库存卡片"].map((label, i) => <button key={label} type="button" aria-pressed={custom === Boolean(i)}
          onClick={() => setCustom(Boolean(i))} className="cursor-pointer rounded-md px-2.5 py-1 font-medium text-fg-grey-700 hover:bg-fg-grey-50 focus-visible:outline-2 aria-pressed:bg-foreground aria-pressed:text-background motion-safe:transition-colors motion-safe:duration-[160ms]">{label}</button>)}
      </footer>
    </section>
  );
}

const report = "# 十一月运营周报\n\n11 月 23 日至 29 日，累计处理订单 8,628 单。无线耳机 G1 Pro 退款 18 单，其中 11 单反馈左耳无声。\n\n## 下周跟进\n\n- 核对问题批次的质检记录\n- 华东仓补货 90 件";
const chart = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="132" viewBox="0 0 360 132">
  <rect width="360" height="132" rx="8" fill="white"/>
  <g font-family="sans-serif" font-size="13" fill="#262626">
    <text x="12" y="25">左耳无声</text><text x="12" y="65">连接中断</text><text x="12" y="105">其他</text>
    <rect x="86" y="13" width="220" height="14" rx="3"/><text x="314" y="25">11</text>
    <rect x="86" y="53" width="80" height="14" rx="3" fill="#666"/><text x="174" y="65">4</text>
    <rect x="86" y="93" width="60" height="14" rx="3" fill="#888"/><text x="154" y="105">3</text>
  </g>
</svg>`;
const outputs = [
  { title: "十一月运营周报.md", kind: "document", meta: "Markdown · 11 月 23 日至 29 日", mime: "text/markdown", content: report },
  { title: "退款原因分析.svg", kind: "image", meta: "SVG · 18 单退款", mime: "image/svg+xml", content: chart },
  { title: "渠道对账.csv", kind: "table", meta: "CSV · 2 个渠道", mime: "text/csv", content: "渠道,订单数\n线上商城,6280\n线下门店,2348" },
] as const;

function downloadOutput(file: typeof outputs[number]) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([file.content], { type: file.mime + ";charset=utf-8" }));
  link.download = file.title;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function ArtifactDemo({ preview = false }: { preview?: boolean } = {}) {
  const id = useId();
  const heading = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(true);
  const [ready, setReady] = useState([false, true, false]);
  const [opened, open] = useState<number>();
  const count = ready.filter(Boolean).length;
  const percent = Math.round(100 * count / outputs.length);
  const state = !ready[2] ? "渠道连接超时" : !ready[0] ? "周报生成中…" : "全部完成";
  const motion = preview ? "none" : "auto";
  const action = "inline-flex min-h-[26px] cursor-pointer items-center gap-1.5 rounded-full bg-foreground/[0.055] pr-2.5 pl-2 tracking-[0.04em] text-foreground/90 hover:bg-foreground/10 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-200";
  function reset() {
    open(undefined);
    setReady([false, true, false]);
    setExpanded(true);
    heading.current?.focus();
  }
  function finish(index: number) {
    setReady(current => current.map((value, i) => value || index === i));
    heading.current?.focus();
  }
  return <section inert={preview || undefined} aria-label="运营周报文件"
    className="@container mx-auto w-full min-w-0 max-w-[360px] rounded-2xl bg-background text-[13px] leading-5 text-foreground/[0.88] shadow-[0_1px_2px_#00000008,0_6px_16px_#00000008] ring-1 ring-foreground/[0.06]"
    onKeyDown={event => {
      if (event.key !== "Escape" || event.defaultPrevented || !event.currentTarget.contains(event.target as Node)) return;
      if (opened !== undefined && expanded) {
        event.currentTarget.querySelector<HTMLButtonElement>('[data-artifact-status] button[aria-expanded="true"]')?.focus();
        open(undefined);
      }
      else if (expanded) { setExpanded(false); heading.current?.focus(); }
      else return;
      event.preventDefault();
      event.stopPropagation();
    }}>
    <header className="relative flex min-h-[50px] items-center gap-2.5 pt-3 pr-[42px] pb-3.5 pl-3">
      <h3 className="min-w-0 flex-1">
        <button ref={heading} type="button" aria-expanded={expanded} aria-controls={`${id}-files`} onClick={() => setExpanded(!expanded)}
          className="flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-lg text-left font-medium focus-visible:outline-2">
          <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-[7px] bg-foreground/[0.07] text-foreground"><BoxLinear size={16} /></span>
          <span className="truncate tracking-[0.04em]">运营周报</span>
        </button>
      </h3>
      <div className="flex shrink-0 items-center gap-2 text-xs leading-4 tabular-nums text-foreground/55">
        <progress className="sr-only" aria-label="文件生成进度" value={count} max={outputs.length} />
        <span aria-hidden className="h-1.5 w-16 overflow-hidden rounded-full bg-foreground/[0.07] @max-[250px]:w-9">
          <span className="block h-full overflow-hidden rounded-full bg-foreground motion-safe:transition-[width] motion-safe:duration-[600ms]" style={{ width: `${percent}%` }}>
            {!preview && !ready[0] && <span className="block size-full bg-[linear-gradient(110deg,transparent_40%,var(--background)_50%,transparent_60%)] bg-[length:200%_100%] opacity-40 motion-safe:animate-[forge-shimmer_1600ms_linear_infinite]" />}
          </span>
        </span>
        <span className="min-w-[30px] text-right">{percent}%</span>
      </div>
      <DropdownMenu accent="black" align="end" motion={motion} items={[
        { label: expanded ? "收起文件" : "展开文件", onSelect: () => setExpanded(!expanded) },
        { label: "重新演示", onSelect: reset },
      ]} trigger={<button type="button" aria-label="更多操作" className="absolute top-2.5 right-2 grid size-7 cursor-pointer place-items-center rounded-lg text-foreground/55 hover:bg-foreground/5 focus-visible:outline-2 aria-expanded:bg-foreground/5 motion-safe:transition-colors motion-safe:duration-[160ms]"><MenuDotsLinear size={16} /></button>} />
    </header>
    <div id={`${id}-files`} inert={!expanded || undefined} aria-hidden={!expanded || undefined}
      className={`grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-[460ms,200ms] ${expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
      <div className="min-h-0 overflow-hidden">
        <ol className="px-3.5 pb-3">
          {outputs.map((file, index) => {
            const status = ready[index] ? "ready" : index === 0 ? "generating" : "error";
            const panel = `${id}-preview-${index}`;
            return <li key={file.title} className="relative pl-[34px] @max-[300px]:pl-6">
              <span aria-hidden className="absolute inset-y-0 left-3.5 flex justify-center @max-[300px]:left-2">
                {index < outputs.length - 1 && <span className={`absolute top-5 h-full w-px origin-top bg-foreground/20 ${preview ? "" : "motion-safe:transition-transform motion-safe:duration-[640ms] motion-safe:starting:scale-y-0"}`} />}
                <span key={status} className={`absolute top-[17px] size-1.5 rounded-full ring-2 ring-background ${status === "error" ? "bg-fg-red" : "bg-foreground"} ${preview ? "" : "motion-safe:animate-[forge-checklist-pop_260ms_ease-out]"}`}>
                  {status === "generating" && <span className={`absolute -inset-1 rounded-full border border-foreground/20 border-t-foreground ${preview ? "" : "motion-safe:animate-spin motion-safe:[animation-duration:900ms]"}`} />}
                </span>
              </span>
              <ArtifactCard title={file.title} kind={file.kind} meta={file.meta} variant="row" motion={motion} status={status}
                expanded={opened === index} controls={panel}
                labels={{ open: opened === index ? "收起" : "预览", error: "生成失败，渠道连接超时", download: "下载" + file.title }}
                onOpen={() => open(opened === index ? undefined : index)} onDownload={() => downloadOutput(file)} />
              {opened === index && <div id={panel} role="region" aria-label={file.title + "预览"}
                className="my-2 min-w-0 rounded-lg bg-foreground/[0.04] p-2.5 text-foreground/80 motion-safe:animate-[forge-fade-up_200ms_ease-out]">
                {file.kind === "image" ? <div role="img" aria-label="左耳无声 11 单，连接中断 4 单，其他 3 单"
                  className="aspect-[360/132] bg-contain bg-no-repeat" style={{ backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(file.content)}")` }} />
                  : file.kind === "table" ? <div tabIndex={0} className="overflow-x-auto focus-visible:outline-2">
                    <table className="w-full text-left whitespace-nowrap tabular-nums">
                      <caption className="sr-only">渠道对账</caption>
                      <thead><tr>{file.content.split("\n")[0].split(",").map(name => <th key={name} scope="col" className="px-2 py-1 font-medium">{name}</th>)}</tr></thead>
                      <tbody>{file.content.split("\n").slice(1).map(row => <tr key={row}>{row.split(",").map(cell => <td key={cell} className="border-t border-foreground/10 px-2 py-1">{cell}</td>)}</tr>)}</tbody>
                    </table>
                  </div> : <pre className="overflow-auto font-sans leading-[22px] whitespace-pre-wrap wrap-anywhere">{file.content}</pre>}
              </div>}
            </li>;
          })}
        </ol>
        <dl aria-live="polite" aria-atomic="true" className="px-3.5 pt-1 pb-1.5">
          <div className="flex min-h-[26px] items-center gap-2">
            <dt className="w-20 shrink-0 tracking-[0.04em] text-foreground/60">已生成</dt>
            <dd className="flex items-center gap-2 tabular-nums"><ListCheckLinear aria-hidden size={16} />{count} / {outputs.length} 个文件</dd>
          </div>
          <div className="flex min-h-[26px] items-center gap-2">
            <dt className="w-20 shrink-0 tracking-[0.04em] text-foreground/60">状态</dt>
            <dd className={`flex items-center gap-2 ${ready[2] ? "" : "text-fg-red"}`}>
              {!ready[2] ? <DangerTriangleLinear aria-hidden size={16} /> : !ready[0] ? <RefreshLinear aria-hidden size={16} /> : <CheckCircleLinear aria-hidden size={16} />}
              {state}
            </dd>
          </div>
        </dl>
        <footer className="flex flex-wrap items-center gap-1.5 px-3.5 pt-2.5 pb-3.5">
          {!ready[2] && <button type="button" onClick={() => finish(2)} className={action}><RefreshLinear aria-hidden size={15} />重试对账</button>}
          {!ready[0] && <button type="button" onClick={() => finish(0)} className={action}><CheckCircleLinear aria-hidden size={15} />模拟生成完成</button>}
          {count === outputs.length && <button type="button" className={action} onClick={reset}><RestartCircleLinear aria-hidden size={15} />重新演示</button>}
        </footer>
      </div>
    </div>
  </section>;
}

const approvalInput = { 商品编号: "G1-PRO", 收货仓库: "华东仓", 采购数量: "90 件", 采购金额: "¥26,910.00" };

export function ApprovalPartsDemo({ preview = false }: { preview?: boolean } = {}) {
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [working, setWorking] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const locked = useRef(false);
  const priorHeight = useRef<number | null>(null);
  const approvalId = "approval-po";
  const request = { type: "tool-createPurchaseOrder" as const, toolCallId: "call-po", input: approvalInput };
  const tool: AgentMessagePart = answer === null
    ? { ...request, state: "approval-requested", approval: { id: approvalId, requestReason: "向供应商发出采购单，确认后执行。" } }
    : answer
      ? { ...request, state: "output-available", output: { orderId: "PO-20261112-018", simulated: true }, approval: { id: approvalId, approved: true } }
      : { ...request, state: "output-denied", approval: { id: approvalId, approved: false } };

  useEffect(() => {
    if (!working || preview) return;
    const timer = setTimeout(() => {
      setWorking(false);
      setAnswer(true);
    }, 900);
    return () => clearTimeout(timer);
  }, [working, preview]);

  useLayoutEffect(() => {
    const el = panel.current;
    const height = priorHeight.current;
    if (!el || height === null || preview) return;
    priorHeight.current = null;
    const target = el.querySelector<HTMLElement>("[data-state]");
    const focus = document.activeElement;
    if (!focus || focus === document.body || el.contains(focus)) target?.focus({ preventScroll: true });
    if (!el.animate || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const easing = "cubic-bezier(.22,1,.36,1)";
    const animations: Animation[] = [];
    const play = (node: Element | null, frames: Keyframe[], duration: number, delay = 0) => {
      if (node) animations.push(node.animate(frames, { duration, delay, easing, fill: "backwards" }));
    };
    play(el, [{ height: height + "px" }, { height: el.offsetHeight + "px" }], 520);
    play(target, [{ opacity: 0, filter: "blur(2px)", transform: "translateY(4px)" }, { opacity: 1, filter: "none", transform: "none" }], 420, answer === null ? 80 : 120);
    const mark = el.querySelector("[data-approval-mark]");
    play(mark, [{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "none" }], 460, 140);
    play(mark?.querySelector("path[pathLength]") ?? null, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 420, 300);
    return () => animations.forEach(animation => animation.cancel());
  }, [answer, preview]);

  return (
    <div inert={preview || undefined} className="mx-auto flex min-h-[344px] w-full min-w-0 max-w-[420px] flex-col gap-3.5 text-[13px] leading-5 text-foreground">
      <div className="flex items-start gap-2.5">
        <span aria-hidden className="mt-[3px] grid size-[26px] shrink-0 place-items-center rounded-full bg-foreground text-background">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M8 1.5 9.7 6 14 8l-4.3 1.7L8 14l-1.8-4.3L2 8l4.2-2z" /></svg>
        </span>
        <p className="rounded-[18px] rounded-tl-md bg-foreground/[.06] px-[13px] py-2 text-sm leading-[1.45] text-foreground/[.88]">华东仓需要补货 90 件。要提交这份采购单吗？</p>
      </div>
      <div ref={panel} className="min-w-0 overflow-clip [overflow-clip-margin:4px]">
        {answer === null ? <AgentParts parts={[tool]} pendingApprovalId={working ? approvalId : undefined} onToolApproval={response => {
          if (preview || locked.current || response.id !== approvalId) return;
          locked.current = true;
          priorHeight.current = panel.current?.offsetHeight ?? 0;
          if (response.approved) setWorking(true);
          else setAnswer(false);
        }} /> : <Approval title="创建采购单" state={answer ? "approved" : "denied"} result={answer ? "仅模拟" : "未执行"} />}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span role="status" className="text-foreground/60">
          {answer === null ? working ? "正在模拟提交采购单…" : "本地演示，不会向供应商下单。" : answer ? "已模拟生成采购单 PO-20261112-018。" : "已拒绝，未创建采购单。"}
        </span>
        {answer !== null && <button type="button" className="min-h-7 cursor-pointer rounded-md px-2 text-[13px] font-medium tracking-[0.04em] hover:bg-foreground/5 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[160ms]" onClick={() => {
          priorHeight.current = panel.current?.offsetHeight ?? 0;
          locked.current = false;
          setAnswer(null);
        }}>重新演示</button>}
      </div>
      {answer !== null && <details className="min-w-0 text-foreground/70">
        <summary className="w-fit cursor-pointer rounded-md text-xs leading-[18px] tracking-[0.04em] focus-visible:outline-2">查看工具详情</summary>
        <AgentParts className="mt-2" parts={[tool]} />
      </details>}
    </div>
  );
}
