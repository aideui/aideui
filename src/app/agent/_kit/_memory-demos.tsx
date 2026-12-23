"use client";

import { useEffect, useState } from "react";
import { FeedbackMemory, PermissionRequest, PromptLibrary, type FeedbackRule, type PermissionOutcome } from "@aideui/core";

const inboxMark = <svg width="12" height="12" viewBox="0 0 12 12" className="text-fg-black">
  <rect width="12" height="12" rx="2" fill="currentColor" />
  <path d="M2 3v4m2-5v6m2-6v6m2-6v6m2-5v4M2 8.5q4 3 8 0" stroke="var(--background)" fill="none"/>
</svg>;
const chatMark = <svg width="12" height="12" viewBox="0 0 12 12">
  {["#36C5F0","#2EB67D","#ECB22E","#E01E5A"].map((color,i) => <g key={color} fill={color} transform={`rotate(${i * 90} 6 6)`}>
    <rect x=".5" y="3.4" width="5.1" height="2.2" rx="1.1" /><circle cx="4.5" cy="1.6" r="1.1" />
  </g>)}
</svg>;
const feedback = [
  { id:"1", author:"林晓", source:"Intercom", sourceIcon:inboxMark, time:"周一", text:"直接叫她的名字，别写‘尊敬的客户’", ruleId:"tone" },
  { id:"2", author:"周安", source:"Intercom", sourceIcon:inboxMark, time:"周二", text:"别承诺具体的退款日期", ruleId:"refund" },
  { id:"3", author:"陈雨", source:"#客服群", sourceIcon:chatMark, time:"周三", text:"又写‘尊敬的客户’了，直接用名字", ruleId:"tone" },
  { id:"4", author:"林晓", source:"#客服群", sourceIcon:chatMark, time:"2 小时前", text:"太长了，没人会看完", ruleId:"length" },
  { id:"5", author:"周安", source:"写作规范", sourceIcon:<span className="grid size-3 place-items-center rounded-[2px] border font-serif text-[10px] font-bold leading-none">N</span>, time:"刚刚", text:"让客户在手机一屏内读完", ruleId:"length" },
];
const initialRules: FeedbackRule[] = [
  { id:"tone", text:"用客户姓名打招呼", state:"kept", category:"语气", uses:41 },
  { id:"refund", text:"不承诺退款日期", state:"kept", category:"退款", uses:12 },
  { id:"length", text:"回复控制在 120 字以内", state:"pending", category:"长度", uses:0 },
];

export function FeedbackMemoryDemo({ preview = false }: { preview?: boolean } = {}) {
  const [rules, setRules] = useState(initialRules);
  const [version, reset] = useState(0);
  const [phase, play] = useState<number | "manual">(preview ? "manual" : 0);
  useEffect(() => {
    if (phase === "manual") return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => play("manual");
    motion.addEventListener("change", stop);
    const timer = window.setTimeout(() => {
      if (motion.matches) return stop();
      if (phase === 5) reset(n => n + 1);
      play((phase + 1) % 6);
    }, motion.matches ? 0 : [1800, 3200, 1600, 2200, 3600, 4800][phase]);
    return () => { window.clearTimeout(timer); motion.removeEventListener("change", stop); };
  }, [phase]);
  const interrupt = () => play("manual");
  const count = phase === "manual" || phase >= 3 ? 5 : phase === 0 ? 3 : 4;
  const notes = feedback.slice(0, count).map((note,i) => ({ ...note, learning: i === count - 1 && (phase === 1 || phase === 3) }));
  // Only the example cycles through a successful decision. Never invoke the host callback on a timer.
  const previewRules = phase === 5 ? rules.map(rule => rule.state === "pending" ? { ...rule, state: "kept" as const } : rule) : rules;
  return <div inert={preview || undefined} className="relative mx-auto w-full max-w-[680px]" onFocusCapture={event => { if (event.target.matches(":focus-visible")) interrupt(); }} onClickCapture={interrupt}>
    <FeedbackMemory key={version} motion={preview ? "none" : "auto"} defaultExpanded limit={3} feedback={notes} rules={previewRules}
      onDecide={(id,state) => { interrupt(); setRules(items => items.map(item => item.id === id ? {...item,state} : item)); }} />
    {!preview && <button type="button" aria-label="重置示例" title="重置示例" className="ml-auto mt-1 grid size-7 cursor-pointer place-items-center rounded-md text-fg-grey-700 hover:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-foreground motion-safe:transition-colors motion-safe:duration-150 sm:absolute sm:top-full sm:right-0" onClick={() => { setRules(initialRules); play(0); reset(v=>v+1); }}>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 7a6 6 0 1 1 1 4M2 3v4h4"/></svg>
    </button>}
  </div>;
}

function DemoPermission({mail=false}:{mail?:boolean}) {
  const [outcome,setOutcome] = useState<PermissionOutcome>({state:mail?"pending":"denied"});
  const [round,setRound] = useState(0);
  return <PermissionRequest key={round} requester={mail?"销售助手":"分析助手"} action={mail?"发送 40 封邮件":"读取订单明细"}
    reason={mail?"跟进上周开始试用后未再次登录的客户，提醒他们试用即将到期。":"为核对月报中的退款金额，需要按订单汇总退款记录。"}
    effect={mail?"邮件 · 发给客户":"只读 · 11 月订单编号、金额与退款状态"} riskLabel={mail?"外发":undefined}
    preview={mail?{label:"收件人",total:40,items:[
      {label:"anna.berg@example.com",detail:"周五到期"},
      {label:"j.chen@example.org",detail:"周六到期"},
      {label:"maria@example.net",detail:"周六到期"},
    ]}:undefined}
    outcome={outcome} onAllow={duration=>setOutcome(duration==="hour"
      ? {state:"allowed",duration,expiresAt:Date.now()+3600000}:{state:"allowed",duration})}
    onDeny={()=>setOutcome({state:"denied"})} onRevoke={()=>setOutcome({state:"revoked"})}
    onRequestAgain={()=>{setRound(id=>id+1);setOutcome({state:"pending"});}}/>;
}

export function PermissionRequestDemo({preview=false}: {preview?:boolean} = {}) {
  return <div inert={preview} className="flex w-full max-w-[420px] flex-col gap-2.5">
    <DemoPermission/>
    <DemoPermission mail/>
    <p className="sr-only">仅模拟权限选择，不读取订单或发送邮件。</p>
  </div>;
}

export function PromptLibraryDemo() {
  const [message, setMessage] = useState("");
  return <div className="flex w-full max-w-[620px] flex-col gap-3">
    <PromptLibrary prompts={[
      { id: "summary", title: "季度摘要", category: "报告", defaultValues: { 项目: "轻投", 语气: "简洁" }, template: "整理{项目}的{季度}经营摘要，面向{读者}，用{语气}的语言说明收入与成本变化，列出风险与行动。" },
      { id: "review", title: "数据核对", category: "财务", template: "核对{报表}中的{指标}，指出差异并标注原始页码。" },
      { id: "meeting", title: "会议纪要", category: "协作", template: "整理{会议}的决议，按负责人列出待办。" },
      { id: "reply", title: "跟进邮件", category: "邮件", template: "给{收件人}写一封关于{主题}的跟进邮件，请{收件人}在周五前回复。" },
    ]} onUse={setMessage} />
    {message && <p role="status" className="self-end rounded-xl bg-fg-grey-100 p-3 text-sm [overflow-wrap:anywhere]">本地消息 · {message}</p>}
  </div>;
}
