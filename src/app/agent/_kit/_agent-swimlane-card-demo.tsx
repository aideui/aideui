"use client";

import { useState } from "react";
import { AgentSwimlaneCard } from "@aideui/core";
import { CodeLinear, DocumentTextLinear, MagniferLinear, WidgetLinear } from "@aideui/core/icons";
import { useReplay } from "./_use-replay";

const agents = ["协调","开发","评审"].map((name,i) => ({
  id: String(i), name,
  logo: <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
    {["010111010","101010101","111101010"][i].split("").map((bit,j)=>bit==="1" && <rect key={j} x={1+j%3*4} y={1+Math.floor(j/3)*4} width="2" height="2" />)}
  </svg>,
}));
const steps = [
  { id:"plan", label:"规划任务", agentId:"0", start:.5, end:5.8, icon:<DocumentTextLinear size={12}/> },
  { id:"build", label:"搭建定价页", agentId:"1", start:6.8, end:17.8, from:["plan"], icon:<CodeLinear size={12}/> },
  { id:"check", label:"核对设计", agentId:"2", start:12, end:21, from:["build"], icon:<MagniferLinear size={12}/> },
  { id:"ship", label:"发布预览", agentId:"0", start:22, end:30, from:["build","check"], icon:<WidgetLinear size={12}/> },
];

export function AgentSwimlaneCardDemo({preview=false}:{preview?:boolean}={}) {
  const {frame,controls} = useReplay(preview ? 0 : 600,50,0,undefined,true);
  const [cards,setCards] = useState([0]);
  const [message,setMessage] = useState("");
  return <div className="mx-auto w-full max-w-[360px] space-y-3">
    {cards.map(id => <AgentSwimlaneCard key={id} title={id ? "定价页面 · 副本" : "定价页面"} defaultOpen agents={agents} steps={steps}
      motion={preview?"none":"auto"} runtime={preview?16:frame/20} priority="urgent" menu={[
        {id:"link",label:"复制链接",onSelect:async()=>{
          try { await navigator.clipboard.writeText(location.href); setMessage("已复制演示页链接"); }
          catch { setMessage("请从地址栏复制链接"); }
        }},
        ...(cards.length===1 ? [{id:"duplicate",label:"创建副本",onSelect:()=>setCards([0,1])}] : []),
        {id:"archive",label:"归档",danger:true,onSelect:()=>setCards(cards.filter(c=>c!==id))},
      ]}/>)}
    {!cards.length && <button type="button" onClick={()=>setCards([0])}>恢复任务</button>}
    {!preview && <>{controls}<p className="text-xs leading-[18px] text-fg-grey-700" role="status">{message}</p></>}
  </div>;
}
