"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useReducedMotion } from "../../../internal/motion";
import { Modal } from "../modal";

import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type MemorySource = { id: string; fact: string; context: string; source: string; learned?: string; uses?: number; outdated?: boolean; icon?: ReactNode };
export type MemoryTool = { id: string; name: string; access: string; activity: string; time: string; calls?: number; icon?: ReactNode };
export type MemoryGraphProps = {
  agent: string;
  memories: MemorySource[];
  tools: MemoryTool[];
  activeTool?: string;
  activeMemory?: string;
  disabledMemories?: string[];
  disabledTools?: string[];
  onToggleMemory?: (id: string) => void;
  onToggleTool?: (id: string) => void;
  onForget?: (id: string) => void;
  onFiles?: (files: File[]) => void;
  onConnect?: () => void;
  onSelectTool?: (id: string) => void;
  locale?: AgentLocale;
  className?: string;
};

// Inner nodes attach at the sides. The two outer rows use the top/bottom ports.
const positions = [
  {left:6, top:208, port:285, bend:241},
  {left:6, top:310, port:307, bend:241},
  {left:39, top:112, port:264, bend:258},
  {left:39, top:406, port:328, bend:258},
  {left:139, top:4, port:246, bend:0},
  {left:139, top:514, port:346, bend:0},
];

function connector(index:number) {
  return { x:index>=4 ? 288 : 268, y:positions[index].port, d:travel(index,false,true) };
}

// Inbound tool responses pass behind the assistant on the way to a memory.
function travel(index: number, tool: boolean, inbound: boolean) {
  const {left, top, port, bend} = positions[index];
  const x = (value: number) => tool ? 760 - value : value;
  const y = top + 37;
  const r = y < port ? 8 : -8;
  if (index >= 4) {
    const start = index === 4 ? top + 74 : top;
    const turn = start + r * 1.75;
    return inbound
      ? `M${x(left+104)} ${start} V${turn-r} Q${x(left+104)} ${turn} ${x(left+112)} ${turn} H${x(280)} Q${x(288)} ${turn} ${x(288)} ${turn+r} V${port}`
      : `M${x(288)} ${port} V${turn+r} Q${x(288)} ${turn} ${x(280)} ${turn} H${x(left+112)} Q${x(left+104)} ${turn} ${x(left+104)} ${turn-r} V${start}`;
  }
  return inbound
    ? `M${x(left+208)} ${y} H${x(bend-8)} Q${x(bend)} ${y} ${x(bend)} ${y+r} V${port-r} Q${x(bend)} ${port} ${x(bend+8)} ${port} H${x(268)}`
    : `M${x(268)} ${port} H${x(bend+8)} Q${x(bend)} ${port} ${x(bend)} ${port-r} V${y+r} Q${x(bend)} ${y} ${x(bend-8)} ${y} H${x(left+208)}`;
}

function MemoryTrail({ path, target }: { path: string; target?: string }) {
  const layer = useRef<SVGGElement>(null);
  useEffect(() => {
    const group = layer.current;
    if (!group || group.closest("[inert]")) return;
    const paths = [...group.querySelectorAll("path")];
    if (!paths[0]?.getTotalLength || !group.animate) return;
    const length = paths[0].getTotalLength();
    const duration = 380 + length * 1.6;
    const animations = paths.map((line, index) => {
      line.setAttribute("stroke-dasharray", (44 - index * 5.5) + " " + (length + 88));
      return line.animate([{strokeDashoffset:44},{strokeDashoffset:-length}], {
        duration, easing:"cubic-bezier(.45,0,.3,1)"
      });
    });
    const destination = [...group.closest("svg")!.parentElement!.querySelectorAll("[data-memory-glow]")]
      .find(el => el.getAttribute("data-memory-glow") === target);
    if (destination) {
      const delay = duration * .8;
      const easing = "cubic-bezier(.22,1,.36,1)";
      animations.push(destination.animate([{opacity:1,easing},{opacity:1,offset:.3,easing},{opacity:0}],{duration:950,delay}));
      destination.querySelectorAll("span").forEach((light, i) => {
        const end = i ? "translate(-9.45%,-71.85%) scale(1.04,1.8)" : "translate(-11.35%,-81.31%) scale(1.08,2)";
        animations.push(light.animate([{transform:"none"},{transform:end}],{duration:950,delay,easing:"ease-in-out"}));
      });
    }
    return () => animations.forEach(a=>a.cancel());
  }, [path,target]);
  return <g ref={layer} data-memory-trail="" stroke="currentColor" fill="none" strokeLinecap="round">
    {Array.from({length:8},(_,i)=><path key={i} d={path} strokeDasharray="0 9999" strokeDashoffset={44} strokeWidth={i===0?5:2} opacity={i === 0 ? .08 : .2}/>)}
  </g>;
}

// Follow the visual row order in both the radial graph and the narrow grid.
function useNodeNavigation(items: {id:string}[]) {
  const [focused, setFocused] = useState<string>();
  const tabStop = items.find(item=>item.id===focused)?.id ?? items[0]?.id;
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const previous = event.key === "ArrowUp" || event.key === "ArrowLeft";
    if (!previous && !["ArrowDown","ArrowRight","Home","End"].includes(event.key)) return;
    const list = event.currentTarget.closest("ul");
    if (!list) return;
    const nodes = [...list.querySelectorAll<HTMLButtonElement>("li > button")]
      .map(button=>({button, rect:button.parentElement!.getBoundingClientRect()}))
      .sort((a,b)=>a.rect.top-b.rect.top || a.rect.left-b.rect.left)
      .map(item=>item.button);
    const index = nodes.indexOf(event.currentTarget);
    if (index < 0) return;
    event.preventDefault();
    const next = event.key==="Home" ? 0 : event.key==="End" ? nodes.length-1 :
      (index + (previous ? -1 : 1) + nodes.length) % nodes.length;
    nodes[next].focus();
  };
  return (id:string) => ({tabIndex:id===tabStop ? 0 : -1, onFocus:()=>setFocused(id), onKeyDown});
}

export function MemoryGraph({ agent, memories, tools, activeTool, activeMemory, onSelectTool, disabledMemories = [], disabledTools = [], onToggleMemory, onToggleTool, onForget, onFiles, onConnect, locale = "zh", className }: MemoryGraphProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const memoryNav = useNodeNavigation(memories);
  const toolNav = useNodeNavigation(tools);
  const current = tools.find(tool => tool.id === activeTool && !disabledTools.includes(tool.id));
  type Panel = {kind:"memory"|"tool"|"agent"; id?:string};
  const [panel, setPanel] = useState<Panel>();
  const [open, setOpen] = useState(false);
  const inspect = (next: Panel) => { setPanel(next); setOpen(true); };
  const memory = panel?.kind==="memory" ? memories.find(m=>m.id===panel.id) : undefined;
  const tool = panel?.kind==="tool" ? tools.find(item=>item.id===panel.id) : undefined;
  const expanded = panel?.kind==="agent";
  const radial = Math.max(memories.length,tools.length)<=positions.length;
  const recalled = open && memory ? memory.id : activeMemory;
  const learning = !activeTool && memories.some(item=>item.id===activeMemory && !disabledMemories.includes(item.id));
  const status = current ? t("正在使用 ","Using ")+current.name : learning ? t("学习中…","Learning…") : t("空闲","Idle");
  const title = t("助手的记忆与工具", "Memories and tools");
  const graph = useRef<SVGSVGElement>(null);
  const reduced = useReducedMotion();
  const known = useRef<Set<Element> | null>(null);
  useEffect(() => {
    const stage = graph.current?.parentElement;
    if (!stage || reduced || stage.closest("[inert]")) return;
    const nodes = new Set<Element>(stage.querySelectorAll("li[data-link-node]"));
    if (known.current) for (const el of nodes) {
      if (known.current.has(el)) continue;
      const easing = "cubic-bezier(0.32,0.72,0.24,1)";
      el.animate?.([{ transform:"scale(0.96)" }, { transform:"none" }], { duration:420, easing });
      el.animate?.([{ opacity:0 }, { opacity:1 }], { duration:360, easing });
    }
    known.current = nodes;
  }, [memories, tools, reduced]);
  const links = [
    ...memories.map((m,index)=>({index, source:true, id:m.id, enabled:!disabledMemories.includes(m.id), active:recalled===m.id})),
    ...tools.map((item,index)=>({index, source:false, id:item.id, enabled:!disabledTools.includes(item.id), active:current===item})),
  ].filter(item=>item.enabled);
  const focusPaths = links.filter(edge=>edge.active).map(edge=>(edge.source?"m":"t")+edge.id+":"+edge.index).join("|");
  useEffect(()=>{
    const svg = graph.current;
    if (!svg?.animate || reduced || svg.closest("[inert]")) return;
    const effects = [...svg.querySelectorAll("[data-flow]")].map(path =>
      path.animate([{strokeDashoffset:0},{strokeDashoffset: Number(path.getAttribute("data-flow"))}],{duration:700,iterations:Infinity}));
    svg.parentElement?.querySelectorAll("[data-pixel]").forEach((pixel, index) => {
      const easing = "ease-in-out";
      effects.push(pixel.animate([{opacity:1,easing},{opacity:0.2,easing},{opacity:1}],{duration:1200,delay:(Math.floor(index/3)+index%3)*120,fill:"both",iterations:Infinity}));
    });
    const shine = svg.parentElement?.querySelector("[data-memory-shine]");
    if (shine) effects.push(shine.animate([{backgroundPosition:"100% 0"},{backgroundPosition:"0% 0"}], {duration:2000,iterations:Infinity}));
    return ()=>effects.forEach(effect=>effect.cancel());
  },[focusPaths,radial,reduced,learning]);
  const selectedTool = links.find(edge => !edge.source && edge.active);
  const selectedMemory = links.find(edge => edge.source && edge.active);
  const origin = useRef<number | undefined>(undefined);
  const [response, setResponse] = useState<string>();
  const from = selectedTool?.index;
  const to = selectedMemory?.index;
  useEffect(() => {
    const previous = origin.current;
    origin.current = from;
    setResponse(radial && !reduced && from === undefined && previous !== undefined && previous < positions.length && to !== undefined && !open
      ? travel(previous,true,true) + travel(to,false,false).replace(/^M/,"L") : undefined);
  }, [from,to,radial,reduced,open]);
  const edges = links.map(({source,id,active})=>({
    from:source ? "memory-"+id : "agent", to:source ? "agent" : "tool-"+id,
    color: active ? "text-foreground" : "text-fg-grey-500", active:active || undefined,
    revision:active ? id : undefined,
  }));
  const node = "flex w-full flex-col justify-center gap-0.5 rounded-[8px] border bg-background px-2.5 py-1.5 shadow-xs text-left leading-[18px] motion-safe:transition-[background-color,border-color,box-shadow,opacity] motion-safe:duration-[200ms,200ms,200ms,360ms] motion-safe:ease-[ease] hover:border-fg-grey-500 focus-visible:outline-foreground";
  const muted = "block w-full truncate text-xs leading-[18px] text-fg-grey-700";
  const control = "rounded-md border border-fg-grey-200 px-3 py-1.5 text-sm hover:bg-fg-grey-50";
  const toggle = (enabled:boolean, onChange:()=>void, label:string) =>
    <button type="button" role="switch" aria-checked={enabled} onClick={onChange} className="flex w-full items-center justify-between gap-4 border-t border-fg-grey-100 py-3">
      {label}<span aria-hidden="true" className={cn("flex h-5 w-8 rounded-full p-1",enabled ? "justify-end bg-foreground" : "bg-fg-grey-400")}><span className="size-3 rounded-full bg-background"/></span>
    </button>;
  return <section aria-label={title} className={cn("forge-surface-card @container w-full min-w-0 max-w-[760px] text-[13px] text-fg-black", className)}>
    <header className="mb-3 flex flex-wrap items-center gap-2 leading-5">
      <h3 className={cn("mr-auto text-[13px] font-medium", labelTracking(title))}>{title}</h3>
      <span className="flex flex-wrap gap-x-2.5 gap-y-1 text-xs leading-4 text-fg-grey-700">
        <span>{memories.length}{t(" 条记忆"," memories")}</span>
        <span>{tools.length}{t(" 个工具"," tools")}</span>
      </span>
    </header>
    <div className="overflow-x-auto">
      <div className={cn("relative grid gap-3 @max-[760px]:[&>svg]:hidden",radial ? "@[760px]:block @[760px]:h-[592px]" : "@[760px]:grid-cols-[1fr_224px_1fr] @[760px]:items-center @[760px]:gap-8")}>
        {radial && !reduced && (from !== undefined || response) && <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 hidden size-full text-foreground @[760px]:block" viewBox="0 0 760 592">
          <MemoryTrail path={from !== undefined ? travel(from,true,false) : response!} target={from === undefined ? selectedMemory?.id : undefined} />
        </svg>}
        {radial ? <svg ref={graph} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 hidden size-full @[760px]:block" viewBox="0 0 760 592">
          {links.map(({source,id,index,active})=>{
            const point=connector(index);
            return <g key={(source?"m":"t")+id} transform={source ? undefined : "translate(760 0) scale(-1 1)"} className={active?"text-foreground":source && memories[index].outdated?"text-fg-grey-300":"text-fg-grey-500"}>
              <path pathLength={1} ref={path=>{if(path?.getTotalLength) path.setAttribute("pathLength",String(path.getTotalLength()));}} stroke="currentColor" strokeWidth={active?1.8:1.4} strokeDasharray={active?"4 6":undefined} fill="none" d={point.d}
                data-flow={active ? source ? -20 : 20 : undefined} className="motion-safe:transition-[stroke,opacity] motion-safe:duration-[240ms] motion-safe:ease-[ease]"/>
              <circle cx={point.x} cy={point.y} r={3} strokeWidth={1.5} stroke="currentColor" fill="var(--background)"/>
            </g>;
          })}
        </svg> : <AgentLinks horizontal fleet edges={edges}/>}
        <ul aria-label={t("记忆","Memories")} className={cn("grid gap-2 @min-[480px]:grid-cols-2 @[760px]:grid-cols-1",radial && "@[760px]:block")}>
          {memories.map((item,index)=>{
            const disabled=disabledMemories.includes(item.id);
            return <li key={item.id} data-link-node={"memory-"+item.id} className={cn("min-w-0",radial && "@[760px]:absolute @[760px]:w-[27.368421%]")}
              style={radial ? {left:positions[index].left, top:positions[index].top} : undefined}>
              <button type="button" aria-haspopup="dialog" {...memoryNav(item.id)} aria-expanded={open && memory===item} aria-current={!disabled && recalled===item.id || undefined} className={cn(node,"relative h-[74px] overflow-hidden",item.outdated && "opacity-70 hover:opacity-100 focus-visible:opacity-100",!disabled && recalled===item.id?"border-foreground/50 bg-fg-grey-50 ring-2 ring-foreground/10":"border-fg-grey-200")}
                onClick={()=>inspect({kind:"memory",id:item.id})}>
                <span data-memory-glow={item.id} aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0">
                  <span className="absolute inset-x-0 -bottom-1/3 h-2/3 rounded-full bg-foreground/20 blur-md"/>
                  <span className="absolute inset-x-0 -bottom-1/3 h-2/3 rounded-full bg-background/70 blur-md"/>
                </span>
                <strong title={item.fact} className="block w-full truncate font-medium">{item.fact}</strong>
                <span className={muted} title={item.context}>{item.context}</span>
                <span className="flex w-full items-center gap-1.5 text-xs leading-[18px] text-fg-grey-700 [&>svg]:size-4 [&>svg]:shrink-0">{item.icon}<span className={cn("truncate",labelTracking(disabled?t("已停用","Disabled"):item.source))}>{disabled?t("已停用","Disabled"):item.source}</span></span>
              </button>
            </li>;
          })}
        </ul>
        <button type="button" data-link-node="agent" aria-expanded={open && expanded} aria-label={agent+" · "+status+" · "+t("添加文件或工具","Add files or tools")} aria-haspopup="dialog" onClick={()=>inspect({kind:"agent"})}
          className={cn("order-first flex min-h-[100px] w-full flex-col justify-center gap-3 rounded-[8px] border border-fg-grey-200 bg-background px-3.5 py-2 text-left shadow-sm hover:border-fg-grey-500 focus-visible:outline-foreground @[760px]:order-none",
            radial && "@[760px]:absolute @[760px]:z-30 @[760px]:top-[246px] @[760px]:left-[268px] @[760px]:w-56")}>
          <span className="flex w-full items-center gap-[9px]">
            <span aria-hidden="true" className="grid size-[30px] shrink-0 grid-cols-3 place-items-center gap-[1.5px] rounded-lg border border-fg-grey-200 p-[6px] shadow-xs">{Array.from({length:9},(_,i)=><span key={i} data-pixel="" className="size-[4px] rounded-[0.5px] bg-foreground"/>)}</span>
            <span className="min-w-0 space-y-0.5"><strong className={cn("block truncate leading-[18px] font-medium", labelTracking(agent))}>{agent}</strong>
              <span role="status" data-memory-shine={current || learning ? "" : undefined}
                className={cn(muted, (current || learning) && !reduced && "bg-linear-to-r from-fg-grey-700 via-foreground to-fg-grey-700 bg-[length:200%_100%] bg-clip-text text-transparent forced-colors:text-current")}>{status}</span>
            </span>
          </span>
          <span aria-hidden="true" className="flex w-full flex-wrap gap-[5px] pl-px">
            {tools.map(item=><span key={item.id} className={cn("grid size-[22px] place-items-center rounded-md border border-fg-grey-100 motion-safe:transition-[background-color,box-shadow,opacity] motion-safe:duration-[240ms]",item===current?"bg-fg-grey-100 ring-1 ring-fg-grey-300":"text-fg-grey-700 opacity-50")}>{item.icon??item.name[0]}</span>)}
          </span>
        </button>
        <ul aria-label={t("工具","Tools")} className={cn("grid gap-2 @min-[480px]:grid-cols-2 @[760px]:grid-cols-1",radial && "@[760px]:block")}>
          {tools.map((item,index)=>{
            const disabled=disabledTools.includes(item.id);
            const selected=current===item;
            return <li key={item.id} data-link-node={"tool-"+item.id} className={cn("min-w-0",radial && "@[760px]:absolute @[760px]:w-[27.368421%]")}
              style={radial ? {right:positions[index].left,top:positions[index].top} : undefined}>
              <button type="button" className={cn(node,"h-[74px]",selected?"border-foreground/50 bg-fg-grey-50 ring-2 ring-foreground/10":"border-fg-grey-200")} {...toolNav(item.id)} aria-pressed={selected} aria-expanded={open && tool===item} aria-haspopup="dialog"
                onClick={()=>{
                  if (!disabled) onSelectTool?.(item.id);
                  inspect({kind:"tool",id:item.id});
                }}>
                <span className="flex w-full items-center gap-1.5 font-medium [&>svg]:shrink-0">{item.icon}<span className={cn("min-w-0 truncate", labelTracking(item.name))}>{item.name}</span>
                  <span className="ml-auto max-w-1/2 shrink-0 truncate text-[11px] leading-4 font-normal text-fg-grey-700">{disabled?t("已停用","Disabled"):selected?t("使用中","In use"):item.time}</span>
                </span>
                <span title={item.access} className={cn(muted,"text-fg-grey-800")}>{item.access}</span>
                <span title={item.activity} className={muted}>{item.activity}</span>
              </button>
            </li>;
          })}
        </ul>
      </div>
    </div>
    <Modal open={open && (!!memory || !!tool || expanded)} title={memory?.fact ?? tool?.name ?? (expanded ? agent : t("详情","Details"))} locale={locale} onOpenChange={setOpen}>
      <div className="space-y-3 text-sm [overflow-wrap:anywhere]">
        {memory && <>
          <p>{memory.source} · {memory.context}</p>
          {(memory.learned || memory.uses!=null) && <p className="text-fg-grey-700">{memory.learned} {memory.uses!=null && t("使用 "+memory.uses+" 次","Used "+memory.uses+" times")}</p>}
          {onToggleMemory && toggle(!disabledMemories.includes(memory.id),()=>onToggleMemory(memory.id),t("使用这条记忆","Use this memory"))}
          {onForget && <button type="button" className={cn(control,"text-fg-red")} onClick={()=>{setOpen(false);onForget(memory.id);}}>{t("忘记","Forget")}</button>}
        </>}
        {tool && <>
          <p>{tool.access}</p><p>{tool.activity} · {tool.time}</p>
          {tool.calls!=null && <p>{t("已调用 "+tool.calls+" 次",tool.calls+" calls")}</p>}
          {onToggleTool && toggle(!disabledTools.includes(tool.id),()=>onToggleTool(tool.id),t("允许访问","Allow access"))}
        </>}
        {expanded && <>
          <p>{agent} · {status}</p>
          {onFiles && <label className="block cursor-pointer rounded-lg border border-dashed border-fg-grey-400 p-4 focus-within:outline"
            onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();onFiles(Array.from(e.dataTransfer.files));setOpen(false);}}>
            {t("拖入或选择文件","Drop or choose files")}
            <input className="sr-only" type="file" multiple onChange={e=>{onFiles(Array.from(e.target.files??[]));e.target.value="";setOpen(false);}}/>
          </label>}
          {onConnect && <button type="button" className={control} onClick={()=>{onConnect();setOpen(false);}}>{t("连接工具","Connect tool")}</button>}
        </>}
      </div>
    </Modal>
  </section>;
}
