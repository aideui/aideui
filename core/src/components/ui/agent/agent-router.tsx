"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { UserLinear, ChatRoundLinear, LetterLinear, DocumentTextLinear, StarsLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { AnchoredPanel } from "../../../internal/anchored-panel";
import { AgentLinks } from "./agent-links";
import { useReducedMotion } from "../../../internal/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

type RequestCard = { id: string; subject: string; sender: string; body: string; tags?: string[]; channel?: "mail" | "chat" | "ticket"; alerts?: string[] };

export type AgentRouterProps = {
  title: string;
  motion?: "auto" | "none";
  phase?: "queued" | "routing" | "review" | "routed";
  controls?: ReactNode;
  onInspectChange?: (open:boolean) => void;
  count: number;
  request: RequestCard;
  /** Previously classified requests shown in the destination lanes. */
  history?: (RequestCard & { destination: string; confidence: number; reason?: string; processing?: boolean })[];
  onReroute?: (requestId: string, agentId: string) => void;
  /** Explicit manual assignment, independent of model confidence. */
  assignedTo?: string;
  layout?: "lanes" | "columns";
  model: string;
  /** Confidence between 0 and 1. Uncertain or unknown destinations go to review. */
  confidence: number;
  threshold?: number;
  destination?: string;
  agents: { id: string; name: string; model: string; queue: number; activity: string; working?: boolean; score?: number; reason?: string }[];
  locale?: AgentLocale;
  className?: string;
};

function channelIcon(item: RequestCard) {
  const Icon = item.channel === "chat" ? ChatRoundLinear : item.channel === "ticket" ? DocumentTextLinear : LetterLinear;
  return <Icon size={13} className="shrink-0"/>;
}

function startRoute(animation: SVGAnimationElement | null) {
  animation?.beginElement?.();
}

function enterNode(node: HTMLElement | null) {
  if (!node?.animate) return;
  const mail = node.hasAttribute("data-mail");
  const animation = node.animate([
    { opacity:0, transform:mail ? "translateY(-6px) scale(.97)" : "translateY(6px) scale(.98)" },
    { opacity:1, transform:"none" },
  ], { duration:mail ? 420 : 380, easing:"cubic-bezier(.32,.72,.24,1)" });
  return () => animation.cancel();
}

function receiveRoute(node: HTMLSpanElement | null) {
  if (!node?.animate) return;
  const animation = node.animate([
    { opacity:0, transform:"translateY(-85%) scale(1.08,2)" },
    { opacity:1, offset:.3 },
    { opacity:0, transform:"none" },
  ], { duration:950, delay:728, easing:"ease-in-out" });
  return () => animation.cancel();
}

export function AgentRouter({ history = [], motion = "auto", phase = "routed", controls, onInspectChange, onReroute, assignedTo, layout = "lanes", title, count, request, model, confidence, threshold = 0.8, destination, agents, locale = "zh", className }: AgentRouterProps) {
  const fade = useId();
  const reduced = useReducedMotion(motion);
  const enter = reduced ? undefined : enterNode;
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [expanded, expand] = useState<string>();
  const [focused, focus] = useState("request");
  const [detail, inspect] = useState<string>();
  const [menu, toggle] = useState(false);
  const inspecting = !!detail || !!expanded || menu;
  useEffect(() => { onInspectChange?.(inspecting); },[inspecting,onInspectChange]);
  const [offset, place] = useState(0);
  function show(button: HTMLButtonElement,id: string) {
    toggle(false);
    const parent = button.closest("section")!;
    const box = parent.getBoundingClientRect();
    const top = (button.getBoundingClientRect().top-box.top)*(box.height ? parent.clientHeight/box.height : 1);
    place(Math.max(8, Math.min(top+24, parent.clientHeight-210)));
    focus(button.dataset.route!);
    inspect(id);
  }
  const map = useRef<HTMLDivElement>(null);
  const valid = confidence >= 0 && confidence <= 1;
  const chosen = assignedTo ? agents.find(a => a.id === assignedTo) :
    valid && threshold >= 0 && confidence >= threshold ? agents.find(a => a.id === destination) : undefined;
  const human = t("人工复核","Human review");
  const router = t("路由助手","Router");
  const percent = (n: number) => n>=0 && n<=1 ? Math.round(n*100)+"%" : "—";
  const columns = layout==="columns";
  const routing = phase === "routing" && !assignedTo;
  const queued = phase === "queued" && !assignedTo;
  const review = !chosen && !routing && !queued;
  const previous = queued ? history[0] : undefined;
  const score = previous?.confidence ?? confidence;
  const summary = <><span className={labelTracking(t("已路由","Routed"))}>{t("已路由","Routed")}</span> {count}</>;
  const selected = detail===request.id ? request : history.find(r=>r.id===detail);
  const owner = detail===request.id ? chosen : agents.find(a=>a.id===history.find(r=>r.id===detail)?.destination);
  const historyItem = history.find(r=>r.id===detail && r.id!==request.id);
  const lanes = agents.map((a,i) => ({
    ...a, color:["text-fg-violet-500","text-fg-grey-800","text-fg-green-700","text-fg-yellow-700"][i%4],
    last:history.find(r=>r.destination===a.id),
    mail:history.filter(r=>r.destination===a.id && !r.processing && (r.id!==request.id || !!assignedTo)),
  }));
  const waiting = phase === "review" && review;
  const keys = [...(waiting ? [] : ["request"]),"router","review",...lanes.flatMap(a=>["agent-"+a.id,...a.mail.map(r=>"mail-"+r.id)])];
  const stop = keys.includes(focused) ? focused : keys[0];
  function target(id: string) {
    return Array.from(map.current?.querySelectorAll<HTMLButtonElement>("[data-route]") ?? []).find(b=>b.dataset.route===id);
  }
  const close = () => {
    inspect(undefined);
    (target(stop) ?? target(keys[0]))?.focus();
  };
  const nav = (id: string) => ({
    "data-route":id,tabIndex:id===stop ? 0 : -1,
    onFocus:()=>focus(id),
    onKeyDown:(e:React.KeyboardEvent<HTMLButtonElement>)=>{
      const i=keys.indexOf(id);
      const next={ArrowLeft:i-1,ArrowUp:i-1,ArrowRight:i+1,ArrowDown:i+1,Home:0,End:keys.length-1}[e.key];
      if(next===undefined)return;
      e.preventDefault();
      const nextId=keys[Math.max(0,Math.min(keys.length-1,next))];
      const buttons=e.currentTarget.closest("section")?.querySelectorAll<HTMLButtonElement>("[data-route]");
      Array.from(buttons ?? []).find(button=>button.dataset.route===nextId)?.focus();
    },
  });
  const edge = (to:string,active:boolean,horizontal=false) => ({
    from:"router", to, horizontal, active:active || undefined,
    revision:active && !reduced ? (previous ?? request).id : undefined, color:active ? "text-fg-grey-800" : "text-fg-grey-400",
  });
  const card="relative z-[1] min-w-0 rounded-lg bg-background text-left shadow-xs ring-1 ring-inset ring-fg-grey-200 hover:ring-fg-grey-400 focus-visible:outline-2 focus-visible:outline-foreground motion-safe:transition-shadow motion-safe:duration-200";
  // Animate contents only so links always measure the stationary outer button.
  const body="flex h-full min-w-0 flex-col justify-between gap-0.5 px-2.5 py-2 leading-[18px]";
  const glow = (id:string) => !reduced && <span key={id} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
    <span ref={receiveRoute} className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,currentColor,transparent_67%)] text-fg-black/10 opacity-0"/>
  </span>;
  const tag="min-w-0 max-w-full rounded-md bg-fg-black/[0.06] px-1.5 text-xs leading-[18px] font-medium wrap-anywhere text-fg-grey-700";
  function context(name:string,modelName:string,color:string,active:boolean,index:number) {
    const pattern = ["101111101","010111010","111101111","101101101"][index%4];
    const state = active ? index ? t("处理中","Working") : t("路由中","Routing") : t("空闲","Idle");
    return <span className="flex min-w-0 items-start gap-2">
      <span aria-hidden className={cn("mt-[7px] grid size-[22px] shrink-0 grid-cols-3 grid-rows-3 gap-0.5 rounded-md p-1 ring-1 ring-inset ring-fg-grey-200",color)}>
        {Array.from(pattern,(bit,i)=><span key={i} style={{animationDelay:i*100+"ms"}} className={cn("rounded-[1px]",bit==="1" && "bg-current",active && "motion-safe:animate-[forge-pulse-dot_1200ms_ease-in-out_infinite]")}/>)}
      </span>
      <span className="min-w-0 flex-1"><strong title={name} className={cn("block truncate text-[13px] leading-4 font-medium",labelTracking(name))}>{name}</strong>
        <span title={modelName} className="mt-0.5 flex items-center gap-1 text-[11px] leading-[18px] text-fg-grey-700">{modelName.startsWith("Claude") ? <span aria-hidden className="text-fg-yellow-800">✳</span> : <StarsLinear aria-hidden size={10} className="shrink-0"/>}<span className="truncate">{modelName}</span></span>
      </span>
      <span className={cn(tag,"flex h-[18px] shrink-0 items-center gap-1 rounded",labelTracking(state),index>0 && "px-1")} title={state}>
        <span className={cn("size-2.5 rounded-full border border-current",active ? "border-r-transparent motion-safe:animate-[spin_900ms_linear_infinite]" : "border-dashed")}/>
        <span className={index ? "sr-only":undefined}>{state}</span>
      </span>
    </span>;
  }
  const meter=(value:number,color:string,label:string)=><span className="flex items-center gap-2 text-xs leading-[18px] text-fg-grey-700">
    <span className="h-[3px] min-w-0 flex-1 overflow-hidden rounded-full bg-fg-grey-200"><span style={{width:(Number.isFinite(value)? Math.max(0,Math.min(100,value)):0)+"%"}} className={cn("block h-full bg-current motion-safe:transition-[width] motion-safe:duration-700",color)}/></span>{label}
  </span>;
  const flow = !columns && lanes.length===3;
  const destinationIndex = lanes.findIndex(lane=>lane.id === (previous?.destination ?? chosen?.id));
  const highlight = review ? 4 : routing ? 0 : destinationIndex < 0 ? -1 : destinationIndex+1;
  return <section aria-label={title} data-motion={reduced ? "none" : "auto"} className={cn("forge-surface-card @container relative mx-auto w-full min-w-0 max-w-[760px] text-xs text-fg-black",className)}
    onKeyDown={e=>{if(e.key==="Escape"){if(selected)close();else expand(undefined);}}}>
    <header className="mb-4 flex h-5 items-center justify-between gap-2">
      <h3 title={title} className={cn("mr-auto truncate text-[13px] leading-5 font-medium",labelTracking(title))}>{title}</h3>
      {routing && <span>{t("1 条路由中","1 routing")}</span>}
      {review && <span className="text-fg-yellow-700">{t("1 条待复核","1 needs you")}</span>}
      {controls ? <AnchoredPanel label={t("路由控制","Router controls")} open={menu} onOpenChange={toggle} className="flex flex-wrap gap-1 p-1"
        trigger={<button type="button" title={t("路由控制","Router controls")} className="rounded px-1 text-fg-grey-700 hover:bg-fg-black/5">{summary} ⌄</button>}>{controls}</AnchoredPanel>
        : <span className="text-fg-grey-700">{summary}</span>}
    </header>
    <p className="sr-only" aria-live="polite">{request.subject} → {routing ? t("路由中","Routing") : queued ? t("等待分派","Queued") : chosen?.name ?? human}</p>
    <div ref={map} role="group" aria-label={title} data-layout={layout} className={cn("relative grid min-w-0 items-start gap-y-4 pl-5 @min-[704px]:gap-x-5 @min-[704px]:gap-y-10 @min-[704px]:pl-0",
      flow && "@min-[704px]:[&>svg:last-child]:hidden",columns ? "@min-[704px]:grid-cols-[1fr_1fr_1.15fr] @min-[704px]:grid-rows-[1fr_135px_1fr]" : "@min-[704px]:grid-cols-[1fr_224px_1fr]")}>
      <button type="button" {...nav("request")} data-link-node="request" disabled={waiting}
        aria-haspopup={waiting ? undefined : "dialog"} aria-expanded={waiting ? undefined : focused==="request" && detail===request.id}
        aria-label={waiting ? undefined : [request.subject,request.sender,routing ? t("路由中","Routing") : queued ? t("等待分派","Queued") : chosen?.name ?? human,percent(confidence)].join(" · ")}
        onClick={waiting ? undefined : e=>show(e.currentTarget,request.id)} className={cn(card,"h-24 disabled:cursor-default disabled:hover:ring-fg-grey-200",columns ? "@min-[704px]:row-start-2" : "@min-[704px]:col-start-2")}>
        <span className={body} ref={enter} key={waiting ? "waiting" : request.id}>
        {waiting ? <span className="m-auto text-fg-grey-700">{t("等待下一条请求","Waiting for the next request")}</span> : <>
          <span className="flex items-start gap-2"><span className="mt-[7px] grid size-[22px] shrink-0 place-items-center rounded-md ring-1 ring-fg-grey-200">{channelIcon(request)}</span>
            <span className="min-w-0 flex-1"><strong title={request.subject} className="block truncate text-[13px] leading-4 font-medium">{request.subject}</strong>
            <span title={request.sender} className="mt-0.5 block truncate text-xs leading-[18px] text-fg-grey-700">{request.sender}</span></span>
            <span className={cn(tag,"shrink-0 rounded",labelTracking(t("请求","Request")))}>{routing && <span aria-hidden className="mr-1 inline-block size-2.5 rounded-full border border-current border-r-transparent motion-safe:animate-[spin_900ms_linear_infinite]"/>}{routing ? t("路由中","Routing") : assignedTo ? t("已改派","Assigned") : t("新请求","New")}</span>
          </span>
          <span className={cn("truncate text-fg-grey-700",routing && !reduced && "forge-text-shimmer [animation-duration:2s]!")} title={request.body}>{request.body}</span>
          <span className="truncate text-fg-grey-700">{routing ? t("正在匹配助手…","Matching an agent…") : queued ? t("等待分派","In the queue") : "→ "+(chosen?.name ?? human)}</span>
        </>}
        </span>
      </button>
      <button type="button" {...nav("router")} data-link-node="router" aria-haspopup="dialog" aria-expanded={focused==="router" && detail===(previous ?? request).id}
        onClick={e=>show(e.currentTarget,(previous ?? request).id)} className={cn(card,"h-[115px]",columns ? "@min-[704px]:row-start-2" : "@min-[704px]:col-start-2")}>
        {routing && glow(request.id)}
        <span className={body} ref={enter}>
        {context(router,model,"text-fg-black",routing,0)}
        <span className={cn("truncate",routing && !reduced && "forge-text-shimmer [animation-duration:2s]!")}>{assignedTo ? t("已人工改派","Manually routed") : routing ? t("正在读取","Reading ")+request.subject : queued || phase === "review" ? t("等待新请求","Waiting for requests") : chosen ? t("已识别请求","Classified") : t("需要人工判断","Needs review")}</span>
        {meter(score*100,"text-fg-black",t("置信度 ","Confidence ")+percent(score))}
        <span className="truncate text-fg-grey-700">↳ {(previous ?? request).subject}</span>
        </span>
      </button>
      <button type="button" {...nav("review")} data-link-node="review" aria-haspopup="dialog" aria-expanded={focused==="review" && detail===request.id} onClick={e=>show(e.currentTarget,request.id)}
        className={cn("relative z-[1] flex h-5 items-center gap-1 justify-self-start rounded-md bg-fg-grey-100 px-2 text-xs font-medium motion-safe:transition-colors motion-safe:duration-300",labelTracking(human),review && "bg-fg-yellow-50 text-fg-yellow-700",columns ? "@min-[704px]:col-start-2 @min-[704px]:row-start-3 @min-[704px]:justify-self-center" : "@min-[704px]:ml-6 @min-[704px]:self-center")}>
        <UserLinear size={12}/>{human}{review && " 1"}
      </button>
      <div className={cn("grid min-w-0 gap-3",columns ? "@min-[704px]:col-start-3 @min-[704px]:row-span-3 @min-[704px]:row-start-1" : "@min-[704px]:col-span-3 @min-[704px]:grid-flow-col @min-[704px]:auto-cols-fr")}>
        {lanes.map((a,i)=><div key={a.id} className={cn("min-w-0 space-y-2.5 motion-safe:transition-opacity",expanded && expanded!==a.id && "opacity-40")}>
          <button type="button" {...nav("agent-"+a.id)} data-link-node={"agent-"+a.id} aria-expanded={expanded===a.id}
            onClick={()=>expand(expanded===a.id ? undefined : a.id)}
            className={cn(card,"h-[115px] w-full",!queued && !routing && chosen?.id===a.id && "ring-fg-grey-500",expanded===a.id && "ring-foreground")}>
            {!review && highlight===i+1 && glow((previous ?? request).id)}
            <span className={body} ref={enter}>
            {context(a.name,a.model,a.color,a.working ?? !!a.queue,i+1)}
            <span className="truncate" title={a.activity}>{a.activity}</span>
            {meter(a.queue*10,a.color,t("排队 ","Queued ")+a.queue)}
            <span className="truncate text-xs text-fg-grey-700">↳ {a.last?.subject ?? t("暂无记录","Nothing yet")}</span>
            </span>
          </button>
          {expanded===a.id && <p className="rounded-lg bg-fg-grey-50 p-2 leading-[18px] wrap-anywhere">{t("匹配度","Match")} {a.score==null ? "—" : percent(a.score)} · {a.reason ?? a.activity}</p>}
          <div className={cn("rounded-[14px] bg-fg-black/[0.035] p-1 [[data-theme=dark]_&]:bg-black/20",!columns && "@min-[704px]:h-[204px]", !columns && a.mail.length<3 && "@min-[704px]:[mask-image:linear-gradient(black_86%,transparent)]")}>
            <h4 className="flex h-7 items-center justify-between pr-[5px] pl-2 text-fg-grey-700"><span className={labelTracking(t("任务队列","Task queue"))}>{t("任务队列","Task queue")}</span><span className={cn(tag,"text-[11px] tabular-nums")}>{a.mail.length}</span></h4>
            <ul aria-label={a.name + t("的任务队列"," task queue")} className="max-h-[168px] space-y-1 overflow-y-auto overscroll-contain">
              {!a.mail.length && <li className="py-5 text-center text-fg-grey-600">{t("暂无任务","No tasks yet")}</li>}
              {a.mail.map(item=><li key={item.id}>
                <button type="button" {...nav("mail-"+item.id)} aria-haspopup="dialog" aria-expanded={focused==="mail-"+item.id && detail===item.id} onClick={e=>show(e.currentTarget,item.id)}
                  data-mail ref={enter} className="flex min-h-[74px] w-full flex-col gap-[3px] rounded-[10px] bg-background px-2.5 py-[7px] text-left leading-[18px] shadow-xs ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-grey-50 focus-visible:outline-2 focus-visible:-outline-offset-2 motion-safe:transition-shadow motion-safe:duration-200">
                  <strong title={item.subject} className="w-full truncate font-medium">{item.subject}</strong>
                  <span className="flex w-full items-center gap-[5px] text-xs tabular-nums text-fg-grey-700">{channelIcon(item)}<span className="min-w-0 flex-1 truncate">{item.sender}</span>{percent(item.confidence)}</span>
                  <span className="flex w-full flex-wrap gap-1">{item.tags?.map(label=><span key={label} className={cn(tag,labelTracking(label),item.alerts?.includes(label) && "bg-fg-red/10 text-fg-red")}>{label}</span>)}</span>
                </button>
              </li>)}
            </ul>
          </div>
        </div>)}
      </div>
      {flow && <svg aria-hidden viewBox="0 0 760 620" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 hidden h-[620px] w-full overflow-visible @min-[704px]:block">
        <defs><linearGradient id={fade} gradientUnits="userSpaceOnUse" x1="492" x2="760" y1="0" y2="0" className={review ? "text-fg-grey-700" : "text-fg-grey-400"}>
          <stop offset=".25" stopColor="currentColor"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/>
        </linearGradient></defs>
        {["M380 95V136","M380 251V263Q380 271 372 271H130.5Q122.5 271 122.5 279V291","M380 251V291","M380 251V263Q380 271 388 271H629.5Q637.5 271 637.5 279V291","M492 194H760"].map((d,i) =>
          <g key={d} stroke="currentColor" strokeWidth="1.4" fill="none" className={highlight===i ? "text-fg-grey-700" : "text-fg-grey-400"}>
            <path d={d} stroke={i===4 ? "url(#"+fade+")" : undefined} pathLength={1} strokeDasharray="1" className="motion-safe:animate-[forge-evidence-line_520ms_ease-out_both]"/>
            {!reduced && highlight===i && <path key={(previous ?? request).id} d={d} pathLength="1" strokeDasharray=".16 1" strokeDashoffset=".16" strokeWidth="2.5" className="motion-reduce:hidden">
              <animate attributeName="stroke-dashoffset" from=".16" to="-1" dur=".728s" begin="indefinite" ref={startRoute}/>
            </path>}
          </g>)}
        {[[380,95],[380,251],[492,194]].map(([x,y])=><circle key={y} cx={x} cy={y} r="3" fill="var(--background)" stroke="currentColor" className="text-fg-grey-500"/>)}
      </svg>}
      <AgentLinks tree durationMs={728} edges={[{from:"request",to:"router",horizontal:columns,color:"text-fg-grey-800",revision:routing && !reduced ? request.id : undefined},edge("review",review,!columns),...agents.map((a,i)=>edge("agent-"+a.id,!review && i+1===highlight,columns))]}/>
    </div>
    {selected && <aside key={selected.id} role="dialog" aria-label={selected.subject} style={{top:offset}} onBlur={e=>{if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) inspect(undefined);}} className="absolute inset-x-2 z-10 mx-auto max-h-[min(50vh,280px)] max-w-sm space-y-2 overflow-y-auto rounded-xl bg-background p-3 text-[13px] leading-5 shadow-lg ring-1 ring-fg-grey-200 wrap-anywhere">
      <button type="button" autoFocus className="float-end size-6" aria-label={t("关闭","Close")} onClick={close}>×</button>
      <strong>{selected.subject} · {selected.sender}</strong><p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{selected.body}</p>
      <p>{owner?.name ?? human} · {percent(historyItem?.confidence ?? confidence)}</p>
      <p>{historyItem?.reason ?? (historyItem ? undefined : agents.find(a=>a.id===destination)?.reason)}</p>
      {onReroute && <div className="flex flex-wrap gap-2">{agents.map(a=><button key={a.id} type="button" aria-pressed={owner===a}
        className={cn("rounded-md bg-fg-grey-100 px-2 py-1 aria-pressed:bg-foreground aria-pressed:text-background",labelTracking(a.name))}
        onClick={()=>{onReroute(selected.id,a.id);inspect(undefined);target("agent-"+a.id)?.focus();}}>{a.name}</button>)}</div>}
    </aside>}
  </section>;
}
