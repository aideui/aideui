"use client";

import { useEffect, useState } from "react";
import { MeteringChart, ModelFit, ModelPull, ModelRouter, type ModelPullProps } from "@aideui/core";

import { DocumentTextLinear, FileTextLinear, CodeLinear } from "@aideui/core/icons";
import { useReplay } from "./_use-replay";

// Sep 2–22. Each row is GitHub, Slack, Notion, Linear (Figma on Sep 12), other.
// Integer counts preserve the sampled daily totals and displayed whole percentages.
const daily = [
  [1013, 437, 310, 275, 255],
  [879, 741, 614, 287, 339],
  [1158, 756, 344, 230, 372],
  [1334, 600, 537, 415, 344],
  [705, 654, 449, 191, 291],
  [1112, 598, 284, 240, 316],
  [993, 544, 533, 341, 289],
  [905, 792, 447, 200, 356],
  [842, 387, 225, 207, 219],
  [351, 252, 233, 122, 122],
  [1213, 910, 439, 248, 420],
  [1307, 561, 427, 368, 327],
  [527, 463, 366, 165, 209],
  [1058, 654, 297, 214, 327],
  [1025, 479, 447, 329, 270],
  [588, 545, 354, 151, 242],
  [972, 497, 247, 216, 268],
  [939, 551, 539, 326, 285],
  [1073, 908, 489, 228, 412],
  [1454, 648, 405, 370, 372],
  [933, 716, 638, 320, 338],
];
const services = ["GitHub", "Slack", "Notion", "Linear", "其他"];
function ServiceIcon({ index }: { index:number }) {
  if(index===5) return <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <path className="text-fg-red-500" d="M12 0H8a4 4 0 0 0 0 8H12Z"/>
    <path className="text-fg-orange-500" d="M12 0H16a4 4 0 0 1 0 8H12Z"/>
    <path className="text-fg-violet-500" d="M12 8H8a4 4 0 0 0 0 8H12Z"/>
    <circle className="text-fg-cyan-600" cx="16" cy="12" r="4"/>
    <path className="text-fg-green-600" d="M12 16H8a4 4 0 1 0 4 4Z"/>
  </svg>;
  if(index===4) return <span className="size-1.5 rounded-full bg-current opacity-60"/>;
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    {index===0 && <path fillRule="evenodd" d="M12 1a11 11 0 1 0 0 22 11 11 0 1 0 0-22ZM6 5l3 2q3-1 6 0l3-2v4c3 4 0 8-4 8l1 5H9l1-5c-4 0-7-4-4-8Z"/>}
    {index===1 && ["text-fg-red-500","text-fg-yellow-500","text-fg-green-500","text-fg-cyan-500"].map((color,i)=><g key={color} className={color} transform={"rotate("+i*90+" 12 12)"}><rect x="1" y="7" width="10" height="4" rx="2"/><circle cx="9" cy="4" r="2"/></g>)}
    {index===2 && <><rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M7 18V6H10L15 14V6H17V18H14L9 10V18Z"/></>}
    {index===3 && <path className="text-fg-violet-400" d="M2 8A11 11 0 0 0 1.3 11L13 22.7A11 11 0 0 0 16 22ZM1.5 14A11 11 0 0 0 10 22.5ZM3 6.4L17.6 21L20 19L5 4ZM6.4 3A11 11 0 0 1 21 17.6Z"/>}
  </svg>;
}
// Daily spend is estimated proportionally from the sampled $56,720 aggregate.
const amounts = daily.map(row => Math.round(row.reduce((a,b)=>a+b,0) * 56720 / 53514));
amounts[amounts.length - 1] += 56720 - amounts.reduce((a,b)=>a+b,0);

export function MeteringChartDemo({ preview = false }: { preview?: boolean } = {}) {
  const {frame,controls} = useReplay(preview ? 0 : 20, 1250);
  const progress = preview ? 1 : frame / 20;
  return <div inert={preview || undefined} className={preview
    ? "relative w-full min-w-0 max-w-[520px] [&_*]:animate-none! [&_*]:transition-none!"
    : "relative w-full min-w-0 max-w-[520px]"}>
    <MeteringChart title="API 调用" live motion={preview ? "none" : undefined} days={daily.map((row,i)=>{
      const ratio = i === daily.length - 1 ? 0.22 + progress * 0.78 : 1;
      return {id:String(i),date:"9 月 "+(i+2)+" 日",volume:Math.round(amounts[i]*ratio),
        categories:services.map((label,j)=>{
          const figma = i===10 && j===3;
          return {label:figma ? "Figma" : label,icon:<ServiceIcon index={figma ? 5 : j}/>,events:Math.round(row[j]*ratio)};
        })};
    })}/>
    {!preview && <div className="absolute inset-x-0 top-full">{controls}</div>}
  </div>;
}

function FitMark({name}: {name:"meta"|"qwen"|"mistral"|"gemma"|"deepseek"}) {
  return <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
    {name==="meta" && <path stroke="#0467DF" strokeWidth="2.5" fill="none" d="M12 11C9 6 8 5 6 5 2 5-2 19 4 19 9 19 12 5 17 5 22 5 25 19 20 19 17 19 16 18 12 11Z"/>}
    {name==="qwen" && [0,120,240].map(a=><path key={a} transform={`rotate(${a} 12 12)`} fill="#6950ef" d="M3 9 7 2h5l-2 4h7l2 3H8l2 4H6Z"/>)}
    {name==="mistral" && <><path fill="#f44a18" d="M2 4h4v4h4v4h4V8h4V4h4v16h-4v-6h-4v4h-4v-4H6v6H2Z"/><path fill="#ffbd00" d="M1 17h6v4H1Zm16 0h6v4h-6Z"/></>}
    {name==="gemma" && <path fill="#3267FF" d="M12 1Q13 11 23 12Q13 13 12 23Q11 13 1 12Q11 11 12 1"/>}
    {name==="deepseek" && <path fill="#4d6bfe" fillRule="evenodd" d="M1 8Q7 3 16 11L17 5 19 8 23 6 20 11Q15 24 5 17Q1 14 1 8M3 9Q4 16 12 17Q7 9 3 9"/>}
  </svg>;
}

export function ModelFitDemo({preview=false}: {preview?:boolean} = {}) {
  return <div className="w-full min-w-0 max-w-[520px]">
    <ModelFit preview={preview} deviceIcon={<span className="size-5 bg-current" style={{mask:"url(/images/brands/apple.svg) center / contain no-repeat"}}/>} title="MacBook Pro M3 Max" total={36} available={28}
      quantizations={["Q4","Q5","Q8","F16"]} initialQuantization="Q4" models={[
        {id:"a",name:"Llama 3.1",parameters:"8B",contextWindow:"128K",icon:<FitMark name="meta"/>,requirements:{Q4:5.4,Q5:6.3,Q8:9.1,F16:16.6}},
        {id:"b",name:"Qwen 2.5",parameters:"14B",contextWindow:"128K",icon:<FitMark name="qwen"/>,requirements:{Q4:9,Q5:10.6,Q8:15.5,F16:28.6}},
        {id:"c",name:"Mistral Small 3",parameters:"24B",contextWindow:"32K",icon:<FitMark name="mistral"/>,requirements:{Q4:15,Q5:17.7,Q8:26.1,F16:48.6}},
        {id:"d",name:"Gemma 2",parameters:"27B",contextWindow:"8K",icon:<FitMark name="gemma"/>,requirements:{Q4:16.8,Q5:19.8,Q8:29.3,F16:54.6}},
        {id:"e",name:"DeepSeek R1",parameters:"32B",contextWindow:"128K",icon:<FitMark name="deepseek"/>,requirements:{Q4:19.8,Q5:23.4,Q8:34.6,F16:64.6}},
        {id:"f",name:"Llama 3.3",parameters:"70B",contextWindow:"128K",icon:<FitMark name="meta"/>,requirements:{Q4:42.6,Q5:50.5,Q8:75,F16:141}},
      ]}/>
    <p className="sr-only">示例估算，未检测本机。竖线表示可用内存，超出部分用浅红色显示。</p>
  </div>;
}

const files = [
  { name: "权重", part:"1/3", size: 1.6e9 }, { name: "权重", part:"2/3", size: 1.6e9 }, { name: "权重", part:"3/3", size: 1.5e9 },
  { name: "分词器", icon:<FileTextLinear size={16}/>, size: 7e6 }, { name: "模板", icon:<CodeLinear size={16}/>, size: 1600 }, { name: "许可证", icon:<DocumentTextLinear size={16}/>, size: 11300 },
];
export function ModelPullDemo({preview=false}: {preview?:boolean} = {}) {
  const [tick, seek] = useState(preview ? 2 : 0);
  const [failed, fail] = useState(false);
  const [ran, run] = useState(false);
  const [paused, pause] = useState(false);
  const stage: ModelPullProps["stage"] = failed ? "failed" : tick < 32 ? "pull" : tick < 46 ? "verify" : tick < 54 ? "load" : "ready";
  useEffect(() => {
    if (preview || failed || paused || stage === "ready") return;
    const timer = setInterval(() => seek(n => Math.min(54, n+1)), 250);
    return () => clearInterval(timer);
  }, [failed, paused, stage, preview]);
  const ready = stage === "ready";
  return <div className="w-full min-w-0 max-w-[520px]">
    <ModelPull icon={<FitMark name="qwen"/>} motion={preview || paused ? "none" : "auto"}
      verifiedLayers={Math.floor((tick-32)/2)} loadPercent={(tick-46)*12.5} title="Qwen 2.5 Coder 7B" stage={stage} bytesPerSecond={paused ? 0 : (410 + Math.round(25*Math.cos(tick)))*1e6}
      layers={files.map((file,i) => ({ ...file, id: String(i), received: i >= 3 ? file.size : Math.round(file.size * Math.min(1,[.439,.287,.249][i] + tick * .024)) }))}
      error="网络中断，已保留下载进度" onRetry={() => { fail(false); pause(false); }} onRun={() => run(true)} />
    {!preview && <div className="mt-2 flex flex-wrap justify-end gap-3 text-[13px] text-fg-grey-700">
      {ran && <span role="status">演示模型已启动</span>}
      {ready && <button type="button" className="cursor-pointer" onClick={() => { seek(0); run(false); pause(false); }}>重播</button>}
      {!ready && !failed && <>
        {stage === "pull" && <button type="button" className="cursor-pointer" onClick={() => fail(true)}>模拟中断</button>}
        <button type="button" className="cursor-pointer" onClick={() => pause(!paused)}>{paused ? "继续" : "暂停"}</button>
        <button type="button" className="cursor-pointer" onClick={() => { pause(true); seek(stage === "pull" ? 32 : stage === "verify" ? 46 : 54); }}>下一阶段</button>
      </>}
    </div>}
  </div>;
}

function RouterMark({id}:{id:string}) {
  return <svg width="16" height="16" viewBox="0 0 20 20" className="text-fg-black" aria-hidden="true">
    {id==="opus" && Array.from({length:13},(_,i)=><path key={i} transform={`rotate(${i*360/13} 10 10)`} d="M9 10 9 1 11 2 10 10Z" fill="#dc7754"/>)}
    {id==="gpt" && Array.from({length:6},(_,i)=><path key={i} transform={`rotate(${i*60} 10 10)`} d="M7 11V5a4 4 0 0 1 7 0l1 2" fill="none" stroke="currentColor" strokeWidth="1.3"/>)}
    {id==="flash" && <path d="M10 1Q11 9 19 10Q11 11 10 19Q9 11 1 10Q9 9 10 1" fill="#486bff"/>}
    {id==="grok" && <><path d="M9 10 18 2 11 12 9 11 2 18Z" fill="currentColor"/><path d="M4 14A7 7 0 0 1 14 4M16 6A7 7 0 0 1 6 16" stroke="currentColor" strokeWidth="1.7" fill="none"/></>}
  </svg>;
}

export function ModelRouterDemo({ preview=false }: {preview?:boolean} = {}) {
  const [version, setVersion] = useState(14);
  const [config, save] = useState("");
  const routes = [
    {id:"opus",name:"Claude Opus 5.5",price:.0126,p95:2160,icon:<RouterMark id="opus"/>},
    {id:"gpt",name:"GPT-5.5",price:.0048,p95:1340,icon:<RouterMark id="gpt"/>},
    {id:"flash",name:"Gemini 3 Flash",price:.0007,p95:640,icon:<RouterMark id="flash"/>},
    {id:"grok",name:"Grok 5 Fast",price:.0019,p95:1090,icon:<RouterMark id="grok"/>},
  ];
  const name = (id?:string)=>routes.find(route=>route.id===id)?.name;
  return <div inert={preview} className="w-full min-w-0 max-w-[480px]">
    <ModelRouter version={version} motion={preview?"none":"auto"} title="模型路由" environment="chat-prod" initialPolicy="balanced" initialSource="opus" initialFallback="gpt" routes={routes} policies={[
      {id:"cost",label:"成本",weights:{opus:6,gpt:21,flash:49,grok:24}},
      {id:"balanced",label:"均衡",weights:{opus:17,gpt:42,flash:27,grok:14}},
      {id:"quality",label:"质量",weights:{opus:58,gpt:30,flash:8,grok:4}},
    ]} onDeploy={async ({policy,source,fallback,fallbackEnabled})=>{
      await new Promise(resolve=>setTimeout(resolve,1500));
      setVersion(v=>v+1);
      save(({cost:"成本",balanced:"均衡",quality:"质量"}[policy])+" · "+(fallbackEnabled?name(source)+" → "+name(fallback):"回退已关闭"));
    }}/>
    <p className={config?"mt-2 text-[13px] text-fg-grey-600":"sr-only"}>仅模拟部署，价格为示例。{config && "上次部署为 "+config}</p>
  </div>;
}
