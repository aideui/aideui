"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AltArrowLeftLinear, AltArrowRightLinear, ShareLinear, StarsLinear } from "../../../icons";
import { Button } from "../button";
import { cn } from "../../../lib/utils";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";
import type { ApprovalRisk } from "./approval";

export type DecisionBranch = {
  id: string;
  label: string;
  consequence: string;
  icon?: ReactNode;
  services?: ReactNode;
  risk?: ApprovalRisk;
  recommended?: boolean;
  /** ID of the next question. Omit to finish this path. */
  next?: string;
};

export type DecisionNode = {
  id: string;
  question: string;
  detail?: string;
  agent?: string;
  model?: string;
  risk?: ApprovalRisk;
  branches: DecisionBranch[];
};

export type DecisionTreeProps = {
  title?: ReactNode;
  /** Optional host-managed queue. Indices are zero-based. */
  queue?: { index: number; count: number; onChange: (index: number) => void };
  /** The first node is the root. Node IDs must be unique. */
  nodes: DecisionNode[];
  /** Receives the selected branch IDs in order, or an empty path with a custom plan. */
  onConfirm: (path: string[], custom?: string) => void;
  busy?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

function focusDraft(field: HTMLTextAreaElement | null) {
  field?.focus();
}

// Use layout coordinates so catalog scaling and entrance transforms never shift the wires.
function boxInTree(node: HTMLElement, tree: HTMLElement) {
  let x = 0, y = 0;
  for (let el: HTMLElement | null = node; el && el !== tree; el = el.offsetParent as HTMLElement | null) {
    x += el.offsetLeft;
    y += el.offsetTop;
  }
  return { x, y, w: node.offsetWidth, h: node.offsetHeight };
}

function branchWire(from: ReturnType<typeof boxInTree>, to: ReturnType<typeof boxInTree>, sub: boolean) {
  const x = from.x + from.w, y = from.y + from.h / 2;
  const end = to.y + to.h / 2;
  if (sub || to.x < x) {
    const start = Math.min(from.x + 14, to.x - 8);
    return `M${start} ${from.y + from.h}V${end-4}Q${start} ${end} ${start+4} ${end}H${to.x}`;
  }
  const mid = (x + to.x) / 2;
  const bend = Math.min(8, Math.abs(end - y) / 2, mid - x);
  const dy = Math.sign(end - y) * bend;
  return `M${x} ${y}H${mid-bend}Q${mid} ${y} ${mid} ${y+dy}V${end-dy}Q${mid} ${end} ${mid+bend} ${end}H${to.x}`;
}

function TreeLinks({ revision }: { revision: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const [wires, setWires] = useState<{ id: string; d: string; active: boolean }[]>([]);
  useLayoutEffect(() => {
    const tree = svg.current?.parentElement;
    if (!tree) return;
    const points = [...tree.querySelectorAll<HTMLElement>("[data-vertex]")];
    const draw = () => {
      const boxes = new Map(points.map(node => [node.dataset.vertex, boxInTree(node, tree)]));
      setWires(points.flatMap(node => {
        const from = boxes.get(node.dataset.parent), to = boxes.get(node.dataset.vertex);
        if (!from || !to) return [];
        return [{ id: node.dataset.vertex!, d: branchWire(from, to, node.dataset.sub === "true"), active: node.dataset.chosen === "true" }];
      }).sort((a,b) => Number(a.active) - Number(b.active)));
    };
    draw();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(draw);
    [tree, ...points].forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [revision]);
  return <svg ref={svg} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible" fill="none">
    {wires.map(wire => <path key={wire.id} d={wire.d} pathLength="1" strokeDasharray="1" stroke="currentColor"
      className={cn("motion-safe:animate-[forge-evidence-line_460ms_ease-out] motion-safe:transition-colors motion-safe:duration-[220ms]", wire.active ? "text-foreground/60" : "text-fg-grey-300")} />)}
  </svg>;
}

export function DecisionTree({ title, queue, nodes, onConfirm, busy, motion = "auto", locale = "zh", className }: DecisionTreeProps) {
  const first = nodes[0];
  const draftId = first?.id ?? "";
  const [drafts, update] = useState<Map<string, { choices: string[]; custom?: string }>>(() => new Map());
  const { choices, custom } = drafts.get(draftId) ?? { choices: [] };
  const setCustom = (value?: string) => update(current => new Map(current).set(draftId, { choices, custom: value }));
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const path: string[] = [];
  const levels: DecisionNode[] = [];
  let node: DecisionNode | undefined = nodes[0];
  let invalid = !node;
  while (node) {
    levels.push(node);
    const choice: DecisionBranch | undefined = node.branches.find(b => b.id === choices[path.length]) ?? node.branches.find(b => b.recommended);
    if (!choice) { invalid = true; break; }
    path.push(choice.id);
    if (!choice.next) break;
    node = nodes.find(item => item.id === choice.next);
    if (!node || levels.includes(node)) { invalid = true; break; }
  }
  const root = useRef<HTMLDivElement>(null);
  const tooltip = useId();
  const [flag, setFlag] = useState<string>();
  const choose = (prefix: string[], id: string) => {
    update(current => new Map(current).set(draftId, { choices: [...prefix, id] }));
    setFlag(undefined);
  };
  const other = () => {
    setFlag(undefined);
    setCustom("");
  };
  const page = (delta: number) => {
    if (!queue || busy || !queue.count) return;
    setFlag(undefined);
    queue.onChange((queue.index + delta + queue.count) % queue.count);
    root.current?.querySelector<HTMLElement>('[role="group"]')?.focus();
  };
  const confirm = () => {
    if (busy) return;
    if (custom !== undefined) { if (custom.trim()) onConfirm([], custom.trim()); }
    else if (!invalid) onConfirm(path);
  };
  const keycap = "grid h-4 min-w-4 shrink-0 place-items-center self-start rounded bg-fg-grey-100 px-1 text-[11px] leading-4 tabular-nums text-fg-grey-700";
  const heading = title ?? text("决策路径","Decisions");
  const agent = first?.agent ?? text("决策助手","Decision agent");
  const pickLabel = text("助手推荐","Agent’s pick");
  const pageButton = "grid size-6 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100 focus-visible:outline-2 disabled:opacity-50 motion-safe:transition-colors motion-safe:duration-150";
  const option = "relative flex min-w-0 cursor-pointer items-center gap-2 rounded-lg bg-background px-3 py-[9px] motion-safe:transition-[box-shadow,opacity,background-color] motion-safe:duration-[200ms,280ms,140ms] text-left ring-1 ring-fg-grey-200 hover:bg-fg-grey-50 focus-visible:outline-2 focus-visible:outline-foreground disabled:opacity-50";
  const risk = (value: ApprovalRisk) => value === "high" ? text("高风险","High risk") : value === "medium" ? text("中风险","Medium risk") : text("低风险","Low risk");
  const renderBranches = (level: DecisionNode, prefix: string[], depth: number) => (
    <div role="group" aria-label={prefix.every((id,i) => path[i] === id) ? level.question : text("预览 · ","Preview · ") + level.question} tabIndex={0}
      className={cn("relative grid min-w-0 gap-3.5 rounded-lg focus-visible:outline-2 focus-visible:outline-foreground", !!depth && "gap-y-1.5 pl-[22px]", depth > 1 && "border-l border-fg-grey-300")}
      onKeyDown={e => {
        if (busy || e.nativeEvent.isComposing || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || !/^[1-9]$/.test(e.key)) return;
        e.stopPropagation();
        const at = Number(e.key) - 1;
        const branch = level.branches[at];
        if (branch) { e.preventDefault(); choose(prefix, branch.id); }
        else if (!depth && at === level.branches.length) { e.preventDefault(); other(); }
      }}>
      {depth > 0 && <p data-vertex={"question:" + JSON.stringify(prefix)} data-parent={JSON.stringify(prefix)} data-chosen={custom === undefined && prefix.every((id,i) => id === path[i])}
        className="relative -ml-[22px] mb-0.5 w-fit max-w-full rounded-lg bg-background px-2.5 py-1.5 font-medium leading-[17px] text-fg-grey-800 shadow-sm ring-1 ring-fg-grey-200">{level.question}</p>}
      {depth > 0 && level.detail && <p className="text-xs leading-[18px]">{level.detail}</p>}
      {level.branches.map((branch, i) => {
        const next = nodes.find(item => item.id === branch.next);
        const active = custom === undefined && prefix.every((id,k) => id === path[k]) && path[depth] === branch.id;
        const id = JSON.stringify([...prefix,branch.id]);
        const preview = !depth && next && next !== first;
        return <div key={branch.id} className={cn("relative grid min-w-0 items-center gap-2 motion-safe:animate-[forge-decision-node_420ms_cubic-bezier(.32,.72,.24,1)]",
          depth ? "w-fit max-w-full" : "@[680px]:grid-cols-[35.12%_minmax(0,1fr)] @[680px]:gap-x-6")}>
          <button type="button" data-vertex={id} data-parent={depth ? "question:" + JSON.stringify(prefix) : "root"} data-sub={!!depth} data-chosen={active}
            className={cn(option, active && "ring-foreground/40 shadow-sm", depth ? "min-h-[53px] px-2.5 pt-1.5 pb-[7px]" : "w-full min-h-9", !!depth && branch.risk && branch.risk !== "low" && (locale === "zh" ? "pr-16" : "pr-[96px]"), !active && "opacity-80 hover:opacity-100 focus-visible:opacity-100")}
            aria-keyshortcuts={i < 9 ? String(i+1) : undefined} aria-pressed={active} disabled={busy}
            onClick={() => choose(prefix,branch.id)}>
            {!depth && <span className={keycap}>{i+1}</span>}
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-[7px] gap-y-0.5 font-medium leading-[18px] text-fg-black">
                {branch.icon && <span aria-hidden className="grid size-[18px] place-items-center rounded-md shadow-sm ring-1 ring-fg-grey-200">{branch.icon}</span>}
                <span className={labelTracking(branch.label)}>{branch.label}</span>
                {branch.recommended && <span className={cn("text-xs font-normal leading-[18px] text-fg-grey-700", labelTracking(pickLabel), !depth && "w-full")}>{pickLabel}</span>}
              </span>
              {!!depth && <span className={cn("mt-0.5 flex items-center gap-2 text-xs leading-[18px] whitespace-pre-line",branch.risk === "high" && "text-fg-red-700")}>{branch.consequence}{branch.services && <span aria-hidden className="inline-flex min-h-5 shrink-0 items-center">{branch.services}</span>}</span>}
              {branch.risk && <span className="sr-only">{risk(branch.risk)}</span>}
            </span>
          </button>
          {!depth && <div className="relative ml-[22px] min-w-0 @[680px]:ml-0">
            {preview ? <>{renderBranches(next,[...prefix,branch.id],1)}<span className="sr-only">{branch.consequence}</span></> :
              <p data-vertex={"leaf:" + id} data-parent={id} data-chosen={active} className="flex w-fit max-w-full items-center gap-3 whitespace-pre-line rounded-lg bg-fg-grey-100 px-3 py-2 text-xs leading-[18px]">{branch.consequence}{branch.services && <span aria-hidden className="inline-flex min-h-5 shrink-0 items-center">{branch.services}</span>}</p>}
          </div>}
          {branch.risk && branch.risk !== "low" && <div className={depth ? "absolute right-2 top-1.5" : "relative col-span-full justify-self-start"}>
            <button type="button" data-flag={id} aria-label={risk(branch.risk) + " · " + branch.label} aria-describedby={flag === id ? tooltip : undefined} disabled={busy} aria-expanded={flag === id}
              className={cn("cursor-pointer rounded px-1.5 py-0.5 text-xs leading-4 focus-visible:outline-2 focus-visible:outline-foreground motion-safe:transition-colors motion-safe:duration-[160ms]", labelTracking(risk(branch.risk)), branch.risk === "high" ? "bg-fg-red-100 text-fg-red-700" : "bg-fg-yellow-100 text-fg-yellow-800")}
              onClick={() => setFlag(flag === id ? undefined : id)}>{risk(branch.risk)}</button>
            {flag === id && <p id={tooltip} role="tooltip" className={cn("absolute bottom-full z-10 mb-1 w-44 rounded-lg bg-background p-2 text-xs leading-[18px] shadow-md ring-1 ring-fg-grey-200", depth ? "right-0" : "left-0")}>{branch.consequence}</p>}
          </div>}
        </div>;
      })}
      {!depth && (custom === undefined ? <button type="button" data-vertex="custom" data-parent="root" disabled={busy} className={cn(option,"w-fit max-w-full min-h-9 leading-[18px]")}
        aria-keyshortcuts={level.branches.length < 9 ? String(level.branches.length + 1) : undefined} onClick={other}>
        <span className={keycap}>{level.branches.length+1}</span>{text("其他方案…","Other…")}</button> :
        <textarea data-vertex="custom" data-parent="root" data-chosen="true" ref={focusDraft} aria-label={text("自定义方案","Custom plan")} className="w-full rounded-lg bg-background p-3 outline-1 outline-fg-grey-300 focus:outline-foreground"
          disabled={busy} rows={2} value={custom} onChange={e => setCustom(e.target.value)}
          onKeyDown={e => {
            if (e.key !== "Escape") e.stopPropagation();
            if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && !e.nativeEvent.isComposing && e.keyCode !== 229 && !e.repeat) { e.preventDefault(); confirm(); }
          }}/>)}
    </div>
  );
  return <div ref={root} data-motion={motion} tabIndex={-1} className={cn("@container w-full text-[13px] leading-5 text-fg-grey-700 outline-none wrap-anywhere", motion === "none" && "[&_*]:animate-none! [&_*]:transition-none!", className)}
    onKeyDown={e => {
      if (busy || e.nativeEvent.isComposing || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (e.key === "Escape") {
        if (flag !== undefined) setFlag(undefined);
        else if (custom !== undefined) { setCustom(undefined); root.current?.querySelector<HTMLElement>('[role="group"]')?.focus(); }
        else return;
        e.stopPropagation();
      } else if (e.key === "f" || e.key === "F") {
        const flags = Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[data-flag]") ?? []);
        if (!flags.length) return;
        const target = flags[(flags.findIndex(b => b.dataset.flag === flag) + 1) % flags.length];
        target.focus(); setFlag(target.dataset.flag);
      } else if (queue && ["ArrowRight","ArrowLeft","j","k"].includes(e.key)) {
        e.preventDefault(); page(e.key === "ArrowRight" || e.key === "j" ? 1 : -1);
      } else if (first && e.target === root.current && /^[1-9]$/.test(e.key)) {
        const at = Number(e.key)-1;
        if (first.branches[at]) choose([],first.branches[at].id);
        else if (at === first.branches.length) other();
      }
    }}>
    <div className="mb-10 flex min-h-6 flex-wrap items-center gap-x-2 gap-y-1 text-xs tabular-nums">
      <ShareLinear size={16}/><span className={cn("text-[13px] font-medium text-fg-black", labelTracking(heading))}>{heading}</span>
      {queue && <><span className="mr-auto">{queue.count} {text("项待决定","waiting")}</span>
        {queue.count <= 8 && <span aria-hidden className="hidden gap-1 @[480px]:flex">{Array.from({length:queue.count},(_,i)=><span key={i} className={cn("size-[5px] rounded-xs bg-fg-grey-300",i===queue.index && "bg-foreground")}/>)}</span>}
        <button type="button" className={pageButton} disabled={busy} aria-label={text("上一项","Previous")} onClick={() => page(-1)}><AltArrowLeftLinear size={16}/></button>
        {queue.index + 1} / {queue.count}
        <button type="button" className={pageButton} disabled={busy} aria-label={text("下一项","Next")} onClick={() => page(1)}><AltArrowRightLinear size={16}/></button></>}
    </div>
    {first && <div className="relative isolate grid min-w-0 items-center gap-3 @[680px]:grid-cols-[27%_minmax(0,1fr)] @[680px]:gap-7">
      <TreeLinks revision={JSON.stringify([draftId,path,custom !== undefined,nodes.map(n => n.branches.map(b => [b.id,b.next]))])} />
      <div data-vertex="root" className="relative rounded-lg bg-background px-4 pt-3.5 pb-[15px] motion-safe:animate-[forge-decision-node_420ms_cubic-bezier(.32,.72,.24,1)_40ms_both] ring-1 ring-fg-grey-200">
        {first.risk && <span className={cn("absolute bottom-full left-0.5 mb-1.5 rounded-[5px] px-[7px] py-0.5 text-xs leading-4",labelTracking(risk(first.risk)),first.risk==="high" ? "bg-fg-red-100 text-fg-red-700" : "bg-fg-grey-100 text-fg-grey-800")}>{risk(first.risk)}</span>}
        <div className="mb-2.5 flex items-center gap-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-md shadow-sm ring-1 ring-fg-grey-200"><StarsLinear size={16}/></span>
          <p className="min-w-0 font-medium leading-[18px] text-fg-black"><span className={labelTracking(agent)}>{agent}</span>{first.model && <span className="mt-0.5 block text-xs font-normal leading-[18px] text-fg-grey-700">{first.model}</span>}</p>
        </div>
        <p className="text-sm font-medium leading-5 text-fg-black">{first.question}</p>{first.detail && <p className="mt-1.5 text-xs leading-[18px] text-fg-grey-700">{first.detail}</p>}
      </div>
      <div className="min-w-0 pl-[22px] @[680px]:pl-0">{renderBranches(first,[],0)}</div>
    </div>}
    {levels.slice(2).map((level,i) => <div key={level.id} className="mt-3 border-l border-fg-grey-300 pl-3">{renderBranches(level,path.slice(0,i+2),i+2)}</div>)}
    <div className="mt-3 flex min-h-8 flex-wrap items-center gap-2 text-xs leading-[18px]">
      <span role="status" className="mr-auto min-w-0 flex-1 motion-safe:animate-[forge-ledger-fade_260ms_ease]" key={JSON.stringify([first?.id,path])}>{custom !== undefined ? text("回车提交，Shift+回车换行","Enter to send, Shift+Enter for newline") :
        path.map((choice,i) => levels[i].branches.find(b => b.id === choice)?.label).join(" → ") || text("请选择方案","Pick a branch")}</span>
      <Button size="sm" color="black" motion={motion} className={cn("h-8! min-h-8! rounded-md!", locale === "zh" && "tracking-[0.04em]")} disabled={busy || (custom !== undefined ? !custom.trim() : invalid)} onClick={confirm}>{text("确认方案","Confirm")}</Button>
    </div>
  </div>;
}
