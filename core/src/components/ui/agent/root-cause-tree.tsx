"use client";

import { useRef, useState, type ReactNode } from "react";
import { CodeLinear, DangerTriangleLinear, DocumentTextLinear, CommandLinear } from "../../../icons";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type CauseNode = {
  id: string;
  label: string;
  source?: string;
  files?: string[];
  detail?: string;
  diff?: { before: string; after: string };
  state: "failure" | "pending" | "checking" | "excluded" | "confirmed";
  evidence?: ReactNode;
  operator?: "AND" | "OR";
  children?: CauseNode[];
};
export type RootCauseTreeProps = {
  title: ReactNode;
  root: CauseNode;
  /** Show current evidence until the user selects or dismisses a node. */
  follow?: boolean;
  onRetry?: (node: CauseNode) => void;
  onFix?: (node: CauseNode) => void;
  locale?: AgentLocale;
  className?: string;
};

function SourceIcon({ node }: { node: CauseNode }) {
  const Icon = node.state === "failure" ? CommandLinear : node.source?.match(/\.(log|json)$/) ? DocumentTextLinear : CodeLinear;
  return <span aria-hidden className="grid size-[18px] shrink-0 place-items-center rounded-[5px] ring-1 ring-inset ring-fg-grey-200"><Icon size={13} /></span>;
}

export function RootCauseTree({ title, root, follow = false, onRetry, onFix, locale = "zh", className }: RootCauseTreeProps) {
  const reduced = useReducedMotion();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const [selection, select] = useState<string | null>();
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const labels = {
    failure: text("失败", "Failed"), pending: text("未检查", "Pending"), checking: text("检查中", "Checking"),
    excluded: text("已排除", "Ruled out"), confirmed: text("已确认", "Confirmed"),
  };
  const levels: CauseNode[][] = [];
  const preorder: CauseNode[] = [];
  const marked = new Set<string>();
  const positions = new Map<string,{ x: number; depth: number; parent?: CauseNode }>();
  function layout(node: CauseNode, depth: number, left: number, parent?: CauseNode) {
    preorder.push(node);
    (levels[depth] ??= []).push(node);
    let width = 0;
    for (const child of node.children ?? []) width += layout(child,depth+1,left+width,node);
    width = Math.max(1,width);
    positions.set(node.id,{ x: (left + width/2)*173, depth, parent });
    const children = node.children ?? [];
    const resolved = children.length
      ? node.operator === "AND"
        ? children.every(child => marked.has(child.id))
        : children.some(child => marked.has(child.id))
      : node.state === "confirmed";
    if (node.state !== "excluded" && resolved) marked.add(node.id);
    return width;
  }
  const width = Math.max(204,layout(root,0,0)*173-12);
  const nodes = levels.flat();
  const active = nodes.find(n => n.id === selection) ??
    (follow && selection === undefined ? [...nodes].reverse().find(n=>n.state==="checking") ?? nodes.find(n=>n.state==="confirmed" && !n.children?.length) ?? root : undefined);
  const confirmed = marked.has(root.id);
  // Highlight only complete paths from the failure to a confirmed cause.
  for (const node of nodes) {
    const parent = positions.get(node.id)?.parent;
    if (parent && !marked.has(parent.id)) marked.delete(node.id);
  }
  const checking = active?.state === "pending" || active?.state === "checking";
  const stride = 128;
  const top = (depth:number) => depth*stride;
  const center = (n:CauseNode) => width === 204 ? width/2 : positions.get(n.id)!.x-6;
  const excluded = nodes.filter(n=>n.state==="excluded").length;
  const button = "inline-flex h-6 cursor-pointer items-center rounded-md px-2 text-xs ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-grey-100 motion-safe:transition-colors motion-safe:duration-[160ms]";
  const status = (node: CauseNode) => node.state === "confirmed" && !node.children?.length && marked.has(node.id)
    ? text("根因","Root cause") : labels[node.state];
  const spinner = <span aria-hidden className="size-2.5 shrink-0 rounded-full border border-current border-t-transparent motion-safe:animate-spin" />;
  return <section className={cn("forge-surface-card @container w-full min-w-0 max-w-[680px] text-[13px] leading-5 text-fg-black",className)}>
    <header className="flex min-h-[34px] flex-wrap items-center gap-x-2 gap-y-1 px-0.5 pb-3.5">
      <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" className="shrink-0 text-fg-grey-700" fill="currentColor">
        <path d="M8 5v3M3 11V8h10v3" stroke="currentColor" fill="none"/>
        <rect x="6" y="1" width="4" height="4" rx="1"/><rect x="1" y="10" width="4" height="4" rx="1"/><rect x="11" y="10" width="4" height="4" rx="1"/>
      </svg>
      <h3 className={cn("mr-auto min-w-0 font-medium [overflow-wrap:anywhere]",labelTracking(title))}>{title}</h3>
      <span className={cn("flex items-center gap-1 rounded bg-fg-grey-100 px-1.5 text-xs leading-[18px] font-medium",confirmed && "sr-only")}>
        {!confirmed && spinner}{confirmed ? text("已定位根因","Root cause found") : text("排查中","Investigating")}
      </span>
      <span className="text-xs leading-4 text-fg-grey-700 tabular-nums">{nodes.length-1} {text("项假设","hypotheses")} · {excluded} {labels.excluded}</span>
    </header>
    <div className="overflow-auto">
      <div className="relative mx-auto flex flex-col gap-2 @2xl:block @2xl:h-(--tree-height) @2xl:w-(--tree-width)" style={{"--tree-width":width+"px","--tree-height":(top(levels.length-1)+84)+"px"} as React.CSSProperties}>
        <svg aria-hidden className="absolute hidden size-full @2xl:block">
          {[...nodes].sort((a,b)=>Number(marked.has(a.id))-Number(marked.has(b.id))).map(n=>{
            const { depth,parent } = positions.get(n.id)!;
            if (!parent) return null;
            const x=center(n), start=center(parent), y=top(depth)-44;
            const delta=Math.sign(x-start)*Math.min(8,Math.abs(x-start)/2);
            return <path key={n.id} d={`M${start} ${y} V${y+19.28} Q${start} ${y+27.28} ${start+delta} ${y+27.28} H${x-delta} Q${x} ${y+27.28} ${x} ${y+35.28} V${y+44}`}
              stroke="currentColor" fill="none" strokeWidth={marked.has(n.id)?2:1} strokeDasharray={n.state==="excluded"?"3 3":undefined}
              className={cn("motion-safe:transition-colors motion-safe:duration-300",marked.has(n.id)?"text-fg-black":n.state==="checking"?"text-fg-grey-700":"text-fg-grey-300")} />;
          })}
        </svg>
        {preorder.map(n=>{
          const { depth,parent } = positions.get(n.id)!;
          const row=levels[depth], index=row.indexOf(n);
          const size=n===root ? 204 : 161;
          const alert=n.state==="failure" || (n.state==="confirmed" && !n.children?.length && marked.has(n.id));
          return <div key={n.id} className="relative ml-(--indent) @2xl:absolute @2xl:ml-0 @2xl:w-(--node-width) @2xl:top-(--node-y) @2xl:left-(--node-x)"
            style={{"--indent":Math.min(depth*16,80)+"px","--node-width":size+"px","--node-y":top(depth)+"px","--node-x":(center(n)-size/2)+"px"} as React.CSSProperties}>
            <button type="button" aria-label={n.label} aria-expanded={active===n} ref={el=>{if(el)refs.current.set(n.id,el);else refs.current.delete(n.id);}}
              className={cn("flex h-[84px] w-full cursor-pointer flex-col gap-1.5 rounded-[10px] bg-background p-2.5 text-left shadow-sm ring-1 ring-inset ring-fg-grey-200 outline-offset-[-2px] hover:ring-fg-grey-400 motion-safe:transition-[background-color,color,box-shadow] motion-safe:duration-300",
                n.state==="excluded" && "bg-fg-grey-50 text-fg-grey-700 shadow-none", selection===n.id && "ring-foreground")}
              onClick={()=>select(active===n ? null : n.id)}
              onKeyDown={e => {
                if (e.key === "Escape") { select(null); return; }
                const target = e.key === "ArrowUp" ? parent : e.key === "ArrowDown" ? n.children?.[0] :
                  e.key === "ArrowLeft" ? row[index-1] : e.key === "ArrowRight" ? row[index+1] : e.key === "Home" ? root : undefined;
                if (target) { e.preventDefault(); refs.current.get(target.id)?.focus(); }
              }}>
              <span className="flex w-full items-center gap-[7px] font-medium leading-[18px]">
                <SourceIcon node={n} />
                <span className={cn("truncate",labelTracking(n.label))} title={n.label}>{n.label}</span>
                {n.operator && !!n.children?.length && <span className="ml-auto text-xs text-fg-grey-700 @2xl:hidden">{n.operator}</span>}
              </span>
              {n.source && <span className="flex max-w-full items-center gap-1 text-xs leading-[18px] text-fg-grey-700">
                <span className="flex min-w-0 items-center gap-1 rounded-[5px] bg-fg-grey-100 pr-1.5 pl-[5px]"><DocumentTextLinear size={11}/><span className="truncate" title={n.source}>{n.source}</span></span>
                {n.files && n.files.length>1 && <span>+{n.files.length-1}</span>}
              </span>}
              <span className="mt-auto flex w-full items-center gap-[5px] text-xs leading-4 text-fg-grey-700">
                {n.state==="checking" ? spinner : n.state==="failure" ? <DangerTriangleLinear className="shrink-0 text-fg-red" size={11} /> :
                  <span aria-hidden className={cn("grid size-2.5 shrink-0 place-items-center leading-[10px]", n.state==="pending" && "rounded-full border border-current")}>
                    {n.state==="excluded" ? "×" : n.state==="confirmed" && <span className="size-1.5 rounded-full bg-fg-red"/>}
                  </span>}
                <span className={cn("shrink-0", alert && "rounded bg-fg-red/10 px-[5px] font-medium text-fg-red")}>{status(n)}</span>
                {n.detail && !["pending","checking"].includes(n.state) && <span className="truncate tabular-nums">{n.detail}</span>}
                {n===root && n.state==="failure" && <span className={cn("ml-auto shrink-0",confirmed && "rounded bg-fg-grey-100 px-1 font-medium text-fg-black")}>{confirmed ? text("已定位","Found") : text("排查中","Checking")}</span>}
              </span>
            </button>
            {n.operator && !!n.children?.length && <span className={cn("absolute top-[89.6px] left-1/2 hidden -translate-x-1/2 rounded bg-background px-[5px] text-[11px] leading-4 font-medium ring-1 ring-fg-grey-200 motion-safe:transition-colors motion-safe:duration-300 @2xl:block",!marked.has(n.id) && "text-fg-grey-700")}>{n.operator}</span>}
          </div>;
        })}
      </div>
    </div>
    {active && <div className="mt-[18px] min-h-24 rounded-xl bg-background px-3.5 py-3 ring-1 ring-inset ring-fg-grey-200 [overflow-wrap:anywhere]">
      <div role="status">
        <AnimatePresence initial={false}><motion.div key={active.id + ":" + active.state} initial={reduced ? false : {opacity:0,y:3}} animate={{opacity:1,y:0}} transition={{duration:.22}} className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-1.5"><SourceIcon node={active}/><strong className={cn("mr-auto font-medium",labelTracking(active.label))}>{active.label}</strong>
            <span className="text-xs leading-[18px] text-fg-grey-700">{status(active)}{!checking && active.detail && " · " + active.detail}</span>
          </div>
          <div className="text-[12.5px] leading-[18px] text-fg-grey-700">{checking ? active.state==="checking" ? text("正在检查此项…","Checking this now…") : text("等待检查结果","Awaiting results") : active.evidence ?? text("暂无证据","No evidence")}</div>
          <div className="flex flex-wrap gap-1">{(active.files ?? (active.source ? [active.source] : [])).map(file=><span key={file} className="flex max-w-full items-center gap-1 rounded-[5px] bg-fg-grey-100 px-1.5 text-xs leading-[18px] text-fg-grey-700">
            <DocumentTextLinear size={11}/><span className="min-w-0">{file}</span>
          </span>)}</div>
          {!checking && active.diff && <div className="space-y-1">
            <div className="flex gap-1.5 text-xs leading-4 text-fg-grey-700">{text("差异","Diff")}<span className="min-w-0">{active.files?.[0] ?? active.source}</span></div>
            <div className="overflow-auto rounded-md bg-fg-grey-50 px-2.5 py-2 font-mono text-xs leading-[17px]">
              <pre className="text-fg-red">− {active.diff.before}</pre>
              <pre className="text-fg-green-700">+ {active.diff.after}</pre>
            </div>
          </div>}
        </motion.div></AnimatePresence>
      </div>
      {!checking && (onRetry || onFix) && <div className="mt-2 flex flex-wrap justify-end gap-1.5 pt-0.5">
        {onRetry && <button type="button" className={button} onClick={()=>onRetry(active)}>{text("从这里重试","Retry from here")}</button>}
        {onFix && confirmed && marked.has(active.id) && active.state==="confirmed" && <button type="button" className={cn(button,"bg-foreground text-background hover:bg-foreground hover:opacity-85")} onClick={()=>onFix(active)}>{text("修复","Fix it")}</button>}
      </div>}
    </div>}
  </section>;
}
