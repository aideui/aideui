"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion as animated, useIsPresent } from "motion/react";
import { useReducedMotion } from "./motion";
import { AgentLinks } from "../components/ui/agent/agent-links";
import { AgentMark } from "../components/ui/agent/agent-mark";
import { AnchoredPanel } from "./anchored-panel";
import { AltArrowDownLinear, ClockCircleLinear, DangerTriangleLinear, StarsLinear } from "../icons";
import { Disclosure, DisclosurePanel, DisclosureTrigger, SoftBadge, iconAction, type AgentTone } from "./agent-kit";
import { cn } from "../lib/utils";
import { formatCost, formatDuration, labelTracking, pick, type AgentLocale } from "../components/ui/agent/agent-utils";

export const observationPopover = "forge-fade-up z-30 rounded-2xl bg-background p-4 shadow-[0px_4px_30px_0px_rgba(77,84,100,0.20)] outline outline-1 outline-offset-[-1px] outline-fg-grey-200";

/* ───────────────────────── AgentTree ───────────────────────── */

export type TreeAgentStatus = "running" | "waiting" | "done" | "failed" | "idle";

export type TreeAgent = {
  id: string;
  name: string;
  role?: string;
  model?: string;
  detail?: string;
  status: TreeAgentStatus;
  /** What it is doing right now. */
  activity?: string;
  cost?: number;
  duration?: number;
  avatar?: ReactNode;
  toolMarks?: ReactNode[];
  children?: TreeAgent[];
};

export type AgentTreeProps = {
  /** Motion preference for the branching tree layout. */
  motion?: import("../lib/motion").MotionPreference;
  root: TreeAgent;
  collapsed?: string[];
  defaultCollapsed?: string[];
  onCollapsedChange?: (ids: string[]) => void;
  layout?: "list" | "tree";
  onAction?: (agent: TreeAgent, action: "approve" | "reject" | "retry" | "dismiss") => void;
  selectedId?: string;
  onSelect?: (id: string) => void;
  currency?: string;
  locale?: AgentLocale;
  className?: string;
};

const TREE_STATUS: Record<TreeAgentStatus, { zh: string; en: string; tone: AgentTone }> = {
  running: { zh: "运行中", en: "Running", tone: "blue" },
  waiting: { zh: "等你", en: "Needs you", tone: "yellow" },
  done: { zh: "完成", en: "Done", tone: "green" },
  failed: { zh: "失败", en: "Failed", tone: "red" },
  idle: { zh: "待命", en: "Idle", tone: "grey" },
};

const branchCost = (agent: TreeAgent): number => (agent.cost ?? 0) + (agent.children ?? []).reduce((sum, child) => sum + branchCost(child), 0);

function TreeNode({ agent, root, selectedId, onSelect, currency, locale, onAction, layout }: Omit<AgentTreeProps, "root" | "locale"> & { agent: TreeAgent; root?: boolean; locale: AgentLocale }) {
  const [open, setOpen] = useState(false);
  const tree = layout === "tree";
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const actions = agent.status === "waiting" ? (["approve", "reject"] as const) : agent.status === "failed" ? (["retry", "dismiss"] as const) : [];
  const labels = { approve: text("批准", "Approve"), reject: text("拒绝", "Reject"), retry: text("重试", "Retry"), dismiss: text("忽略", "Dismiss") };
  const [folded, setFolded] = useState(false);
  const branch = useRef<HTMLLIElement>(null);
  useLayoutEffect(() => {
    const list = branch.current?.parentElement;
    if (!root || !tree || !list) return;
    list.scrollLeft = (list.scrollWidth - list.clientWidth) / 2;
  }, [root, tree, folded, agent.id]);
  const children = agent.children ?? [];
  const total = branchCost(agent);
  const selected = selectedId === agent.id;
  const trigger = (
    <button type="button" disabled={!onSelect && !onAction && !agent.detail} aria-pressed={selected} onClick={() => onSelect?.(agent.id)} className={cn("flex min-w-0 flex-1 items-center gap-3 text-left", tree && "flex-col items-start gap-1")}>
      <span className={cn("size-8 shrink-0 items-center justify-center rounded-xl", tree ? "hidden" : "flex", root ? "bg-accent text-accent-foreground" : "bg-accent-soft text-accent")}><StarsLinear size={16} /></span>
      <span className="flex min-w-0 max-w-full flex-1 flex-col">
        <span className="flex min-w-0 items-baseline gap-2"><span className="min-w-0 truncate text-sm font-medium text-fg-black">{agent.name}</span>{!tree && agent.role && <span className="hidden shrink-0 text-xs text-fg-grey-500 @[22rem]:inline">{agent.role}</span>}</span>
        {agent.model && <span className="truncate text-xs text-fg-grey-600">{agent.model}</span>}
        {agent.activity && <span key={agent.activity} className={cn("forge-fade-up truncate text-xs text-fg-grey-700", agent.status === "running" && "forge-text-shimmer")}>{agent.activity}</span>}
      </span>
      <span className={cn("flex shrink-0 flex-col items-end gap-0.5", tree && "items-start")}>
        <SoftBadge tone={TREE_STATUS[agent.status].tone}>{pick(locale, TREE_STATUS[agent.status].zh, TREE_STATUS[agent.status].en)}</SoftBadge>
        {(total > 0 || agent.duration !== undefined) && (
          <span className="text-xs tabular-nums text-fg-grey-500" title={children.length ? pick(locale, "含子智能体", "Including sub-agents") : undefined}>
            {[total > 0 ? formatCost(total, currency) : "", agent.duration !== undefined ? formatDuration(agent.duration, locale) : ""].filter(Boolean).join(" · ")}
          </span>
        )}
      </span>
    </button>
  );
  return (
    <li ref={branch} className={cn("relative flex flex-col", tree ? "items-center" : "@container", !root && !tree && "before:absolute before:-left-4 before:top-6 before:h-px before:w-4 before:bg-fg-grey-200")}>
      <Disclosure open={!folded} onOpenChange={next => setFolded(!next)} className="contents">
      <div className={cn("flex min-w-0 items-center gap-3 rounded-2xl bg-background px-3 py-2.5 outline outline-1 outline-offset-[-1px] transition-colors", tree && "relative w-[clamp(10rem,32cqw,12rem)] items-start", selected ? "outline-accent shadow-[0_0_0_3px_var(--accent-soft)]" : "outline-fg-grey-200 hover:outline-fg-grey-300")}>
        {agent.detail || onAction ? <AnchoredPanel label={agent.name} open={open} onOpenChange={setOpen} align="center" trigger={trigger}>
          <div className={cn(observationPopover, "w-72 max-w-[calc(100vw-2rem)] space-y-2 text-sm")}>
            <strong>{agent.name}</strong>
            <p className="text-xs text-fg-grey-600">{[agent.model, agent.role, formatCost(total, currency), agent.duration !== undefined && formatDuration(agent.duration, locale)].filter(Boolean).join(" · ")}</p>
            <p>{agent.detail ?? agent.activity}</p>
            {onAction && <div className="flex gap-3">{actions.map(action => <button key={action} type="button"
              className={cn("cursor-pointer text-fg-blue", action === "reject" && "text-fg-red")}
              onClick={() => { setOpen(false); onAction(agent, action); }}>{labels[action]}</button>)}</div>}
          </div>
        </AnchoredPanel> : trigger}
        {children.length > 0 && (
          <DisclosureTrigger aria-label={folded ? pick(locale, "展开", "Expand") : pick(locale, "折叠", "Collapse")} className={iconAction}>
            <AltArrowDownLinear size={14} className={cn("transition-transform", folded && "-rotate-90")} />
          </DisclosureTrigger>
        )}
      </div>
      {children.length > 0 && (!tree || !folded) && (
        <DisclosurePanel motion={tree ? "none" : "auto"} className={tree ? "w-max px-1 pb-1" : undefined}>
        <ul className={tree ? "relative mt-4 flex gap-4 border-t border-fg-grey-300 pt-4 before:absolute before:-top-4 before:left-1/2 before:h-4 before:border-l before:border-fg-grey-300 [&>li]:before:absolute [&>li]:before:-top-4 [&>li]:before:h-4 [&>li]:before:border-l [&>li]:before:border-fg-grey-300" : "relative ml-7 flex flex-col gap-2 pl-4 pt-2 before:absolute before:bottom-6 before:left-0 before:top-0 before:w-px before:bg-fg-grey-200"}>
          {children.map(child => <TreeNode key={child.id} agent={child} selectedId={selectedId} onSelect={onSelect} onAction={onAction} layout={layout} currency={currency} locale={locale} />)}
        </ul>
        </DisclosurePanel>
      )}
      </Disclosure>
    </li>
  );
}

function BranchGroup({children,className}:{children:ReactNode;className:string}) {
  const visible=useIsPresent();
  return <animated.ul role="group" inert={!visible || undefined} aria-hidden={!visible || undefined} className={className}
    exit={{opacity:0,y:-6,scale:.98}} transition={{duration:.28,ease:[.32,.72,.24,1]}}>{children}</animated.ul>;
}

function enterBranch(node: HTMLDivElement | null) {
  if (!node?.animate) return;
  const animation=node.animate([{opacity:0,transform:"translateY(6px) scale(.98)"},{opacity:1,transform:"none"}],
    {duration:360,easing:"cubic-bezier(.32,.72,.24,1)"});
  return ()=>animation.cancel();
}

function BranchTree({root,motion="auto",selectedId,onSelect,onAction,collapsed,defaultCollapsed=[],onCollapsedChange,currency,locale="zh",className}:AgentTreeProps) {
  const reduced=useReducedMotion(motion);
  const [local,setLocal]=useState(defaultCollapsed);
  const folded=collapsed ?? local;
  const [panel,show]=useState<string>();
  const [origin,remember]=useState<HTMLButtonElement>();
  const text=(zh:string,en:string)=>pick(locale,zh,en);
  const collect=(agent:TreeAgent):TreeAgent[]=>[agent,...(agent.children ?? []).flatMap(collect)];
  const agents=collect(root);
  const waiting=agents.filter(a=>a.status==="waiting");
  const failed=agents.filter(a=>a.status==="failed");
  const running=agents.filter(a=>a.status==="running").length;
  const matches=panel==="waiting" ? waiting : panel==="failed" ? failed : agents.filter(a=>"agent-"+a.id===panel);
  const summary=useRef<HTMLHeadingElement>(null);
  const close=(action=false)=>{
    show(undefined);
    const removed=action && (panel==="waiting" || panel==="failed") && matches.length===1;
    (removed ? summary.current : origin)?.focus({preventScroll:true});
  };
  const trigger=(key:string)=>({
    "aria-haspopup":"dialog" as const,"aria-expanded":panel===key,
    onClick:(e:React.MouseEvent<HTMLButtonElement>)=>{
      if(panel===key){show(undefined);return;}
      remember(e.currentTarget);
      show(key);
    }
  });
  const edges:React.ComponentProps<typeof AgentLinks>["edges"]=[];
  function branch(agent:TreeAgent,depth:number):ReactNode {
    const children=agent.children ?? [],open=!folded.includes(agent.id);
    const state=TREE_STATUS[agent.status],label=text(state.zh,state.en);
    const active=agent.status==="running";
    const foldName=(open ? text("折叠","Collapse") : text("展开","Expand"))+" "+agent.name;
    const price=branchCost(agent);
    const key="agent-"+agent.id;
    const toggle=()=>{
      const next=open ? [...folded,agent.id] : folded.filter(id=>id!==agent.id);
      setLocal(next);
      onCollapsedChange?.(next);
    };
    const groupClass=cn("mt-3 grid gap-3 pl-6",depth===0 && "@[560px]:mt-10 @[560px]:flex @[560px]:justify-center @[560px]:gap-2 @[560px]:pl-0 @[560px]:[&>li]:basis-[248px]",depth===1 && "@[560px]:pl-8");
    if(open)for(const child of children)edges.push({from:agent.id,to:child.id,horizontal:depth>0,color:child.status==="running" ? "text-fg-grey-600" : "text-fg-grey-400",revision:reduced ? undefined : child.id});
    const nested=open && children.length ? children.map(c=>branch(c,depth+1)) : null;
    return <li key={agent.id} role="treeitem" aria-selected={agent.id===selectedId} aria-label={agent.name+" · "+label} aria-expanded={children.length ? open : undefined} className="min-w-0">
      <div data-link-node={agent.id} className={cn("relative h-28",depth===0 && "mx-auto @[560px]:right-4 @[560px]:max-w-[216px]",depth===1 && "@[560px]:mr-8")}>
        <div ref={reduced ? undefined : enterBranch} data-status={agent.status} className={cn("relative h-full rounded-lg bg-background px-2.5 py-2 text-xs shadow-xs ring-1 ring-fg-grey-200 hover:ring-fg-grey-400 motion-safe:transition-shadow motion-safe:duration-200",selectedId===agent.id && "ring-foreground")}>
        <button type="button" {...trigger(key)} data-branch-hit="" onKeyDown={event=>{
          const item=event.currentTarget.closest('[role="treeitem"]');
          const tree=item?.closest('[role="tree"]');
          if (!item || !tree) return;
          const hits=Array.from(tree.querySelectorAll<HTMLButtonElement>("[data-branch-hit]")).filter(node=>!node.closest("[inert]"));
          const index=hits.indexOf(event.currentTarget);
          const target={Home:0,End:hits.length-1,ArrowDown:index+1,ArrowUp:index-1}[event.key];
          if (target!==undefined) {
            event.preventDefault();
            hits[target]?.focus();
          } else if (event.key==="ArrowRight") {
            event.preventDefault();
            if (children.length) {
              if (open) hits[index+1]?.focus();
              else toggle();
            }
          } else if (event.key==="ArrowLeft") {
            event.preventDefault();
            if (children.length && open) toggle();
            else item.parentElement?.closest('[role="treeitem"]')?.querySelector<HTMLButtonElement>("[data-branch-hit]")?.focus();
          }
        }} aria-pressed={selectedId===agent.id} onClick={e=>{onSelect?.(agent.id);trigger(key).onClick(e);}} className="block w-full text-left after:absolute after:inset-0">
          <span className="flex h-9 items-start gap-2">
            <span className="mt-[7px] grid size-[22px] shrink-0 place-items-center rounded-md bg-background text-fg-grey-700 shadow-xs ring-1 ring-inset ring-fg-grey-200">{agent.avatar ?? <AgentMark/>}</span>
            <span className="mr-auto min-w-0"><strong title={agent.name} className={cn("block truncate text-[13px] leading-4 font-medium",labelTracking(agent.name))}>{agent.name}</strong><span title={agent.model ?? agent.role} className={cn("mt-0.5 block truncate leading-[18px] text-fg-grey-700",agent.model ? "text-[11px]" : "text-xs")}>{agent.model ?? agent.role}</span></span>
            <span className={cn("flex shrink-0 items-center gap-1 rounded px-1.5 text-xs leading-[18px] font-medium",labelTracking(label),active ? "bg-fg-grey-100 text-fg-black" : agent.status==="failed" ? "bg-fg-red-50 text-fg-red" : agent.status==="waiting" ? "bg-fg-yellow-50 text-fg-yellow-700" : agent.status==="done" ? "bg-fg-green-50 text-fg-green-700" : "bg-fg-grey-100 text-fg-grey-600")}>
              {active ? <i className="size-3 rounded-full border border-t-transparent motion-safe:animate-[spin_900ms_linear_infinite]"/> : agent.status==="done"?<span aria-hidden>✓</span>:agent.status==="failed"?<DangerTriangleLinear aria-hidden size={12}/>:agent.status==="waiting"?<ClockCircleLinear aria-hidden size={12}/>:null}{label}
            </span>
          </span>
          <span className="my-0.5 line-clamp-2 h-9 leading-[18px] wrap-anywhere text-fg-grey-700" title={agent.activity ?? agent.detail}>
            {agent.toolMarks?.map((tool,i)=><span key={i} className="inline-flex size-4 items-center justify-center rounded align-middle bg-background ring-1 ring-inset ring-fg-grey-200">{tool}</span>)} {agent.activity ?? agent.detail}
          </span>
          <span className="block truncate pr-8 text-[11px] leading-5 text-fg-grey-700 tabular-nums">
            <span className={cn("font-medium text-fg-black",active && !reduced && "forge-text-shimmer [animation-duration:1100ms]!")}>{formatCost(price,currency)}</span>{agent.duration!=null && " · "+formatDuration(agent.duration,locale)}
          </span>
        </button>
        {!!children.length && <button type="button" aria-expanded={open} aria-label={foldName} className="absolute right-2 bottom-1.5 flex min-h-6 items-center gap-1 rounded px-1 text-fg-grey-700 hover:bg-fg-grey-100 motion-safe:transition-colors motion-safe:duration-[160ms]" onClick={toggle}><span className="sr-only">{open?text("折叠","Collapse"):text("展开","Expand")}</span>{open ? children.length : "+"+(collect(agent).length-1)}<AltArrowDownLinear size={12} className={cn("motion-safe:transition-transform motion-safe:duration-[220ms]",!open && "-rotate-90")}/></button>}
      </div>
      </div>
      {children.length>0 && (reduced || typeof Element==="undefined" || typeof Element.prototype.animate!=="function"
        ? nested && <ul role="group" className={groupClass}>{nested}</ul>
        : <AnimatePresence initial={false}>{nested && <BranchGroup key={agent.id} className={groupClass}>{nested}</BranchGroup>}</AnimatePresence>)}
    </li>;
  }
  const tree=branch(root,0);
  return <section data-motion={reduced ? "none" : "auto"} className={cn("forge-surface-card @container relative mx-auto w-full min-w-0 max-w-[760px] text-xs",className)} onKeyDown={e=>{if(panel && e.key==="Escape")close();}}>
    <header className="mb-4 flex flex-wrap items-center gap-2 leading-5">
      <h3 ref={summary} tabIndex={-1} className="mr-auto flex items-center gap-2 text-[13px] font-medium"><svg aria-hidden width="16" height="14" viewBox="0 0 16 14" fill="currentColor"><path d="M7 1Q8 5 12 6Q8 7 7 11Q6 7 2 6Q6 5 7 1Z"/><circle cx="12" cy="11" r="1" opacity=".55"/></svg><span className={labelTracking(text("智能体","Agents"))}>{text("智能体","Agents")}</span></h3>
      <div aria-live="polite" className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-fg-grey-700">
        <span>{agents.length}{text(" 个智能体"," agents")}</span>
        {!!running && <span className="text-fg-black">{running}{text(" 运行中"," running")}</span>}
        {!!waiting.length && <button type="button" {...trigger("waiting")} className="-my-px inline-flex h-[22px] items-center gap-0.5 rounded-[5px] bg-fg-yellow-50 pr-1 pl-[7px] font-medium text-fg-yellow-700 hover:brightness-95 motion-safe:transition-colors motion-safe:duration-[160ms]">{waiting.length}{text(" 待确认"," need you")}<AltArrowDownLinear aria-hidden size={12}/></button>}
        {!!failed.length && <button type="button" {...trigger("failed")} className="-my-px inline-flex h-[22px] items-center gap-0.5 rounded-[5px] bg-fg-red-50 pr-1 pl-[7px] font-medium text-fg-red hover:brightness-95 motion-safe:transition-colors motion-safe:duration-[160ms]">{failed.length}{text(" 失败"," failed")}<AltArrowDownLinear aria-hidden size={12}/></button>}
        <span className={cn("font-medium text-fg-black tabular-nums",!!running && !reduced && "forge-text-shimmer [animation-duration:1100ms]!")}>{formatCost(branchCost(root),currency)}</span>
      </div>
    </header>
    <div className="relative"><ul role="tree" aria-label={text("智能体分工","Agent tree")}>{tree}</ul><AgentLinks key={reduced ? "static" : "animated"} durationMs={420} branches ports edges={edges}/></div>
    {panel && matches.length>0 && <div key={panel} role="dialog" aria-label={matches[0].name} className="absolute inset-x-1 top-8 z-10 mx-auto max-h-72 max-w-xs space-y-3 overflow-auto rounded-xl bg-background p-3 shadow-lg ring-1 ring-fg-grey-200 motion-safe:animate-[forge-fade-up_280ms_ease-out]">
      <button type="button" className="float-end size-6" aria-label={text("关闭","Close")} autoFocus={!onAction || !["waiting","failed"].includes(matches[0].status)} onClick={()=>close()}>×</button>
      {matches.map((agent,i)=>{
        const pending=agent.status==="waiting";
        return <div key={agent.id} className="space-y-0.5 leading-[18px] wrap-anywhere"><strong className={cn("text-[13px] font-medium",labelTracking(agent.name))}>{agent.name}</strong><p>{agent.detail ?? agent.activity}</p>
          <p className="text-fg-grey-600">{[agent.model,agent.role,formatCost(branchCost(agent),currency)].filter(Boolean).join(" · ")}</p>
          {onAction && (pending || agent.status==="failed") && <div className={cn("flex gap-3 pt-1.5",labelTracking(text("操作","Actions")))}>
            <button type="button" autoFocus={!i} className="rounded bg-foreground px-2 py-1 text-background" onClick={()=>{close(true);onAction(agent,pending?"approve":"retry");}}>{pending?text("批准","Approve"):text("重试","Retry")}</button>
            <button type="button" onClick={()=>{close(true);onAction(agent,pending?"reject":"dismiss");}}>{pending?text("拒绝","Reject"):text("忽略","Dismiss")}</button>
          </div>}
        </div>;
      })}
    </div>}
  </section>;
}

/** Who started whom: an orchestrator and its sub-agents as a live tree, with status, time and cost rolling up each branch. */
export function AgentTree(props: AgentTreeProps) {
  if(props.layout==="tree")return <BranchTree {...props}/>;
  const {root,selectedId,onSelect,onAction,layout,currency,locale="zh",className}=props;
  return <ul aria-label={pick(locale, "智能体", "Agents")} className={cn("flex flex-col tracking-fg", className)}><TreeNode root agent={root} selectedId={selectedId} onSelect={onSelect} onAction={onAction} layout={layout} currency={currency} locale={locale} /></ul>;
}

/* ───────────────────────── AgentLanes ───────────────────────── */

export type LaneBlock = {
  id: string;
  laneId: string;
  /** Id of the upstream block that handed this task over. */
  fromId?: string;
  title: string;
  description?: ReactNode;
  tools?: ReactNode;
  /** Milliseconds since the run began. */
  start: number;
  /** Omit while it is still running; it then grows to `now`. */
  end?: number;
  status: "running" | "waiting" | "done" | "failed";
};

export type AgentLanesProps = {
  lanes: { id: string; name: string; model?: string; icon?: ReactNode }[];
  blocks: LaneBlock[];
  /** Milliseconds since the run began. */
  now: number;
  /** Fixed timeline window in milliseconds. It follows now once the run exceeds this duration. */
  duration?: number;
  windowControls?: ReactNode;
  onDecision?: (id: string, approved: boolean) => void;
  onSelect?: (id: string) => void;
  title?: ReactNode;
  locale?: AgentLocale;
  size?: "md" | "sm";
  motion?: import("../lib/motion").MotionPreference;
  className?: string;
};

const LANE_STYLE: Record<LaneBlock["status"], string> = {
  running: "bg-fg-black/[0.09] text-fg-black border-r-2 border-fg-black",
  waiting: "bg-fg-yellow-500/15 text-fg-yellow-800",
  done: "bg-fg-black/[0.055] text-fg-grey-800",
  failed: "bg-fg-red/10 text-fg-red",
};

/** Where every agent is right now: one lane per agent, tasks as blocks growing into "now". */
export function AgentLanes({ lanes, blocks, now, duration, windowControls, onDecision, onSelect, title, locale = "zh", size = "md", motion = "auto", className }: AgentLanesProps) {
  const span = duration && duration > 0 ? duration : Math.max(1, now, ...blocks.map(block => block.end ?? now));
  const start = Math.max(0, now - span);
  const elapsed = now - start;
  const position = (value: number) => `${(value / span) * 100}%`;
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const visible = blocks.filter(block => block.start <= now && (block.end == null || block.end > start || block.start === start)
    && lanes.some(lane => lane.id === block.laneId));
  const running = visible.filter(b => b.status === "running").length;
  const waiting = visible.filter(b => b.status === "waiting").length;
  const [review, setReview] = useState<string>();
  const request = visible.find(b => b.id === review);
  const origin = useRef<HTMLButtonElement>(null);
  const panel = useId();
  const row = size === "sm" ? 42 : 50.4;
  const anchor = request ? lanes.findIndex(lane => lane.id === request.laneId) : -1;
  const above = anchor >= lanes.length / 2;
  const labels = { running: t("运行中", "Running"), done: t("已完成", "Done"), waiting: t("待你确认", "Needs you"), failed: t("失败", "Failed") };
  function close() {
    setReview(undefined);
    origin.current?.focus();
  }
  const handoffs = visible.flatMap(target => {
    const source = visible.find(b => b.id === target.fromId);
    if (!source || source.end == null || source.end > now || target.start < start) return [];
    const i = lanes.findIndex(l => l.id === source.laneId);
    const j = lanes.findIndex(l => l.id === target.laneId);
    if (i < 0 || j < 0) return [];
    const x = (source.end - start) / span * 1000, u = (target.start - start) / span * 1000;
    const y = (i + .5) * row, v = (j + .5) * row;
    return [{ id: target.id, live: target.status === "running", path: `M${x} ${y} C${x+24} ${y} ${u-24} ${v} ${u} ${v}` }];
  });
  const time = (ms: number) => ms === 0 ? "0" : ms >= 60000 && ms % 60000 === 0 ? ms / 60000 + t("分", "m") : formatDuration(ms, locale);
  const info = (b: LaneBlock) => [lanes.find(l => l.id === b.laneId)?.name, b.title, labels[b.status], time(Math.max(0, Math.min(b.end ?? now, now) - b.start))].join(" · ");
  const [controlsOpen, setControlsOpen] = useState(false);
  const windowLabel = duration && elapsed === span ? t("最近 ", "Last ") + time(span) : time(span);
  const windowClass = "ml-auto shrink-0 rounded-[6px] bg-fg-black/5 px-2 py-0.5 font-medium tabular-nums";
  const heading = title ?? t("助手", "Agents");
  const decisionClass = cn("cursor-pointer rounded-md px-3 py-1.5 focus-visible:outline-2 motion-safe:transition-colors", locale === "zh" && "tracking-[0.04em]");
  return <section data-motion={motion} className={cn("@container relative mx-auto w-full max-w-[760px] min-w-0 rounded-[10px] bg-background text-fg-black shadow-xs ring-1 ring-inset ring-fg-grey-200", motion === "none" && "[&_*]:animate-none! [&_*]:transition-none!", className)}
    onKeyDown={e => { if (request && e.key === "Escape") { e.stopPropagation(); close(); } }}>
    <header className="flex min-h-[50.9px] flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-fg-grey-200 px-4 py-2 text-xs text-fg-grey-700">
      <h3 className={cn("flex min-w-0 items-center gap-2.5 text-[13px] leading-5 font-medium text-fg-black wrap-anywhere", labelTracking(heading))}><StarsLinear size={16} className="shrink-0" />{heading}</h3>
      <span className="flex items-center gap-1.5 tabular-nums"><span aria-hidden className={cn("size-1.5 rounded-full", running ? "bg-fg-black motion-safe:animate-[pulse_1600ms_ease-in-out_infinite]" : "bg-fg-grey-400")} />{running} {labels.running}</span>
      <span role="status" className={waiting ? "flex items-center gap-1.5 text-fg-yellow-800 tabular-nums" : "sr-only"}>
        <span aria-hidden className="size-1.5 rounded-full bg-fg-yellow-700" />{waiting} {labels.waiting}
      </span>
      {windowControls ? <AnchoredPanel open={controlsOpen} onOpenChange={setControlsOpen} label={windowLabel}
        trigger={<button type="button" className={cn(windowClass,"cursor-pointer hover:bg-fg-black/10 focus-visible:outline-2")}>{windowLabel}</button>}
        className="flex flex-wrap items-center gap-1 p-1">{windowControls}</AnchoredPanel>
        : <span className={windowClass}>{windowLabel}</span>}
    </header>
    <div className="relative pt-[27.3px] pr-[16.8px] pb-[12.6px] [--names:48px] @min-[520px]:[--names:176.4px]">
      <div aria-hidden className="pointer-events-none absolute top-[27.3px] right-[16.8px] bottom-[12.6px] left-[var(--names)]">
        {[1, 2, 3, 4, 5].map(i => {
          const offset = span*i/6 - elapsed;
          if (Math.abs(offset) < span/10) return null;
          return <span key={i} className={cn("absolute inset-y-0 w-px bg-fg-grey-200/50", i % 2 === 1 && "@max-[520px]:hidden")} style={{ left: position(span*i/6) }}>
            <span className="absolute -top-[22px] -translate-x-1/2 text-[11px] leading-[14px] whitespace-nowrap text-fg-grey-700 tabular-nums">{offset < 0 ? "−" : "+"}{time(Math.round(Math.abs(offset)))}</span>
          </span>;
        })}
        <span className={cn("absolute -top-[22px] whitespace-nowrap rounded bg-fg-black/[0.07] px-1 text-[10.5px] leading-[14px] font-medium text-fg-black", elapsed > span*.8 ? "-translate-x-full" : elapsed > span*.2 && "-translate-x-1/2")} style={{ left: position(elapsed) }}>{t("现在", "now")}</span>
      </div>
      {handoffs.length > 0 && <div className="pointer-events-none absolute top-[27.3px] right-[16.8px] left-[var(--names)]" style={{ height: lanes.length * row }}>
        <svg aria-hidden className="size-full" viewBox={`0 0 1000 ${lanes.length * row}`} preserveAspectRatio="none">
          {handoffs.map(edge => <path key={edge.id} d={edge.path} fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" className={cn("motion-reduce:[stroke-dashoffset:0]!", edge.live ? "text-fg-grey-700" : "text-fg-grey-400")}>
            {edge.live && motion !== "none" && <animate attributeName="stroke-dashoffset" from="0" to="-6" dur="900ms" repeatCount="indefinite" />}
          </path>)}
        </svg>
      </div>}
      {lanes.map(lane => {
        const tasks = visible.filter(b => b.laneId === lane.id);
        const pending = tasks.some(b => b.status === "waiting");
        const idle = !pending && !tasks.some(b => b.status === "running");
        return <div key={lane.id} className="group/lane relative flex items-center rounded-md hover:bg-fg-black/[0.025] focus-within:bg-fg-black/[0.025] motion-safe:transition-colors motion-safe:duration-[240ms]" style={{ height: row }}>
          <div className="flex w-[var(--names)] shrink-0 items-center gap-2.5 px-3 @min-[520px]:pl-4" title={lane.name}>
            <span className="grid size-6 shrink-0 place-items-center rounded-[6px] @min-[520px]:size-[25.2px] ring-1 ring-inset ring-fg-grey-200">{lane.icon ?? <AgentMark />}</span>
            <span className="min-w-0 text-[13px] font-medium @max-[520px]:sr-only">
              <span className="flex items-center leading-[21px]">
                <span className={cn("truncate", labelTracking(lane.name))}>{lane.name}</span>
                <span aria-hidden={!idle && !pending} className={cn("grid shrink-0 motion-safe:transition-[grid-template-columns,margin-left,opacity] motion-safe:duration-[320ms,320ms,220ms]", idle || pending ? "ml-1 grid-cols-[1fr] opacity-100" : "grid-cols-[0fr] opacity-0")}>
                  <span className="overflow-hidden"><span className={cn("block rounded px-1 text-[11px] leading-4 whitespace-nowrap", locale === "zh" && "tracking-[0.04em]", pending ? "bg-fg-yellow-500/10 text-fg-yellow-800" : "bg-fg-black/5 text-fg-grey-700")}>{pending ? labels.waiting : t("空闲", "Idle")}</span></span>
                </span>
              </span>
              <span className="block truncate text-xs leading-[16.8px] font-normal text-fg-grey-700">{lane.model}</span>
            </span>
          </div>
          <ul aria-label={lane.name} className="relative h-full min-w-0 flex-1 border-b border-fg-grey-200/50">
            {tasks.map(block => {
              const actionable = block.status === "waiting" && !!onDecision;
              const enabled = !!onSelect || actionable;
              const left = Math.max(0, block.start - start);
              const right = Math.min(block.end ?? now, now) - start;
              const width = Math.max(0,right - left);
              return <li key={block.id}>
                <button type="button" data-task={block.id} data-status={block.status} disabled={!enabled} aria-label={info(block)} title={info(block)}
                  aria-haspopup={enabled ? "dialog" : undefined} aria-expanded={enabled ? block.id === review : undefined}
                  aria-controls={block.id === review ? panel : undefined}
                  onClick={e => {
                    origin.current = e.currentTarget;
                    setReview(review === block.id ? undefined : block.id);
                    if (!actionable) onSelect?.(block.id);
                  }}
                  className={cn("@container/task absolute top-1/2 flex h-[29.4px] -translate-y-1/2 items-center gap-1.5 overflow-hidden rounded-[6px] px-2 text-left text-xs font-medium enabled:cursor-pointer enabled:hover:ring-1 focus-visible:outline-2 aria-expanded:ring-1 motion-safe:transition-[left,width,background-color,color] motion-safe:duration-300 motion-safe:ease-linear", LANE_STYLE[block.status],
                    block.status === "running" && "bg-[linear-gradient(100deg,transparent_35%,var(--background)_50%,transparent_65%)] bg-size-[200%_100%] motion-safe:animate-[forge-shimmer_2200ms_ease-in-out_infinite]") }
                  style={{ left: left > span*.85 ? `min(${position(left)}, calc(100% - 1.5rem))` : position(left), width: position(width), minWidth: "1.5rem" }}>
                  <span aria-hidden className="hidden shrink-0 items-center gap-1 @min-[80px]/task:flex">{block.tools ?? <AgentMark />}</span>
                  <span dir="auto" className={cn("truncate", labelTracking(block.title))}>{block.title}</span>
                  {block.status === "waiting" && <span aria-hidden className={cn("ml-auto flex shrink-0 items-center gap-1 rounded bg-background px-1.5 text-[11px] leading-[18px] motion-safe:animate-[pulse_1600ms_ease-in-out_infinite] @max-[146px]/task:hidden", labelTracking(labels.waiting))}><DangerTriangleLinear size={12} />{labels.waiting}</span>}
                </button>
              </li>;
            })}
          </ul>
        </div>;
      })}
      {request && <div role="dialog" id={panel} aria-label={request.title}
        onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget) && e.relatedTarget !== origin.current) setReview(undefined); }}
        style={above ? {bottom:12.6+(lanes.length-anchor)*row-6} : {top:27.3+(anchor+1)*row-6}}
        className="absolute right-4 z-10 flex w-[292px] max-w-[calc(100%-32px)] flex-wrap items-center justify-end gap-2 rounded-xl bg-background p-3 text-[13px] leading-[18px] text-fg-black shadow-lg ring-1 ring-fg-grey-200 motion-safe:animate-[forge-fade-up_180ms_ease-out_both]">
        <div className="w-full space-y-0.5 wrap-anywhere">
          <strong className={cn("block pr-6 leading-5 font-medium", labelTracking(request.title))}>{request.title}</strong>
          <div className="text-[12px] leading-[18px] text-fg-grey-700">{request.description ?? info(request)}</div>
        </div>
        {request.status === "waiting" && onDecision && <>
          <button type="button" className={cn(decisionClass, "border border-fg-grey-200 hover:bg-fg-grey-100")} onClick={() => { close(); onDecision(request.id, false); }}>{t("驳回", "Reject")}</button>
          <button type="button" autoFocus className={cn(decisionClass, "bg-foreground text-background hover:bg-foreground/90")} onClick={() => { close(); onDecision(request.id, true); }}>{t("批准", "Approve")}</button>
        </>}
        <button type="button" aria-label={t("关闭", "Close")} autoFocus={request.status !== "waiting" || !onDecision} className="absolute top-2 right-2 size-6 cursor-pointer rounded-md hover:bg-fg-grey-100 focus-visible:outline-2" onClick={close}>×</button>
      </div>}
    </div>
  </section>;
}
