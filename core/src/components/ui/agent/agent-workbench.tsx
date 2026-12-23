"use client";

import { useEffect, useState, type ReactElement, type ReactNode } from "react";
import { DocumentTextLinear, FolderOpenLinear, StarsLinear } from "../../../icons";
import { AnchoredPanel } from "../../../internal/anchored-panel";
import { AgentMark } from "./agent-mark";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import { motion as animatedElement } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type AgentWorkbenchProps = {
  requester: string;
  avatar?: ReactNode;
  prompt: string;
  assistant: string;
  subtitle?: string;
  model?: string;
  approvalPolicy?: string;
  startedAt?: string;
  onInspectChange?: (open: boolean) => void;
  motion?: "auto" | "none";
  files: { name: string; detail: string }[];
  tools: { id: string; icon?: ReactNode; name: string; scope: string; activity: string; when?: string }[];
  /** Chronological history. The last step is current until complete. */
  steps: { label: string; toolId?: string; file?: string }[];
  complete?: boolean;
  locale?: AgentLocale;
  className?: string;
};

export function AgentWorkbench({ requester, avatar, prompt, assistant, subtitle, model, approvalPolicy, startedAt, onInspectChange, motion, files, tools, steps, complete, locale = "zh", className }: AgentWorkbenchProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [node, inspect] = useState<string>();
  const inspecting=node!==undefined;
  useEffect(()=>{onInspectChange?.(inspecting);},[inspecting,onInspectChange]);
  const animated=!useReducedMotion(motion);
  const tool = tools.find(item => "tool-" + item.id === node);
  const file = files.find(item => "file-" + item.name === node);
  const detail = tool?.name ?? file?.name ?? (node === "assistant" ? assistant : undefined);
  const current = complete ? undefined : steps.at(-1);
  const visible=tools.length>4 ? tools.slice(0,3) : tools;
  const extra=tools.slice(visible.length);
  const busy=!!current;
  const card=cn("min-w-0 rounded-xl bg-background text-left shadow-xs ring-1 ring-fg-black/5",
    animated && "transition-[background-color,box-shadow] duration-300");
  const state=complete?t("已完成","Done"):busy?t("工作中","Working"):t("就绪","Ready");
  const filesTitle=t("已上传文件","Uploaded files");
  const mark=<span aria-hidden className="grid size-4 grid-cols-3 grid-rows-3 gap-[1.5px] p-px">
    {Array.from("010111101",(bit,i)=><i key={i} className={cn("rounded-[1px] bg-current",bit==="0" ? "opacity-20" :
      busy && animated && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]")} style={{animationDelay:(i%3+Math.floor(i/3))*120+"ms"}}/>)}
  </span>;
  const usedCount=tools.filter(item=>steps.some(step=>step.toolId===item.id)).length;
  const summary=[
    [t("模型","Model"),model],
    [t("需先确认","Asks first"),approvalPolicy],
    [t("开始时间","Started"),startedAt],
    [t("当前","Now"),complete?t("已完成","Finished"):current?.label ?? t("就绪","Ready")],
    [t("完成步骤","Steps"),String(steps.length-Number(busy))+t(" 步"," done")],
    [t("使用工具","Tools used"),usedCount+" / "+tools.length],
  ];
  function info(id:string,label:string,trigger:ReactElement) {
    const more=id==="more";
    const history=node!==id ? [] : steps.filter(s=>more ? extra.some(e=>e.id===s.toolId) : tool ? s.toolId===tool.id : file ? s.file===file.name : true);
    return <AnchoredPanel key={id} open={node===id} label={label} align="center"
      onOpenChange={open=>inspect(prev=>open ? id : prev===id ? undefined : prev)} trigger={trigger}
      className="w-[299px] max-w-[90vw] space-y-2.5 rounded-xl bg-background p-3 text-xs leading-[18px] text-fg-black shadow-lg ring-1 ring-fg-grey-200 [overflow-wrap:anywhere]">
      {id==="assistant" ? <>
        <div className="flex items-center gap-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-fg-grey-50 ring-1 ring-fg-grey-200">{mark}</span>
          <div className="min-w-0"><strong className={cn("text-[13px] font-medium leading-5",labelTracking(assistant))}>{assistant}</strong>{subtitle && <p className="mt-0.5 text-fg-grey-600">{subtitle}</p>}</div>
        </div>
        <dl className="space-y-2 rounded-lg bg-fg-grey-100 p-2.5">
          {summary.map(([key,value])=>value && <div key={key} className="flex justify-between gap-3">
            <dt className={cn("shrink-0 text-fg-grey-700",labelTracking(key))}>{key}</dt><dd className="min-w-0 text-end">{value}</dd>
          </div>)}
        </dl>
        <details><summary className="cursor-pointer">{t("请求与执行记录","Request and history")}</summary>
          <p className="my-2">{prompt}</p>
          <ol className="list-decimal space-y-1 ps-4">{history.map((s,i)=><li key={i}>{[s.label,tools.find(item=>item.id===s.toolId)?.name,s.file].filter(Boolean).join(" · ")}</li>)}</ol>
        </details>
      </> : <>
      <strong className={cn("block text-[13px] font-medium leading-5",labelTracking(detail ?? label))}>{detail ?? label}</strong>
      {more ? extra.map(e=><p key={e.id}>{e.name} · {e.scope} · {e.activity}</p>) :
        <p className="mt-0.5 text-fg-grey-700">{tool ? tool.scope+" · "+tool.activity : file?.detail ?? prompt}</p>}
      <ol className="space-y-1 text-fg-grey-700">
        {history.map((s,i)=><li key={i}>{[s.label,tools.find(item=>item.id===s.toolId)?.name,s.file].filter(Boolean).join(" · ")}</li>)}
      </ol>
      </>}
    </AnchoredPanel>;
  }
  const edge=(from:string,to:string,active:boolean,horizontal=false)=>({
    from,to,horizontal,active:active||undefined,revision:active && animated ? steps.length : undefined,
    color:active ? "text-fg-black" : "text-fg-grey-500",
  });
  const fileColors=["var(--fg-green-600)","var(--fg-blue-400)","var(--fg-red)"];
  const details=t(" · 详情"," · Details");
  return <section aria-label={t("助手工作台","Agent workbench")} data-motion={animated ? "auto":"none"} className={cn("@container mx-auto w-full min-w-0 max-w-[804px] text-[13px] leading-5 text-fg-black",!animated && "[&_*]:animate-none! [&_*]:transition-none!",className)}>
    <div className="relative grid gap-3 @[720px]:gap-16">
      <div className="grid items-center gap-3 @[720px]:grid-cols-[206.2fr_299fr_226.8fr] @[720px]:gap-9">
        <div data-link-node="user" className={cn(card,"space-y-2.5 px-3.5 pt-3 pb-3.5")}>
          <div className="flex h-[26px] items-center gap-2"><span className="grid size-[26px] shrink-0 place-items-center overflow-hidden rounded-full bg-fg-grey-100 [&>*]:size-full">{avatar ?? <AgentMark/>}</span>
            <strong className={cn("truncate font-medium",labelTracking(requester))} title={requester}>{requester}</strong></div>
          <div className="rounded-[10px] bg-fg-black/[0.035] px-2.5 py-2 ring-1 ring-inset ring-fg-black/5"><p title={prompt} className="line-clamp-4 min-h-20 [overflow-wrap:anywhere]">{prompt}</p></div>
        </div>
        <div data-link-node="assistant" className={cn(card,"relative px-3.5 pt-3 pb-3.5")}>
          <div className="flex h-9 items-center gap-2">
            <span className="grid size-[26px] shrink-0 place-items-center rounded-[7px] bg-background text-fg-black shadow-xs ring-1 ring-fg-black/5">{mark}</span>
            {info("assistant",assistant,<button type="button" aria-label={assistant+details} className="absolute inset-0 z-[1] rounded-xl hover:ring-1 hover:ring-fg-grey-300" />)}
            <div className="mr-auto min-w-0 leading-4">
              <strong className={cn("block truncate font-medium",labelTracking(assistant))}>{assistant}</strong>
              {subtitle && <span className="mt-0.5 block truncate text-xs leading-[18px] text-fg-grey-600" title={subtitle}>{subtitle}</span>}
            </div>
            <span className={cn("flex shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium leading-[22px]",labelTracking(state),complete?"bg-fg-green-50 text-fg-green-700":"bg-fg-grey-100 text-fg-black")}>
              {busy && <i className={cn("size-3 rounded-full border border-t-transparent",animated && "motion-safe:animate-[spin_900ms_linear_infinite]")}/>}
              {complete && <span aria-hidden>✓</span>}
              {state}
            </span>
          </div>
          <ol aria-live="polite" aria-label={t("执行记录","What it does")} className="mt-1.5 flex h-[84px] flex-col justify-center overflow-hidden rounded-lg bg-fg-black/[0.035] px-2.5 py-1.5 ring-1 ring-inset ring-fg-black/5">
            {steps.slice(-3).reverse().map((s,i)=><animatedElement.li key={steps.length-i} initial={animated ? {opacity:0,y:-8} : false}
              animate={{opacity:1,y:0}} transition={{duration:animated ? .32:0,ease:[.32,.72,.24,1]}} aria-current={s===current?"step":undefined}
              className={cn("flex h-6 items-center gap-2 text-fg-grey-600 motion-safe:transition-colors motion-safe:duration-[240ms] aria-[current=step]:text-fg-black")}>
              <span aria-hidden className="grid size-4 shrink-0 place-items-center">{s===current?<i className={cn("size-3 rounded-full border border-t-transparent",animated && "motion-safe:animate-[spin_800ms_linear_infinite]")}/>:<span className="text-fg-green-700">✓</span>}</span>
              <span title={s.label} className={cn("mr-auto truncate",s===current && animated && "forge-text-shimmer [animation-duration:2s]!")}>{s.label}</span>
              {s.toolId && <span aria-hidden className="grid size-3.5 shrink-0 place-items-center [&_svg]:size-3.5">{tools.find(tool=>tool.id===s.toolId)?.icon ?? <StarsLinear size={14}/>}</span>}
            </animatedElement.li>)}
          </ol>
        </div>
        <div data-link-node="files" className={cn(card,"px-2.5 pt-3 pb-2.5")}>
          <div className="mb-1 flex h-9 items-center gap-2.5 px-1">
            <span className="grid size-[30px] shrink-0 place-items-center rounded-lg bg-background text-fg-grey-700 shadow-xs ring-1 ring-fg-black/5"><FolderOpenLinear size={19}/></span>
            <div className="min-w-0"><strong className={cn("block truncate font-medium leading-4",labelTracking(filesTitle))}>{filesTitle}</strong><p className="mt-0.5 text-xs leading-[18px] text-fg-grey-600">{files.length}{t(" 个文件"," files")}</p></div>
          </div>
          {files.map((f,i)=>info("file-"+f.name,f.name,<button type="button" aria-label={f.name+details} className={cn("flex h-7 w-full items-center gap-2 rounded-md px-1 text-left motion-safe:transition-colors motion-safe:duration-[240ms] hover:bg-fg-grey-100",f.name===current?.file && "bg-fg-grey-100")}>
            <DocumentTextLinear size={16} className="shrink-0" color={fileColors[i%3]}/><span className="mr-auto truncate" title={f.name}>{f.name}</span>
            <span className="max-w-[40%] shrink-0 truncate text-xs leading-5 text-fg-grey-600">{f.detail}</span>
          </button>))}
        </div>
      </div>
      {!!tools.length && <div className="grid gap-3 @[720px]:auto-cols-fr @[720px]:grid-flow-col @[720px]:gap-4">
        {visible.map(item=>{
          const active=item.id===current?.toolId;
          const used=steps.some(s=>s.toolId===item.id);
          const tag=active?t("调用中","Calling"):used?t("已使用","Used"):t("就绪","Ready");
          return info("tool-"+item.id,item.name,<button type="button" aria-label={item.name+details} data-link-node={"tool-"+item.id}
            className={cn(card,"h-[86px] space-y-1.5 px-3.5 py-3 hover:bg-fg-grey-50",active && "ring-fg-grey-400")}>
            <span className="flex h-9 items-start gap-2.5">
              <span className="mt-px grid size-[30px] shrink-0 place-items-center rounded-lg bg-background shadow-xs ring-1 ring-fg-black/5">{item.icon ?? <StarsLinear size={16}/>}</span>
              <span className="mr-auto min-w-0 leading-4"><strong title={item.name} className={cn("block truncate font-medium",labelTracking(item.name))}>{item.name}</strong>
                <span title={item.scope} className="mt-0.5 block truncate text-xs leading-[18px] text-fg-grey-600">{item.scope}</span>
              </span>
              <span className={cn("shrink-0 rounded-[5px] px-1.5 text-xs font-medium leading-[18px] motion-safe:transition-colors motion-safe:duration-[240ms]",labelTracking(tag),active?"bg-fg-grey-100 text-fg-black":used?"bg-fg-green-50 text-fg-green-700":"bg-fg-grey-100 text-fg-grey-700")}>{tag}</span>
            </span>
            <span className="flex items-center justify-between gap-2"><span className={cn("truncate text-xs leading-5 text-fg-grey-700",active && animated && "forge-text-shimmer [animation-duration:2s]!")} title={item.activity}>{item.activity}</span>
              {!active && <span className="shrink-0 max-w-[40%] truncate text-xs leading-5 text-fg-grey-600">{item.when}</span>}</span>
          </button>);
        })}
        {!!extra.length && info("more",t("更多工具","More tools"),<button type="button" data-link-node="more" className={cn(card,"h-[86px] text-center")}>+{extra.length} {t("更多工具","more tools")}</button>)}
      </div>}
      <AgentLinks desk ports workbench edges={[
        edge("user","assistant",busy && steps.length===1,true),
        edge("assistant","files",!!current?.file,true),
        ...visible.map(item=>edge("assistant","tool-"+item.id,current?.toolId===item.id)),
        ...(extra.length ? [edge("assistant","more",extra.some(item=>item.id===current?.toolId))] : []),
      ]}/>
    </div>
  </section>;
}
