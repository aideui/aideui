"use client";

import { useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { CodeLinear, StarsLinear, PauseLinear, PlayBoldDuotone, RefreshLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { motion as animated } from "motion/react";


export type AgentQueueJob = {
  id: string;
  title: string;
  status: "waiting" | "running" | "done" | "failed";
  high?: boolean;
  kind?: "tool" | "model";
  worker?: number;
  progress?: number;
  detail?: string;
  seconds?: number;
  waited?: number;
  attempt?: number;
  maxAttempts?: number;
  source?: string;
  icon?: ReactNode;
};
export type AgentQueueProps = {
  title: ReactNode;
  jobs: AgentQueueJob[];
  workers: number;
  workerNames?: string[];
  workerIcons?: ReactNode[];
  limitedFor?: number;
  limitedHistory?: boolean[];
  maxWorkers?: number;
  paused: boolean;
  onReplay?: () => void;
  onCancel?: (id:string) => void;
  onMoveToFront?: (id:string) => void;
  onPausedChange: (paused: boolean) => void;
  onWorkersChange: (workers: number) => void;
  depth: number[];
  throughput: number;
  waitP95: number;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

function watchVisibility(notify: () => void) {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
}

export function AgentQueue({ title, workerNames, workerIcons, limitedFor = 0, limitedHistory = [], jobs, workers, maxWorkers = 6, paused, onReplay, onCancel, onMoveToFront, onPausedChange, onWorkersChange,
  depth, throughput, waitP95, locale = "zh", motion, className }: AgentQueueProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  // A background tab can receive new jobs while animation frames are suspended.
  const visible = useSyncExternalStore(watchVisibility, () => document.visibilityState === "visible", () => false);
  const reduced = useReducedMotion(motion) || !visible;
  const [sample, inspect] = useState<number>();
  const [anchor,setAnchor] = useState({x:50,y:50});
  const card = useRef<HTMLElement>(null);
  const [pin, setPin] = useState<string>();
  const selected = jobs.find(j => j.id === pin);
  const waiting = jobs.filter(j => j.status === "waiting").sort((a, b) => Number(!!b.high) - Number(!!a.high));
  const running = jobs.filter(j => j.status === "running");
  const labels = { waiting: text("排队", "Waiting"), running: text("执行中", "Running"), done: text("完成", "Done"), failed: text("失败", "Failed") };
  // A retiring worker keeps its job until it finishes. Unnumbered jobs take vacant slots.
  const bySlot = new Map<number,AgentQueueJob>();
  for (const job of running) {
    if (job.worker && Number.isInteger(job.worker) && job.worker > 0 && !bySlot.has(job.worker)) bySlot.set(job.worker,job);
  }
  let vacant = 1;
  const placed = new Set(bySlot.values());
  for (const job of running) {
    if (placed.has(job)) continue;
    while (bySlot.has(vacant)) vacant++;
    bySlot.set(vacant,job);
  }
  const slots = Math.max(workers,...bySlot.keys());
  const [focus, setFocus] = useState<string>();
  const flow = useRef<HTMLDivElement>(null);
  const origin = useRef<HTMLButtonElement>(null);
  const live = [...[...bySlot].sort(([a],[b]) => a-b).map(([,job])=>job), ...waiting];
  const stop = live.find(j => j.id === focus) ?? live[0];
  const close = () => {
    setPin(undefined);
    (origin.current?.isConnected ? origin.current : flow.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]'))?.focus();
  };
  const gradient = useId();
  const peak = Math.max(0,...depth);
  const scale = Math.max(4,Math.ceil(peak * 1.1 / 4) * 4);
  const episodes = limitedHistory.filter((active,i) => active && !limitedHistory[i-1]).length;
  const x = (index: number) => depth.length < 2 ? 100 : index * 100/(depth.length-1);
  const y = (v: number) => 100 - 100 * v/scale;
  // Zero tangents at turning points keep the curve inside the measured range.
  const slope = (index:number) => {
    const left = depth[index]-depth[index-1], right = depth[index+1]-depth[index];
    if (!index) return right;
    if (index === depth.length-1) return left;
    return left*right > 0 ? (2*left*right)/(left+right) : 0;
  };
  const path = depth.map((v,i) => {
    if (!i) return "M"+x(i)+" "+y(v);
    const third = (x(i)-x(i-1))/3;
    return `C${x(i-1)+third} ${y(depth[i-1]+slope(i-1)/3)} ${x(i)-third} ${y(v-slope(i)/3)} ${x(i)} ${y(v)}`;
  }).join(" ");
  const average = (depth.reduce((a,b) => a+b,0)/Math.max(1,depth.length)).toFixed(1);
  const metrics = [
    [labels.waiting, waiting.length, ""], [labels.running, running.length, "/"+workers],
    [text("吞吐量", "Throughput"), throughput, text("/分", "/min")], [text("等待 P95", "Wait P95"), waitP95, "s"],
  ];
  const status = onReplay ? text("已结束","Finished") : paused ? text("已暂停","Paused") : limitedFor > 0 ? text("限流","Limited")+" "+limitedFor+"s" : text("实时","Live");
  const caption = (label: unknown) => cn("font-medium leading-4 text-fg-grey-700",
    locale === "en" ? "text-[10px] uppercase tracking-[0.05em]" : "text-xs",labelTracking(label));
  const action = onReplay ? text("重播","Replay") : paused ? text("恢复","Resume") : text("暂停","Pause");
  const queueLabel = text("等待队列","Queue");
  const workerLabel = text("工作位","Workers");
  const done = jobs.filter(j => j.status === "done").length;
  const failed = jobs.filter(j => j.status === "failed").length;
  const depthTitle = text("队列深度","Queue depth");
  const height = Math.max(178,slots*46-6);
  const queueHeight = Math.max(28,waiting.length*32-4);
  const at = sample === undefined || !depth.length ? undefined : Math.min(sample,depth.length-1);
  return <section ref={card} data-motion={reduced ? "none" : "auto"} data-state={onReplay ? "finished" : paused ? "paused" : limitedFor ? "limited" : "live"} className={cn("@container relative mx-auto w-full max-w-[756px] rounded-xl bg-background text-[13px] leading-5 text-fg-black tabular-nums ring-1 ring-fg-grey-200",className)}
    onKeyDown={e => { if (pin && e.key === "Escape") { e.stopPropagation(); close(); } }}>
    <header className="flex flex-wrap items-center gap-2 border-b border-fg-grey-200 p-3 pl-4">
      <svg aria-hidden width="16" height="16" stroke="currentColor"><path d="M2 4h12M2 7h12M2 10h12v3H2z" fill="none"/></svg>
      <h3 className={cn("font-medium",labelTracking(text("队列","Queue")))}>{text("队列","Queue")}</h3><span className="truncate text-fg-grey-600">{title}</span>
      <span role="status" className={cn("flex items-center gap-1.5 rounded-[5px] px-[7px] text-xs font-medium leading-5",labelTracking(status),limitedFor && !paused ? "bg-fg-yellow-500/10 text-fg-yellow-700" : "bg-fg-black/[0.06] text-fg-black")}>
        <span aria-hidden className={cn("size-1.5 rounded-full bg-current",!reduced && !paused && !onReplay && "motion-safe:animate-[forge-pulse-dot_1400ms_ease-in-out_infinite]")}/>{status}</span>
      <div className="ml-auto flex items-center gap-2 @max-[440px]:w-full">
        <button type="button" aria-pressed={onReplay ? undefined : paused} className={cn("flex h-7 items-center gap-1.5 rounded-md pr-2.5 pl-1.5 font-medium ring-1 ring-fg-grey-200 hover:bg-fg-grey-100",labelTracking(action),!reduced && "transition-colors duration-[140ms]")} onClick={() => {
          if (onReplay) { setPin(undefined); onReplay(); } else onPausedChange(!paused);
        }}><span aria-hidden>{onReplay ? <RefreshLinear size={14}/> : paused ? <PlayBoldDuotone size={14}/> : <PauseLinear size={14}/>}</span>{action}</button>
        <div className="flex h-7 items-center rounded-md px-1.5 ring-1 ring-fg-grey-200">
          <button type="button" aria-label={text("减少工作位","Remove worker")} disabled={workers <= 1} className={cn("size-6 rounded text-fg-grey-700 hover:text-fg-black disabled:opacity-40",!reduced && "transition-colors duration-[140ms]")} onClick={() => onWorkersChange(workers - 1)}>−</button>
          <span className="w-[18px] text-center font-medium">{workers}</span>
          <button type="button" aria-label={text("增加工作位","Add worker")} disabled={workers >= maxWorkers} className={cn("size-6 rounded text-fg-grey-700 hover:text-fg-black disabled:opacity-40",!reduced && "transition-colors duration-[140ms]")} onClick={() => onWorkersChange(workers + 1)}>+</button>
        </div>
      </div>
    </header>
    <dl className="grid grid-cols-2 gap-y-2 border-b border-fg-grey-200 py-3 @min-[600px]:grid-cols-4">
      {metrics.map(([key,value,unit],i) => <div key={key} className={cn("flex h-[43px] flex-col justify-between px-4 first:pl-[22px]",i % 2 ? "border-l border-fg-grey-200" : i > 0 && "pl-[22px] @min-[600px]:border-l @min-[600px]:border-fg-grey-200 @min-[600px]:pl-4")}>
        <dt className={caption(key)}>{key}</dt><dd className="text-[15px] font-medium leading-6">{value}<span className={i === 3 ? undefined : "text-[13px] text-fg-grey-600"}>{unit}</span></dd>
      </div>)}
    </dl>
    <div ref={flow} className="relative mx-4 grid grid-cols-1 gap-x-6 gap-y-4 pt-[13px] pb-[18px] @min-[600px]:grid-cols-[27.2%_minmax(0,1fr)_92px]">
      <div className="min-w-0">
        <h4 className={cn(caption(queueLabel),"mb-2.5 flex items-center gap-1.5")}>{queueLabel}<b className="text-xs font-medium text-fg-black">{waiting.length}</b></h4>
        <div className="overflow-y-auto overscroll-contain" style={{maxHeight:height}}>
        <div style={{height:queueHeight}} className="relative">
          {!waiting.length && <div className="rounded-md border border-dashed border-fg-grey-200 text-center text-xs leading-7 text-fg-grey-600">{text("暂无排队","Empty")}</div>}
          {waiting.map((job,i) => renderJob(job,i))}
        </div></div>
      </div>
      <div className="min-w-0">
        <h4 className={cn(caption(workerLabel),"mb-2.5 flex items-center gap-1.5")}>{workerLabel}<b className="text-xs font-medium text-fg-black">{running.length}/{workers}</b></h4>
        <div style={{minHeight:height}} className="space-y-1.5">
          {Array.from({length:slots},(_,i) => {
            const name = workerNames?.[i] ?? "#"+(i+1);
            const job = bySlot.get(i+1);
            return <animated.div key={i} initial={reduced ? false : {opacity:0,x:-8}} animate={{opacity:1,x:0}} transition={{duration:reduced ? 0 : .42}} className="flex h-10 items-center gap-2 rounded-lg bg-fg-black/[0.035] px-2 ring-1 ring-inset ring-fg-grey-200">
              <span title={name} className="flex w-6 shrink-0 items-center gap-2 @min-[600px]:w-[38%] @min-[750px]:w-[139px]">
                <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-[5px] bg-background text-fg-grey-800 shadow-xs">{workerIcons?.[i] ?? <StarsLinear size={14}/>}</span>
                <span className="sr-only @min-[600px]:not-sr-only @min-[600px]:truncate @min-[600px]:font-medium @min-[600px]:leading-4">{name}</span>
              </span>
              <div className="relative h-7 min-w-0 flex-1 rounded-md bg-background">
                {job ? renderJob(job,i) : <span className="block truncate px-2 text-xs leading-7 text-fg-grey-700">{paused ? text("已暂停","Paused") : text("空闲","Idle")}</span>}
              </div>
            </animated.div>;
          })}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 @min-[600px]:mt-[26px] @min-[600px]:grid-cols-1" aria-live="polite">
        {(["done","failed"] as const).map((key,i) => <div key={key} className="relative flex flex-col justify-between gap-3 rounded-lg bg-fg-black/[0.035] p-3 ring-1 ring-inset ring-fg-grey-200">
          {!reduced && jobs.filter(j => j.status === key).slice(-slots).map(j =>
            <animated.span key={j.id} aria-hidden layoutId={gradient+j.id} initial={false} animate={{opacity:0}}
              transition={{duration:.56}} className={cn("pointer-events-none absolute inset-1 rounded-lg",i ? "bg-fg-red-100" : "bg-fg-green-100")} />)}
          <span className={cn(caption(labels[key]),"flex items-center gap-2")}><i aria-hidden className={cn("relative grid size-5 place-items-center rounded-[5px] not-italic",i ? "bg-fg-red-50 text-fg-red" : "bg-fg-green-50 text-fg-green-700")}>{i ? "×" : "✓"}
            {!reduced && <animated.span key={i ? failed : done} initial={{opacity:.45,scale:1}} animate={{opacity:0,scale:1.45}}
              transition={{duration:.7,ease:"easeOut"}} className="absolute inset-0 rounded-[5px] bg-current" />}
          </i>{labels[key]}</span>
          <span className={cn("text-xl font-medium tracking-[-0.01em]",i > 0 && "text-fg-red")}>{i ? failed : done}</span>
        </div>)}
      </div>
    </div>
    {selected && <aside key={selected.id} role="dialog" aria-label={selected.title}
      style={{left:`clamp(8px, calc(${anchor.x}% - 140px), 100% - 288px)`,top:`min(calc(${anchor.y}% + 8px), 100% - 232px)`}}
      className="absolute z-20 w-[280px] max-w-[calc(100%-16px)] space-y-2.5 rounded-xl bg-background p-3 text-xs leading-[18px] shadow-lg ring-1 ring-fg-grey-200 wrap-anywhere">
      <div className="flex items-center gap-2">
        {selected.icon ?? (selected.kind === "model" ? <StarsLinear size={16}/> : <CodeLinear size={16}/>)}
        <div className="min-w-0 flex-1">
          <strong className="mb-0.5 block text-[13px] font-medium leading-5">{selected.title}<span className="sr-only"> · {labels[selected.status]}</span></strong>
          <span className="text-fg-grey-700">{[selected.kind === "model" ? text("模型调用","Model call") : text("工具调用","Tool call"),selected.source].filter(Boolean).join(" · ")}</span>
        </div>
        <span className={cn("shrink-0 rounded bg-fg-black/5 px-1.5",selected.status==="failed" && "text-fg-red")}>{labels[selected.status]}</span>
        <button autoFocus type="button" className="size-6 rounded hover:bg-fg-grey-100" aria-label={text("关闭","Close")} onClick={close}>×</button>
      </div>
      {selected.detail && <p className="text-fg-grey-700">{selected.detail}</p>}
      <dl className="grid grid-cols-2 gap-2 rounded-lg bg-fg-black/[0.035] p-2.5 [&_dt]:mb-0.5 [&_dt]:text-fg-grey-700">
        <div><dt>{text("已等待","Waited")}</dt><dd>{selected.waited ?? (selected.status === "waiting" ? selected.seconds : 0)}s</dd></div>
        {selected.status === "waiting" ? <div><dt>{text("排队位置","Position")}</dt><dd>{waiting.indexOf(selected)+1}/{waiting.length}</dd></div>
          : <div><dt>{text("执行耗时","Running")}</dt><dd>{selected.seconds ?? 0}s</dd></div>}
        {selected.worker && <div><dt>{text("工作位","Worker")}</dt><dd>{workerNames?.[selected.worker-1] ?? "#"+selected.worker}</dd></div>}
        <div><dt>{text("优先级","Priority")}</dt><dd>{selected.high ? text("高","High") : text("普通","Normal")}</dd></div>
        {selected.attempt && <div><dt>{text("尝试次数","Attempt")}</dt><dd>{selected.attempt}{selected.maxAttempts ? "/"+selected.maxAttempts : ""}</dd></div>}
      </dl>
      {(selected.status === "waiting" || selected.status === "running") && <div className="flex items-center gap-2">
        {onCancel && <button type="button" className="rounded-md border border-fg-grey-200 px-2.5 py-1.5 text-fg-red" onClick={() => {
          close();
          onCancel(selected.id);
          requestAnimationFrame(() => (flow.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]') ?? card.current?.querySelector<HTMLButtonElement>("header button"))?.focus());
        }}>{text("取消任务","Cancel")}</button>}
        {onMoveToFront && selected.status === "waiting" && <button type="button" disabled={waiting[0] === selected}
          className="order-first rounded-md bg-foreground px-2.5 py-1.5 text-background disabled:opacity-50"
          onClick={() => { onMoveToFront(selected.id); close(); }}>
          {text("移到队首","Move to front")}
        </button>}
      </div>}
    </aside>}
    <figure className="border-t border-fg-grey-200 px-4 pt-[11px] pb-3">
      <figcaption className={caption(depthTitle)}>{depthTitle}</figcaption>
      <span id={gradient+"-summary"} className="sr-only">{depthTitle+" · "+labels.waiting+" "+waiting.length+text(" · 峰值 "," · Peak ")+peak+text(" · 平均 "," · Mean ")+average+text(" · 限流 "," · Limited ")+episodes+text(" 次"," times")+" · "+labels.failed+" "+failed}</span>
      <div className="relative mt-2.5 ml-[26px] h-28 touch-pan-y text-fg-violet-400" role="slider"
        aria-label={depthTitle} tabIndex={depth.length ? 0 : -1} aria-valuemin={0} aria-valuemax={Math.max(0,depth.length-1)}
        aria-valuenow={at ?? Math.max(0,depth.length-1)} aria-valuetext={String(depth[at ?? depth.length-1] ?? 0)}
        onPointerMove={event => {
          const box = event.currentTarget.getBoundingClientRect();
          if (box.width && depth.length) inspect(Math.round(Math.max(0,Math.min(1,(event.clientX-box.left)/box.width))*(depth.length-1)));
        }} onPointerLeave={() => inspect(undefined)} onBlur={() => inspect(undefined)}
        onKeyDown={event => {
          const last = depth.length-1;
          if (last < 0) return;
          if (event.key === "Escape") { inspect(undefined); return; }
          const next = {Home:0,End:last,ArrowLeft:(at ?? last)-1,ArrowRight:(at ?? last)+1};
          if (Object.hasOwn(next,event.key)) { event.preventDefault(); inspect(Math.min(last,Math.max(0,next[event.key as keyof typeof next]))); }
        }}
        aria-describedby={gradient+"-summary"}>
        {[0,scale/2,scale].map(v => <div key={v} className={cn("absolute w-full border-t border-fg-grey-200", v===scale/2 && "border-dashed")} style={{top:y(v)+"%"}}>
          <span className="absolute right-full mr-2 -translate-y-1/2 text-xs text-fg-grey-600">{v}</span></div>)}
        <svg aria-hidden className="absolute size-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs><linearGradient id={gradient} x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".06"/><stop offset="1" stopColor="currentColor" stopOpacity=".2"/></linearGradient></defs>
          {limitedHistory.map((v,i) => v && i < depth.length-1 && <rect key={i} x={x(i)} width={100/Math.max(1,depth.length-1)} height="100" className="fill-fg-yellow-500/10"/>)}
          {path && <><path d={path+" L100 100 H0 Z"} fill={`url(#${gradient})`}/><path d={path} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" /></>}
        </svg>
        {at !== undefined && <div className="pointer-events-none absolute inset-y-0 z-10 border-l border-fg-grey-500" style={{left:x(at)+"%"}}>
          <span className={cn("absolute -top-2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs text-background",x(at)>50 ? "right-1" : "left-1")}>
            {depth.length-1-at}{text(" 秒前","s ago")} · {depth[at]} {labels.waiting}{limitedHistory[at] && text(" · 限流"," · Limited")}
          </span>
        </div>}
        {!!depth.length && <span className="absolute right-0 size-1.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-current" style={{top:y(depth[depth.length-1])+"%"}}>
          {!reduced && !paused && !onReplay && <animated.span initial={{opacity:.5,scale:1}} animate={{opacity:0,scale:2.8}}
            transition={{duration:1.6,ease:"easeOut",repeat:Infinity}} className="absolute inset-0 rounded-full bg-current"/>}
        </span>}
      </div>
      <div className="mt-1.5 ml-[26px] flex justify-between text-xs text-fg-grey-600"><span>{Math.max(0,depth.length-1)}{text(" 秒前","s ago")}</span>{text("现在","Now")}</div>
    </figure>
  </section>;

  function renderJob(job: AgentQueueJob,index: number) {
    const busy = job.status === "running";
    const model = job.kind === "model";
    const step = live.indexOf(job);
    return <animated.button key={job.id} type="button" layoutId={reduced ? undefined : gradient+job.id}
      initial={reduced ? false : {opacity:0,scale:.6,y:job.high && !busy ? (waiting.length-index-1)*32 : -10}}
      animate={{opacity:1,scale:1,y:0}} transition={{duration:reduced ? 0 : .52,layout:{duration:.56},ease:[.32,.72,.24,1]}}
      tabIndex={job === stop ? 0 : -1} onFocus={() => setFocus(job.id)} aria-pressed={pin === job.id} aria-haspopup="dialog"
      aria-label={job.title+" · "+labels[job.status]} title={job.title}
      aria-description={[job.kind === "model" ? text("模型调用","Model call") : text("工具调用","Tool call"),job.high && text("优先","Urgent"),busy ? Math.round(job.progress ?? 0)+"%" : (index+1)+"/"+waiting.length,job.seconds !== undefined && job.seconds+"s"].filter(Boolean).join(" · ")}
      style={{top:busy ? 0 : index*32, ...(reduced && { opacity: 1, transform: "none" })}}
      onKeyDown={event => {
        const keys: Record<string,number> = { ArrowUp:step-1, ArrowLeft:step-1, ArrowDown:step+1, ArrowRight:step+1, Home:0, End:live.length-1 };
        const next = live[keys[event.key]];
        if (!next) return;
        event.preventDefault();
        flow.current?.querySelectorAll<HTMLButtonElement>("button[aria-pressed]").forEach(el => { if (el.dataset.job === next.id) el.focus(); });
      }}
      data-job={job.id} onClick={e => {
        origin.current = e.currentTarget;
        const bounds = card.current?.getBoundingClientRect();
        const button = e.currentTarget.getBoundingClientRect();
        if (bounds?.width && bounds.height) setAnchor({x:(button.left+button.width/2-bounds.left)/bounds.width*100,y:(button.bottom-bounds.top)/bounds.height*100});
        setPin(pin === job.id ? undefined : job.id);
      }}
      className="absolute left-0 flex h-7 w-full items-center gap-1.5 overflow-hidden rounded-md bg-background pr-2 pl-1.5 text-xs shadow-xs ring-1 ring-inset ring-fg-grey-200 aria-pressed:ring-fg-black focus-visible:outline-2 focus-visible:-outline-offset-2">
      {busy && <animated.span aria-hidden initial={reduced ? false : {scaleX:0}} animate={{scaleX:1}}
        transition={{duration:reduced ? 0 : .56,ease:[.32,.72,.24,1]}}
        className={cn("absolute inset-y-0 left-0 origin-left rounded-md bg-linear-to-r",
          limitedFor ? "from-fg-yellow-500/5 to-fg-yellow-500/30" : model ? "from-fg-violet-400/5 to-fg-violet-400/35" : "from-fg-cyan-500/5 to-fg-cyan-500/40",
          !reduced && "transition-[width] duration-[260ms] ease-linear")}
        style={{width:Math.min(100,Math.max(0,job.progress ?? 0))+"%"}} />}
      <span aria-hidden className={cn("relative grid size-[18px] shrink-0 place-items-center rounded",
        model ? "bg-fg-violet-400/10 text-fg-violet-700" : "bg-background")}>
        {job.icon ?? (model ? <StarsLinear size={13}/> : <CodeLinear size={13}/>)}
      </span>
      <span className="relative truncate">{job.title}</span>
      {job.high && <strong aria-hidden className="relative grid size-4 shrink-0 place-items-center rounded bg-fg-yellow-500/15 text-fg-yellow-700">↑</strong>}
      {job.seconds !== undefined && <span className={cn("relative ml-auto shrink-0",!busy ? "text-fg-grey-600" :
        limitedFor ? "text-fg-yellow-700" : model ? "text-fg-violet-700" : "text-fg-cyan-800")}>{job.seconds}s</span>}
    </animated.button>;
  }
}
