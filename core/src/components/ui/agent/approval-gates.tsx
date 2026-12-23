"use client";

import { AnimatePresence, motion as animated, useIsPresent } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AltArrowDownLinear, AltArrowLeftLinear, AltArrowRightLinear, CheckCircleLinear, CloseCircleLinear, FolderOpenLinear, LockKeyholeLinear, PenLinear } from "../../../icons";
import { AgentMark } from "./agent-mark";
import { cn } from "../../../lib/utils";
import type { ApprovalField, ApprovalRisk } from "./approval";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type GateRequest = {
  /** Stable and unique within a run. */
  id: string;
  title: string;
  requester?: string;
  risk?: ApprovalRisk;
  context?: string;
  fields?: ApprovalField[];
  /** Editable content. Omit for a read-only change set. */
  message?: string;
  blockedStep?: string;
  holds?: string[];
  reason?: string;
  when?: string;
  file?: string;
  changes?: { kind: "added" | "removed" | "context"; text: string }[];
  note?: string;
  decision?: "approved" | "denied" | "changes";
};

export type ApprovalGatesProps = {
  title: ReactNode;
  /** Host-owned requests. Keep decided entries in the list for review. */
  requests: GateRequest[];
  /** The host records the decision and the exact content reviewed. */
  onDecide: (id: string, decision: "approved" | "denied", message?: string) => void;
  /** Request a revision without approving the proposed change. */
  onRequestChanges?: (id: string, note: string) => void;
  /** Lock the queue while a decision is being saved. */
  busy?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

const control="inline-flex h-[30px] shrink-0 items-center justify-center gap-1 rounded-md px-2.5 text-[13px] hover:bg-fg-grey-100 cursor-pointer focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-colors motion-safe:duration-[140ms] pointer-coarse:h-9";
const primary="h-[30px] shrink-0 rounded-md bg-foreground px-3 text-[13px] font-medium text-background hover:opacity-85 cursor-pointer focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-colors motion-safe:duration-[140ms] pointer-coarse:h-9";
const holds=(item:GateRequest)=>item.holds ?? (item.blockedStep ? [item.blockedStep] : []);

function GateData({item,locale}:{item:GateRequest;locale:AgentLocale}){
  return <>
    {item.changes && <div className="max-h-[132px] overflow-auto rounded-lg bg-fg-grey-100 py-1.5 font-mono text-[11.5px] leading-[18px] tabular-nums">
      {item.file && <p className="mb-1 px-2.5 text-[11px] leading-4 text-fg-grey-700">{item.file}</p>}
      {item.changes.map((change,i)=><p key={i} className={cn("whitespace-pre-wrap px-2.5",change.kind==="added"?"bg-fg-green-50 text-fg-green-700":change.kind==="removed"?"bg-fg-red-50 text-fg-red":"text-fg-grey-700")}>
        {change.kind!=="context" && <span className="sr-only">{change.kind==="added"?pick(locale,"新增","Added"):pick(locale,"移除","Removed")}</span>}
        <span aria-hidden>{change.kind==="added"?"+ ":change.kind==="removed"?"− ":"  "}</span>{change.text}
      </p>)}
    </div>}
    {item.fields?.map((field,i)=><p key={i} className="rounded-md bg-fg-grey-100 px-2 py-1"><span className="text-fg-grey-600">{field.label} · </span>
      {field.before!==undefined && <><del>{field.before}</del> → </>}{field.after}</p>)}
    {item.message!==undefined && <p className="whitespace-pre-wrap rounded-lg bg-fg-grey-100 px-2.5 py-2 leading-[18px]">{item.message}</p>}
  </>;
}

const gateEase=[.32,.72,.24,1] as const;

function GateLayer({item,locale,children,reduced}:{item?:GateRequest;locale:AgentLocale;children:ReactNode;reduced:boolean}){
  const present=useIsPresent();
  return <animated.div inert={!present} aria-hidden={!present || undefined}
    className={cn(!present && "pointer-events-none absolute inset-x-0 top-[22px] z-10")}
    initial={reduced ? false : {opacity:.6,y:-11,scale:.96}}
    animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:36,scale:.96}}
    transition={{duration:reduced ? 0 : present ? .38 : .36,ease:gateEase}}>
    {present ? children : item && <div className="h-[338px] space-y-2 overflow-hidden rounded-[14px] bg-background px-4 py-3.5 shadow-sm ring-1 ring-inset ring-fg-grey-200">
      <p className="truncate text-xs leading-5 text-fg-grey-700">{item.requester}</p>
      <p className="truncate text-[15px] leading-[22px] font-medium">{item.title}</p>
      {item.reason && <p className="line-clamp-2 text-xs leading-[18px] text-fg-grey-700">{item.reason}</p>}
      <GateData item={item} locale={locale}/>
    </div>}
  </animated.div>;
}

export function ApprovalGates({title,requests,onDecide,onRequestChanges,busy=false,locale="zh",motion,className}:ApprovalGatesProps){
  const reduced=useReducedMotion(motion);
  const text=(zh:string,en:string)=>pick(locale,zh,en);
  const [selected,select]=useState<string>();
  const waiting=requests.filter(item=>!item.decision);
  const history=requests.filter(item=>item.decision);
  const index=Math.max(0,waiting.findIndex(item=>item.id===selected));
  const current=waiting[index];
  const denied=!current ? history.find(item=>item.decision==="denied") : undefined;
  const returned=!current && history.some(item=>item.decision==="changes");
  const status=current ? text("待你审批","Waiting on you") : denied ? text("已拒绝","Rejected") : returned ? text("待修改","Needs changes") : text("已处理","Reviewed");
  const gates=waiting.filter(item=>holds(item).length);
  const blocked=new Set(gates.flatMap(holds)).size;
  const [draft,edit]=useState<{key:string;value:string;revision:boolean}>();
  const key=JSON.stringify(current);
  const editing=draft?.key===key ? draft : undefined;
  if(draft && !editing)edit(undefined);
  const root=useRef<HTMLElement>(null);
  const pending=useRef<"edit"|"approve"|undefined>(undefined);
  useLayoutEffect(()=>{
    if(!pending.current || busy)return;
    const target=root.current?.querySelector<HTMLElement>(pending.current==="edit"?"[data-edit]":"[data-approve],summary[data-history]");
    target?.focus({preventScroll:true});
    pending.current=undefined;
  },[key,busy,editing]);
  const move=(offset:number)=>{
    if(waiting.length<2 || busy || editing)return;
    pending.current="approve";
    select(waiting[(index+offset+waiting.length)%waiting.length].id);
  };
  const cancel=()=>{pending.current="edit";edit(undefined);};
  function decide(approved:boolean){
    if(!current || busy || (editing && !editing.value.trim()))return;
    pending.current="approve";
    if(editing?.revision)onRequestChanges?.(current.id,editing.value);
    else onDecide(current.id,approved?"approved":"denied",editing?.value ?? current.message);
  }
  const stats=[
    [text("待审","Waiting on you"),waiting.length],
    [text("已决定","Decided"),history.length+"/"+requests.length],
    [text("运行状态","Run"),blocked ? text("已暂停 · "+blocked+" 步等待 "+gates.length+" 项审批","Paused · "+blocked+(blocked===1?" step":" steps")+" awaiting "+gates.length+(gates.length===1?" gate":" gates")) : current ? text("等待审批","Waiting") : denied ? text("未执行「"+denied.title+"」","Rejected: "+denied.title) : status],
  ];
  return <section ref={root} role="group" aria-label={text("运行审批","Run approvals")} aria-busy={busy}
    className={cn("@container mx-auto w-full min-w-0 max-w-[560px] text-[13px] leading-5 text-fg-black [overflow-wrap:anywhere]",reduced && "[&_*]:animate-none [&_*]:transition-none",className)}
    onKeyDown={event=>{
      if(busy || event.nativeEvent.isComposing || event.altKey || event.shiftKey || !current)return;
      if(event.key==="Enter" && (event.metaKey || event.ctrlKey) && !event.repeat){
        if((event.target as Element).matches("[data-request],textarea")){event.preventDefault();event.stopPropagation();decide(true);}
        return;
      }
      if(event.metaKey || event.ctrlKey)return;
      if(event.key==="Escape" && editing){event.preventDefault();event.stopPropagation();cancel();return;}
      if(event.key==="Escape" && !event.repeat && (event.target as Element).matches("[data-request]")){
        event.preventDefault();event.stopPropagation();decide(false);return;
      }
      if(editing || (event.target as Element).closest("input,textarea,[contenteditable],summary[data-history]"))return;
      if(event.key==="ArrowLeft" || event.key==="ArrowRight"){
        event.preventDefault();move(event.key==="ArrowLeft"?-1:1);
      }
    }}>
    <p aria-live="polite" className="sr-only">{history.map(item=>item.title+" · "+(item.decision==="approved"?text("已允许","Approved"):item.decision==="changes"?text("已要求修改","Changes requested"):text("已拒绝","Denied"))).join(" · ")}</p>
    <div className="rounded-xl bg-background ring-1 ring-inset ring-fg-grey-200">
      <header className="flex h-[39px] items-center gap-2 border-b border-fg-grey-200 px-3">
        <FolderOpenLinear size={16}/><h3 className={cn("shrink-0 font-medium",labelTracking(text("审批","Approvals")))}>{text("审批","Approvals")}</h3>
        <span className={cn("mr-auto truncate text-fg-grey-700",labelTracking(title))}>{title}</span>
        <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-[5px] px-[7px] text-xs leading-5",labelTracking(status),denied ? "bg-fg-red-50 text-fg-red-700" : current || returned ? "bg-fg-yellow-50 text-fg-yellow-700" : "bg-fg-grey-100 text-fg-grey-700")}>
          {current && <span aria-hidden className={cn("size-1.5 rounded-full bg-current",!reduced && "motion-safe:animate-[pulse_1400ms_ease-in-out_infinite]")}/>}{status}
        </span>
      </header>
      <div role="status" className="grid grid-cols-2 gap-y-2 pt-[9px] pb-2.5 @[420px]:grid-cols-[23.57%_17.68%_1fr]">
        {stats.map(([name,value],i)=><div key={name} className={cn("px-3",i!==0 && "border-fg-grey-200",i===1 && "border-l",i===2 && "col-span-2 @[420px]:col-span-1 @[420px]:border-l")}>
          <span className={cn("mb-px block text-[11px] leading-4 font-medium text-fg-grey-700 uppercase",labelTracking(name))}>{name} </span><span className="font-medium tabular-nums">{value}</span>
        </div>)}
      </div>
    </div>
    {!!requests.length && <div className="relative mt-3.5 pt-[22px]">
      {waiting.length>1 && <animated.div key={key} aria-hidden className="pointer-events-none absolute inset-x-0 top-[22px] h-[338px] origin-top rounded-[14px] bg-background ring-1 ring-fg-grey-200"
        initial={reduced ? false : {opacity:0,y:-23,scale:.9}} animate={{opacity:.78,y:-11,scale:.95}}
        transition={{duration:reduced ? 0 : .42,ease:gateEase}} />}
      <AnimatePresence>
        <GateLayer key={key ?? "empty"} item={current} locale={locale} reduced={reduced}>
        {current ?
        <article key={key} data-request tabIndex={0} aria-keyshortcuts="Control+Enter Meta+Enter Escape" aria-label={current.title}
          className="relative flex h-[338px] min-w-0 flex-col gap-2 rounded-[14px] bg-background px-3 py-3.5 shadow-sm ring-1 ring-inset ring-fg-grey-200 focus-visible:outline-2 @[420px]:px-4">
          <div className="flex h-5 shrink-0 items-center gap-2 text-xs text-fg-grey-600">
            <span className="grid size-5 shrink-0 place-items-center rounded-md ring-1 ring-inset ring-fg-grey-200"><AgentMark className="text-fg-grey-700"/></span>
            <span className="mr-auto truncate">{[current.requester,current.when].filter(Boolean).join(" · ")}</span>
            {current.risk && <span className={cn("shrink-0",current.risk==="high"?"text-fg-red":"text-fg-grey-700")}>
              {current.risk==="high"?text("高风险","High risk"):current.risk==="medium"?text("中风险","Medium risk"):text("低风险","Low risk")}</span>}
            {!!holds(current).length && <span className="inline-flex shrink-0 items-center gap-1 rounded bg-fg-yellow-50 px-1.5 text-xs leading-5 text-fg-yellow-700"><LockKeyholeLinear size={12}/>{text("阻塞中","Blocking")}</span>}
          </div>
          <h4 className={cn("shrink-0 truncate text-[15px] leading-[22px] font-medium",labelTracking(current.title))} title={current.title}>{current.title}</h4>
          {current.reason && <p className="line-clamp-2 shrink-0 text-xs leading-[18px] text-fg-grey-800">{current.reason}</p>}
          {editing ? <textarea autoFocus aria-label={editing.revision?text("修改要求","Requested changes"):text("编辑内容","Edit content")}
            className="min-h-0 flex-1 resize-none rounded-lg border border-fg-grey-200 bg-fg-grey-50 p-2" disabled={busy} value={editing.value} onChange={e=>edit({...editing,value:e.target.value})}/> :
            <div tabIndex={0} className="min-h-0 flex-1 space-y-1.5 overflow-auto text-xs leading-[18px] focus-visible:outline-2 focus-visible:-outline-offset-2">
              <h5 className="text-[11px] leading-4 font-medium text-fg-grey-600 uppercase">{current.message!==undefined?text("消息内容","Message"):text("变更内容","Changes")}</h5>
              <GateData item={current} locale={locale}/>
              {current.context && <details><summary className="flex w-fit cursor-pointer list-none items-center gap-1 py-0.5 text-fg-grey-700 hover:text-fg-black focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[140ms] [&::-webkit-details-marker]:hidden [[open]>&>svg]:rotate-180">{text("完整上下文","Full context")}<AltArrowDownLinear size={12}/></summary><p className="whitespace-pre-wrap">{current.context}</p></details>}
            </div>}
          <div className={cn("flex shrink-0 flex-wrap items-center justify-end gap-1.5",locale==="zh" && "[&_button]:tracking-[0.04em]")}>
            {editing ? <>
              <button type="button" className={control} disabled={busy} onClick={cancel}>{text("取消编辑","Cancel")}</button>
              <button type="button" className={primary} disabled={busy || !editing.value.trim()} onClick={()=>decide(true)}>{editing.revision?text("提交修改要求","Request changes"):text("保存并允许","Save and approve")}</button>
            </> : <>
              {(current.message!==undefined || onRequestChanges) && <button type="button" data-edit className={cn(control,"mr-auto px-1 text-fg-grey-700")} disabled={busy} onClick={()=>edit({key,value:current.message ?? "",revision:current.message===undefined})}>
                <PenLinear size={14}/>{current.message!==undefined?text("编辑","Edit"):text("要求修改","Ask for changes")}</button>}
              <button type="button" className={cn(control,"ring-1 ring-fg-grey-200")} disabled={busy} onClick={()=>decide(false)}>{text("拒绝","Reject")}</button>
              <button type="button" data-approve className={primary} disabled={busy} onClick={()=>decide(true)}>{text("允许","Approve")}</button>
            </>}
          </div>
        </article> :
        <div className="flex h-[338px] flex-col items-center justify-center gap-1 rounded-[14px] bg-fg-grey-50 px-4 text-center">
          {denied ? <CloseCircleLinear size={25} className="mb-1 text-fg-red"/> : returned ? <PenLinear size={25} className="mb-1 text-fg-yellow-700"/> : <CheckCircleLinear size={25} className="mb-1 text-fg-grey-700"/>}
          <strong className={cn("font-medium",locale==="zh" && "tracking-[0.04em]")}>{text("本轮审批结束","Review complete")}</strong>
          <p className="text-xs leading-[18px] text-fg-grey-700">{denied ? text("已拒绝的操作不会执行","Rejected actions won’t run") : returned ? text("已退回的请求需要修改后重新审批","Requested changes need a new review") : text("所有请求均已允许","All requests approved")}</p>
        </div>}
        </GateLayer>
      </AnimatePresence>
    </div>}
    {current && <div className="flex min-h-9 items-center justify-between gap-2 px-0.5 pt-2.5 text-xs text-fg-grey-700">
        <span key={current.id} className={cn("truncate",!reduced && "motion-safe:animate-[sd-forge-answer-in_300ms_ease-out]")} title={holds(current).join(" · ")}>{!!holds(current).length && <><span className="text-fg-yellow-700"><LockKeyholeLinear size={12} className="mr-1 inline-block align-[-1px]"/>{text("阻塞 "+holds(current).length+" 步","Holds "+holds(current).length+" steps")} · </span>{holds(current).join("、")}</>}</span>
        <div className="flex shrink-0 items-center gap-0.5">
          <button type="button" aria-label={text("上一项","Previous")} className="grid size-6 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-colors motion-safe:duration-[140ms] pointer-coarse:size-9" disabled={waiting.length<2||busy||!!editing} onClick={()=>move(-1)}><AltArrowLeftLinear size={14}/></button>
          <span aria-live="polite" className="min-w-11 text-center tabular-nums">{index+1} / {waiting.length}</span>
          <button type="button" aria-label={text("下一项","Next")} className="grid size-6 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-colors motion-safe:duration-[140ms] pointer-coarse:size-9" disabled={waiting.length<2||busy||!!editing} onClick={()=>move(1)}><AltArrowRightLinear size={14}/></button>
        </div>
      </div>
    }
    {!current && !!history.length && <div aria-hidden className="h-9"/>}
    {!requests.length && <p>{text("暂无审批请求","No requests")}</p>}
    {!!history.length && <div className="mt-1.5 space-y-[3px]">
      <h4 className="mb-1.5 text-[11px] leading-4 text-fg-grey-700 uppercase">{text("已决定","Decided")}</h4>
      {history.map(item=><details key={item.id} className="rounded-[9px] bg-background text-xs ring-1 ring-inset ring-fg-grey-200">
        <summary data-history className="flex min-h-8 cursor-pointer list-none items-center gap-2 rounded-[9px] px-[9px] focus-visible:outline-2 [&::-webkit-details-marker]:hidden [[open]>&>svg:last-child]:rotate-180">
          {item.decision==="approved"?<CheckCircleLinear size={14} className="shrink-0 text-fg-grey-600"/>:item.decision==="denied"?<CloseCircleLinear size={14} className="shrink-0 text-fg-red"/>:<PenLinear size={14} className="shrink-0 text-fg-grey-600"/>}
          <span className={cn("mr-auto truncate font-medium leading-5",labelTracking(item.title))}>{item.title}</span>
          <span className="hidden max-w-[30%] truncate text-fg-grey-600 @[420px]:inline">{item.requester}</span>
          <span className={cn("shrink-0 rounded-[5px] leading-[18px]",item.decision==="denied"?"bg-fg-red-50 px-1.5 text-fg-red-700":"text-fg-grey-700")}>{item.decision==="approved"?text("已允许","Approved"):item.decision==="changes"?text("已要求修改","Changes requested"):text("已拒绝","Denied")}</span>
          {item.when && <span className="hidden max-w-[20%] truncate text-fg-grey-600 @[420px]:inline">· {item.when}</span>}
          <AltArrowDownLinear size={12} className="shrink-0"/>
        </summary>
        <div className="max-h-56 space-y-1.5 overflow-auto pr-2.5 pb-2.5 pl-[31px] leading-[18px]">{item.reason && <p>{item.reason}</p>}{item.note && <p className="whitespace-pre-wrap rounded-lg bg-fg-grey-100 px-2.5 py-2">{item.note}</p>}{item.context && <p>{item.context}</p>}<GateData item={item} locale={locale}/></div>
      </details>)}
    </div>}
  </section>;
}
