"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRightLinear, CardBold, ChatRoundLinear, CodeLinear, DocumentTextLinear, LetterLinear, StarsLinear, WidgetLinear } from "../../../icons";
import { AnchoredPanel } from "../../../internal/anchored-panel";
import { Avatar } from "../avatar";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import type { MotionPreference } from "../../../lib/motion";
import { useReducedMotion } from "../../../internal/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type OrgAssistant = { id: string; name: string; model: string; status: "working" | "idle" | "waiting"; request?: string; task?: string; tools?: string[]; agents?: OrgAssistant[] };
export type OrgPerson = { id: string; name: string; role: string; avatar?: string; reports?: OrgPerson[]; agents?: OrgAssistant[] };
export type AgentOrgChartProps = {
  title: string;
  root: OrgPerson;
  onInspectChange?: (open: boolean) => void;
  onResolve?: (agentId: string, reply?: string) => void;
  onEscalate?: (agentId: string, ownerId: string) => void;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

type Node = {
  id: string;
  value: OrgAssistant | OrgPerson;
  owner: OrgPerson;
  parent?: Node;
  children: Node[];
  level: number;
  leaves: number;
};

function nodeFor(value: OrgPerson | OrgAssistant, owner: OrgPerson, parent?: Node): Node {
  const id = ("role" in value ? "person-" : "agent-") + value.id;
  const node: Node = { id, value, owner, parent, level: (parent?.level ?? 0) + 1, children: [], leaves: 1 };
  node.children = [
    ...("role" in value ? value.reports ?? [] : []),
    ...(value.agents ?? []),
  ].map(child => nodeFor(child, "role" in child ? child : owner, node));
  node.leaves = Math.max(1, node.children.reduce((sum, child) => sum + child.leaves, 0));
  return node;
}

function sequence(node: Node): Node[] {
  return [node, ...node.children.flatMap(sequence)];
}

function ancestors(node?: Node): Node[] {
  return node ? [node, ...ancestors(node.parent)] : [];
}

function AgentPixels({ index, active = false, small = false }: { index:number; active?:boolean; small?:boolean }) {
  const pattern = ["101111101","110011110","101010101","010111010","111101101"][index % 5];
  return <span aria-hidden className={cn("grid shrink-0 grid-cols-3 grid-rows-3 gap-px",small ? "size-2.5" : "size-4")}>
    {Array.from(pattern,(bit,i) => <span key={i} style={{animationDelay:(Math.floor(i/3)+i%3)*120+"ms"}} className={cn(bit === "1" && "rounded-[1px] bg-current",active && "motion-safe:animate-[forge-pulse-dot_1200ms_ease-in-out_infinite]")} />)}
  </span>;
}

function ToolIcon({ tool }: { tool:string }) {
  const Icon = /邮件|mail/i.test(tool) ? LetterLinear : /支付|stripe/i.test(tool) ? CardBold :
    /聊天|slack/i.test(tool) ? ChatRoundLinear : /代码|GitHub|部署/i.test(tool) ? CodeLinear :
      /文档|知识库|Notion/i.test(tool) ? DocumentTextLinear : WidgetLinear;
  return <span title={tool} aria-hidden className="grid size-[18px] shrink-0 place-items-center rounded-[5px] bg-background ring-1 ring-inset ring-fg-grey-200"><Icon size={12}/></span>;
}

function enterCard(element: HTMLSpanElement | null) {
  if (!element || element.closest("[inert]") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  element.animate?.([{opacity:0,transform:"translateY(4px) scale(.97)"},{opacity:1,transform:"none"}],
    {duration:420,delay:Number(element.dataset.order ?? 0)*50,fill:"backwards",easing:"cubic-bezier(.32,.72,.24,1)"});
}

export function AgentOrgChart({ title, root, onEscalate, onResolve, onInspectChange, motion = "auto", locale = "zh", className }: AgentOrgChartProps) {
  const reduced = useReducedMotion(motion);
  const [hover, highlight] = useState<string>();
  const [reply, write] = useState("");
  const [selected, select] = useState<string>();
  const [pulse, setPulse] = useState<{ agent: string; revision: number }>();
  const [tab, setTab] = useState<string>();
  const [compact, stack] = useState(false);
  const chart = useRef<HTMLDivElement>(null);

  const t = (zh: string, en: string) => pick(locale, zh, en);
  const tree = nodeFor(root, root);
  const minimum = tree.leaves * 196 - 14;
  useLayoutEffect(() => {
    const el = chart.current;
    if (!el) return;
    const measure = () => stack(el.clientWidth > 0 && el.clientWidth < minimum);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [minimum]);
  const nodes = sequence(tree);
  const agents = nodes.filter(n => "status" in n.value);
  const waiting = agents.filter(n => "status" in n.value && n.value.status === "waiting");
  const chosen = nodes.find(n => n.id === selected);

  const closeButton = useRef<HTMLButtonElement>(null);
  const pendingSelection = !!chosen && "status" in chosen.value && chosen.value.status === "waiting";
  const previousRequest = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    // Keep the keyboard inside the details panel when the resolved form disappears.
    if (selected && selected === previousRequest.current && !pendingSelection && document.activeElement === document.body) {
      closeButton.current?.focus({ preventScroll: true });
    }
    previousRequest.current = pendingSelection ? selected : undefined;
  }, [selected, pendingSelection]);

  const path = ancestors(nodes.find(n => n.id === (selected ?? hover)));
  const tabStop = nodes.find(n => n.id === tab) ?? tree;
  const edges = nodes.flatMap(node => {
    if (!node.parent) return [];
    const pending = waiting.some(item => item.owner !== node.value && ancestors(item).includes(node) && item.owner === node.owner);
    return [{
      from: node.parent.id, to: node.id, reverse: true, trace: pending && !reduced,
      color: pending ? "text-fg-yellow-700" : path.includes(node) ? "text-fg-black" : "text-fg-grey-400",
      active: path.length ? path.includes(node) : undefined,
      revision: !reduced && pulse?.agent === node.id ? pulse.revision : undefined,
    }];
  });
  const state = (a: OrgAssistant) => a.status === "working" ? t("工作中", "Working") : a.status === "waiting" ? t("待处理", "Waiting") : t("空闲", "Idle");
  const tones = ["text-fg-black","text-fg-violet-500","text-fg-cyan-700","text-fg-violet-700","text-fg-green-700"];
  const surfaces = [
    "from-fg-black/[0.035] ring-fg-grey-200", "from-fg-violet-500/10 ring-fg-violet-500/25",
    "from-fg-cyan-500/10 ring-fg-cyan-500/25", "from-fg-violet-400/10 ring-fg-violet-400/25",
    "from-fg-green-500/10 ring-fg-green-500/25",
  ];
  const action = cn("cursor-pointer rounded-md focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-150", locale === "zh" && "tracking-[0.04em]");
  const waitingDot = cn("absolute -top-0.5 -right-0.5 size-2 rounded-full bg-fg-yellow-500 ring-2 ring-background motion-safe:starting:opacity-0 motion-safe:starting:scale-[.4] motion-safe:transition-[scale,opacity] motion-safe:duration-[320ms]",
    !reduced && "before:absolute before:inset-0 before:rounded-full before:bg-fg-yellow-500/40 motion-safe:before:animate-[ping_1400ms_ease-out_infinite]");
  const tone = (node:Node) => tones[agents.indexOf(node)%tones.length];
  function inspect(node?: Node) {
    write("");
    select(node?.id);
    if (node) setTab(node.id);
    onInspectChange?.(!!node);
  }
  function navigate(e: React.KeyboardEvent, node: Node) {
    const peers = compact ? nodes : nodes.filter(n => n.level === node.level);
    const index = peers.indexOf(node);
    const next = {
      Home: tree, End: nodes.at(-1),
      ArrowUp: compact ? peers[index-1] : node.parent,
      ArrowDown: compact ? peers[index+1] : node.children[0],
      ArrowLeft: compact ? node.parent : peers[index-1],
      ArrowRight: compact ? node.children[0] : peers[index+1],
    };
    if (!Object.hasOwn(next,e.key)) return;
    e.preventDefault();
    const target = next[e.key as keyof typeof next];
    if (target) chart.current?.querySelectorAll<HTMLButtonElement>('[role="treeitem"]')[nodes.indexOf(target)]?.focus();
  }
  function branch(node: Node): ReactNode {
    const item = node.value;
    const siblings = node.parent?.children ?? [node];
    const owned = agents.filter(a => a.owner === item);
    const pending = waiting.filter(a => a.owner === item);
    const person = "role" in item;
    const tools = !person ? item.tools ?? [] : [];
    const pendingRoute = waiting.some(request => request.owner === node.owner && ancestors(request).includes(node));
    const summary = person ? [
      item.reports?.length && t(`管理 ${item.reports.length} 人`, `Leads ${item.reports.length}`),
      owned.length && t(`负责 ${owned.length} 个助手`, `Owns ${owned.length} agents`),
    ].filter(Boolean).join(" · ") || t("暂无下属","No reports") : state(item);
    const alert = pending[0];
    const direct = node.parent;
    const related = person ? [...node.children.filter(child => "role" in child.value), ...owned] : node.children;
    const identity = <>
      {person ? <span className="relative grid size-[30px] shrink-0 place-items-center [&>img]:size-[30px] [&>div]:size-[30px]">
        {item.avatar ? <Avatar size="sm" src={item.avatar} initials={item.name.slice(0,1)} /> : <span className="grid size-[30px] place-items-center rounded-full bg-fg-black/5">{item.name[0]}</span>}
        {alert && <span aria-hidden className={waitingDot} />}</span>
        : <span className={cn("relative grid size-[30px] shrink-0 place-items-center rounded-lg bg-current/5 ring-1 ring-inset ring-current/15",tone(node))}>
          <AgentPixels index={agents.indexOf(node)} active={item.status === "working"}/>
          {item.status === "waiting" && <span aria-hidden className={waitingDot} />}
        </span>}
      <span className="min-w-0 flex-1 text-left"><strong title={item.name} className={cn("block truncate text-[13px] leading-[17px] font-medium text-fg-black",labelTracking(item.name))}>{item.name}</strong>
        <span className="flex items-center gap-1 text-xs leading-4 text-fg-grey-700">{!person && <StarsLinear size={12} className="shrink-0"/>}<span className="truncate" title={person ? item.role : item.model}>{person ? item.role : item.model}</span></span>
      </span>
    </>;
    const trigger = <button type="button" role="treeitem" tabIndex={node === tabStop ? 0 : -1} aria-level={node.level} aria-posinset={siblings.indexOf(node)+1} aria-setsize={siblings.length}
      aria-label={[item.name, person ? item.role : item.model, summary, ...tools, !person && item.request, pending.length ? t("有待处理请求", "Request waiting") : ""].filter(Boolean).join(" · ")}
      aria-selected={chosen === node} aria-haspopup="dialog" data-link-node={node.id}
      onMouseEnter={() => highlight(node.id)} onMouseLeave={() => highlight(undefined)}
      onFocus={() => { setTab(node.id); highlight(node.id); }} onBlur={() => highlight(undefined)}
      onKeyDown={e => navigate(e,node)}
      className={cn("relative h-20 shrink-0 cursor-pointer rounded-[10px] text-left text-xs motion-safe:transition-opacity motion-safe:duration-[240ms] focus-visible:outline-2", compact ? "w-full" : "w-[182px]", !!path.length && !path.includes(node) && "opacity-45")}>
      {!compact && direct && <span aria-hidden className={cn("absolute -top-[7px] left-1/2 -translate-x-1/2 border-x-4 border-t-[7px] border-x-transparent motion-safe:transition-colors motion-safe:duration-[240ms]",!person && pendingRoute ? "border-t-fg-yellow-700" : "border-t-fg-grey-400")} />}
      <span ref={motion === "none" ? undefined : enterCard} data-order={nodes.indexOf(node)} className={cn("block h-20 rounded-[10px] bg-fg-black/[0.035] ring-1 ring-inset ring-fg-grey-200 motion-safe:transition-shadow motion-safe:duration-[240ms]",chosen === node && "shadow-md")}>
        <span className={cn("flex h-[52px] items-center gap-[9px] rounded-[10px] bg-background px-2.5 shadow-xs ring-1 ring-inset ring-fg-grey-200 motion-safe:transition-shadow motion-safe:duration-[240ms]",alert && "ring-fg-yellow-500/50",
          !person && cn("bg-linear-to-b to-transparent",surfaces[agents.indexOf(node)%surfaces.length]))}>
          {identity}
        </span>
        <span className={cn("flex h-7 items-center gap-1 rounded-b-[10px] px-2.5 text-[11.5px] leading-4 text-fg-grey-700", alert && "bg-linear-to-r from-transparent via-fg-yellow-500/10 to-transparent bg-size-[200%_100%] motion-safe:animate-[forge-shimmer_1600ms_ease-out]")}>
          {alert && "request" in alert.value && alert.value.request ? <span key={alert.id} className="flex min-w-0 flex-1 items-center gap-1.5 text-fg-yellow-800 motion-safe:animate-[sd-forge-answer-in_360ms_ease-out_both]">
            <AgentPixels small index={agents.indexOf(alert)} /><span className="truncate">{alert.value.name}{t("请求确认"," asks")}</span><ArrowRightLinear size={12} className="ml-auto"/>
          </span> : <>
            {person && !!item.reports?.length && <span className="flex shrink-0 -space-x-px">{item.reports.slice(0,3).map(r => <span key={r.id} className="grid size-[15px] place-items-center overflow-hidden rounded-full bg-fg-black/10 text-[10px] [&>img]:size-[15px] [&>div]:size-[15px]">{r.avatar ? <Avatar size="xs" src={r.avatar}/> : r.name[0]}</span>)}</span>}
            {owned.slice(0,3).map(a => <span key={a.id} className={cn("grid size-4 place-items-center rounded bg-current/10",tone(a))}><AgentPixels small index={agents.indexOf(a)}/></span>)}
            {!!tools.length && <span className="flex shrink-0 -space-x-[5px]">{tools.slice(0,3).map((tool,i) => <ToolIcon key={i} tool={tool}/>)}</span>}
            {tools.length > 3 && <span>+{tools.length-3}</span>}
            <span key={summary} className={cn("truncate", !person && "ml-auto", labelTracking(summary), !person && item.status === "working" && !reduced ? "forge-text-shimmer motion-safe:[animation-duration:2.4s]!" : "motion-safe:animate-[sd-forge-answer-in_360ms_ease-out_both]", !person && item.status === "waiting" && "rounded bg-fg-yellow-500/15 px-1 text-fg-yellow-800")}>{summary}</span>
          </>}
        </span>
      </span>
      {!compact && !!node.children.length && <span aria-hidden className={cn("absolute bottom-0 left-1/2 size-[6.5px] -translate-x-1/2 translate-y-1/2 rounded-full border bg-background motion-safe:transition-colors motion-safe:duration-[240ms]",pendingRoute ? "border-fg-yellow-700" : "border-fg-grey-400")}/>}
    </button>;
    return <div key={node.id} className={cn("flex min-w-0 flex-col",compact ? "w-full gap-2" : "items-center gap-9")}>
      <AnchoredPanel label={item.name} align="center" open={chosen === node} trigger={trigger}
        onOpenChange={open => { if (open) inspect(node); else if (chosen === node) inspect(); }}
        className="w-[284px] max-w-[calc(100vw-24px)] space-y-2 rounded-xl bg-background p-3 text-xs leading-[18px] text-fg-black shadow-lg ring-1 ring-fg-grey-200">
        <div className="flex items-center gap-2 border-b border-fg-grey-200 pb-2.5">{identity}
          {!person && <span className={cn("rounded px-1",item.status === "waiting" && "bg-fg-yellow-500/15 text-fg-yellow-700")}>{state(item)}</span>}
          <button ref={chosen === node ? closeButton : undefined} type="button" aria-label={t("关闭","Close")} className={cn(action,"size-6 shrink-0 hover:bg-fg-grey-100")} onClick={() => inspect()}>×</button>
        </div>
        <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-2 gap-y-0.5 wrap-anywhere [&_dt]:text-fg-grey-700">
          {(direct || !person) && <><dt>{person ? t("汇报给","Reports to") : t("负责人","Owner")}</dt>
            <dd>{person ? direct?.value.name : node.owner.name}</dd></>}
          {!person && item.task && <><dt>{t("当前任务","Now")}</dt><dd>{item.task}</dd></>}
          {!person && item.request && <><dt>{item.status === "waiting" ? t("请求","Asks") : t("处理结果","Outcome")}</dt><dd>{node.owner.name} · {item.request}</dd></>}
        </dl>
        {!!related.length && <div className="border-t border-fg-grey-200 pt-2">
          <p className="mb-1 text-fg-grey-700">{person ? summary : t("下级助手","Reports")}</p>
          {related.map(child => <button key={child.id} type="button" className="flex w-full cursor-pointer items-center gap-2 rounded py-1 wrap-anywhere hover:bg-fg-grey-100 focus-visible:outline-2" onClick={() => inspect(child)}>
            {!("role" in child.value) && <AgentPixels index={agents.indexOf(child)} small/>}
            {child.value.name}<span className="ml-auto text-fg-grey-700">{"role" in child.value ? child.value.role : state(child.value)}</span>
          </button>)}
        </div>}
        {!!tools.length && <div className="border-t border-fg-grey-200 pt-2">
          <p className="mb-1 text-fg-grey-700">{t("使用工具","Uses")}</p>
          <ul className="grid grid-cols-2 gap-1.5">{tools.map(tool => <li key={tool} className="flex min-w-0 items-center gap-1.5 wrap-anywhere"><ToolIcon tool={tool}/>{tool}</li>)}</ul>
        </div>}
        {!person && item.status === "waiting" && <>
          <div className="flex items-center justify-end gap-2">
            {onEscalate && <button type="button" className={cn(action,"border border-fg-grey-200 px-2 py-1.5 hover:bg-fg-grey-100")} onClick={() => {
              setPulse(previous => ({ agent:node.id,revision:(previous?.revision ?? 0)+1 }));
              onEscalate(item.id,node.owner.id);
            }}>{t("转交负责人","Escalate")}</button>}
            {onResolve && <button type="button" className={cn(action,"bg-foreground px-3 py-1.5 text-background hover:bg-foreground/90")} onClick={() => onResolve(item.id)}>{t("批准","Approve")}</button>}
          </div>
          {onResolve && <form className="flex items-center gap-2" onSubmit={e => {
            e.preventDefault();
            if (reply.trim()) { onResolve(item.id,reply.trim()); write(""); }
          }}>
            <input className="min-w-0 flex-1 rounded-md border border-fg-grey-200 p-2" aria-label={t("回复内容","Reply text")} placeholder={t("回复内容","Reply text")} value={reply} onChange={e => write(e.target.value)}/>
            <button disabled={!reply.trim()} className={cn(action,"px-1.5 py-1 disabled:cursor-not-allowed disabled:opacity-40")}>{t("回复","Reply")}</button>
          </form>}
        </>}
      </AnchoredPanel>
      {!!node.children.length && <div role="group" className={cn("flex items-start", compact ? "flex-col gap-2 pl-5" : "gap-3.5")}>
        {node.children.map(branch)}
      </div>}
    </div>;
  }
  const working = agents.filter(a => "status" in a.value && a.value.status === "working").length;
  const roll = "inline-block motion-safe:starting:opacity-35 motion-safe:starting:translate-y-[45%] motion-safe:transition-[translate,opacity] motion-safe:duration-[360ms] motion-safe:ease-[cubic-bezier(.32,.72,.24,1)]";
  return <section data-motion={motion} className={cn("relative mx-auto w-full max-w-[804px] min-w-0 px-4 pt-3.5 pb-4 text-sm text-fg-black", motion === "none" && "[&_*]:animate-none! [&_*]:transition-none!", className)}>
    <header className="mb-[18px] flex flex-wrap items-center gap-2 text-xs text-fg-grey-700">
      <strong className={cn("mr-auto text-[13px] leading-5 font-medium text-fg-black wrap-anywhere",labelTracking(title))}>{title}</strong>
      {!!waiting.length && <span className="rounded-md bg-fg-yellow-500/15 px-[7px] leading-5 text-fg-yellow-800 tabular-nums motion-safe:animate-[sd-forge-answer-in_240ms_ease-out]"><span className={roll} key={waiting.length}>{waiting.length}</span> {t("待处理", "waiting")}</span>}
      <span className="tabular-nums">{nodes.length - agents.length} {t("人", "people")} · <span className={roll} key={working}>{working}</span>/{agents.length} {t("助手工作中", "working")}</span>
    </header>
    <span role="status" className="sr-only">{waiting.map(a => a.value.name + " → " + a.owner.name + " " + ("request" in a.value ? a.value.request ?? "" : "")).join(" · ")}</span>
    <div role="tree" aria-label={title} ref={chart} className="relative [&>svg_g]:motion-safe:transition-[color,opacity] [&>svg_g]:motion-safe:duration-[240ms]">
      {branch(tree)}
      <AgentLinks edges={edges} relay={!compact} horizontal={compact} />
    </div>
  </section>;
}
