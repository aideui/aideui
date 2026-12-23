"use client";

import { AltArrowRightLinear, ArrowRightLinear, PauseLinear, PlayBoldDuotone, RefreshLinear } from "@aideui/core/icons";
import { useReplay } from "./_use-replay";
import { useEffect, useState } from "react";
import { PetriNet, RepoMap, RewindBranches, RootCauseTree, type CauseNode, type PetriStep } from "@aideui/core";

const initial = [
  { id:"api", label:"接口任务", tokens:1, column:0, row:0 },
  { id:"ui", label:"界面任务", tokens:1, column:0, row:1 },
  { id:"doc", label:"文档任务", tokens:1, column:0, row:2 },
  { id:"backend", label:"接口就绪", tokens:0, column:2, row:0 },
  { id:"frontend", label:"界面就绪", tokens:0, column:2, row:1 },
  { id:"draft", label:"文档草稿", tokens:0, column:2, row:2 },
  { id:"tested", label:"测试通过", tokens:0, column:4, row:.5 },
  { id:"approved", label:"文档批准", tokens:0, column:4, row:2 },
  { id:"done", label:"已发布", tokens:0, column:6, row:1.25 },
];
const tasks: PetriStep[] = [
  { id:"a", label:"构建接口", agent:"后端助手", column:1,row:0, inputs:["api"],outputs:["backend"] },
  { id:"b", label:"构建界面", agent:"前端助手", column:1,row:1, inputs:["ui"],outputs:["frontend"] },
  { id:"c", label:"撰写文档", agent:"文档助手", column:1,row:2, inputs:["doc"],outputs:["draft"] },
  { id:"d", label:"集成测试", agent:"测试助手", column:3,row:.5, inputs:["backend","frontend"],outputs:["tested"] },
  { id:"e", label:"审核文档", agent:"人工审核", column:3,row:2, inputs:["draft"],outputs:["approved"],human:true },
  { id:"f", label:"发布版本", agent:"发布助手", column:5,row:1.25, inputs:["tested","approved"],outputs:["done"] },
];
export function PetriNetDemo({preview=false}:{preview?:boolean}={}) {
  const [places, set] = useState(initial);
  const [steps, update] = useState(tasks);
  const [paused, pause] = useState(false);
  return <div inert={preview} className="w-full min-w-0 max-w-[756px]"><PetriNet title="发布 v2.4 · 模拟" steps={steps} places={places} paused={preview || paused} onPauseChange={pause} intervalMs={1700}
    onReset={() => { set(initial); update(tasks); pause(true); }}
    onFire={(step,next) => { set(next); update(prev => prev.map(s => s.id === step.id ? { ...s, fired:(s.fired ?? 0)+1 } : s)); }} /></div>;
}

export function useFrames(end: number, ms: number, onRestart?: () => void) {
  const [index, seek] = useState(0);
  const [paused, pause] = useState(false);
  const finished = index >= end;
  useEffect(() => {
    if (paused || finished) return;
    const handle = setInterval(() => seek(i => Math.min(i+1,end)), ms);
    return () => clearInterval(handle);
  }, [finished, paused, end, ms]);
  const controls = <div className="mt-2 flex justify-end gap-3 text-[13px] text-fg-grey-700">
    <button type="button" className="cursor-pointer" onClick={() => { if (finished) { onRestart?.(); seek(0); pause(false); } else pause(!paused); }}>{finished ? "重播" : paused ? "继续" : "暂停"}</button>
    {!finished && <><button type="button" className="cursor-pointer" onClick={() => { pause(true); seek(i => Math.min(end,i+1)); }}>下一步</button>
      <button type="button" className="cursor-pointer" onClick={() => seek(end)}>查看完整记录</button></>}
  </div>;
  return { index, controls, replayFrom: (n:number) => { seek(n); pause(false); } };
}

const files = [
  ["src/app/layout.tsx", 140], ["src/app/page.tsx", 220], ["src/app/login/page.tsx", 180],
  ["src/app/profile/page.tsx", 260], ["src/app/route.ts", 120],
  ["src/components/LoginForm.tsx", 231], ["src/components/Header.tsx", 150], ["src/components/Sidebar.tsx", 190],
  ["src/components/Avatar.tsx", 110], ["src/components/Dialog.tsx", 159], ["src/components/Toast.tsx", 105],
  ["src/lib/auth.ts", 244], ["src/lib/session.ts", 190], ["src/lib/api.ts", 210],
  ["src/lib/db.ts", 160], ["src/lib/utils.ts", 110],
  ["tests/auth.test.ts", 180], ["tests/session.test.ts", 120], ["tests/api.test.ts", 154],
  ["docs/auth.md", 130], ["docs/setup.md", 90], ["package.json", 110], ["README.md", 110],
] as const;
const paths = [[11,12,13,2,4,11,12,13],[9,6,5,1,3,4,7,10],[16,17,12,19,18,8,21,17]];
const priorEdits = [[11,12,13,2,4],[9,6,5,1,4,2],[16,17,12,19]];

export function RepoMapDemo({ preview = false }: { preview?: boolean } = {}) {
  const { frame: index, controls } = useReplay(preview ? 0 : paths[0].length - 1, 1800);
  const agents = ["认证助手","界面助手","测试助手"].map((name,i) => ({ name, id:String(i), path:files[paths[i][index]][0] }));
  return <div className="w-full min-w-0 max-w-[720px]"><RepoMap title="acme/web" branch="feat/token-refresh" agents={agents} files={files.map(([path, lines],i) => {
    const editors = agents.filter((_,j) => priorEdits[j].includes(i) || paths[j].slice(0,index+1).includes(i)).map(a => a.id);
    return { path, lines, editors, additions: editors.length*(i+5), deletions: editors.length*(i+2) };
  })} />{!preview && controls}</div>;
}

const rewindAttempts = [
  { id:"a",name:"尝试 1",start:0,checkpoints:[
    { id:"read",label:"读取表结构",at:5000,tokens:18000 },{ id:"plan",label:"计划",at:7000,tokens:12000 },
    { id:"write",label:"改写",at:10000,tokens:24000 },{ id:"fail",label:"失败",at:14000,tokens:18000 }] },
  { id:"b",name:"尝试 2",start:15000,from:{ attempt:"a",checkpoint:"plan" },checkpoints:[
    { id:"split",label:"拆分",at:18000,tokens:18000 },{ id:"retry",label:"重试",at:22000,tokens:30000 }] },
  { id:"c",name:"尝试 3",start:24000,from:{ attempt:"b",checkpoint:"split" },checkpoints:[
    { id:"fix",label:"修复",at:28000,tokens:24000 },{ id:"pass",label:"通过",at:33000,tokens:12000 }] },
];
const rewindDuration = 33000;

export function RewindBranchesDemo({ preview = false }: { preview?: boolean } = {}) {
  const [now, seek] = useState(0);
  const [paused, pause] = useState<boolean>();
  const [reduced, reduce] = useState(true);
  const finished = now >= rewindDuration;
  const held = paused ?? reduced;
  useEffect(() => {
    if (preview) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => reduce(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [preview]);
  useEffect(() => {
    if (preview || held || finished) return;
    const timer = setInterval(() => seek(ms => Math.min(rewindDuration, ms + 100)), 100);
    return () => clearInterval(timer);
  }, [preview, held, finished]);
  const action = finished ? "重播" : held ? "继续" : "暂停";
  const Icon = finished ? RefreshLinear : held ? PlayBoldDuotone : PauseLinear;
  const button = "grid size-[26px] cursor-pointer place-items-center rounded-[7px] text-fg-grey-700 hover:bg-fg-grey-100 hover:text-fg-black motion-safe:transition-colors motion-safe:duration-[140ms]";
  const controls = <div className="flex items-center">
    <button type="button" aria-label={action} title={action} className={button} onClick={() => {
      if (finished) { seek(0); pause(false); } else pause(!held);
    }}><Icon size={14} /></button>
    {!finished && <>
      <button type="button" aria-label="下一步" title="下一步" className={button} onClick={() => {
        pause(true);
        seek(rewindAttempts.flatMap(a => a.checkpoints).find(c => c.at > now)?.at ?? rewindDuration);
      }}><AltArrowRightLinear size={14} /></button>
      <button type="button" aria-label="查看完整记录" title="查看完整记录" className={button} onClick={() => seek(rewindDuration)}><ArrowRightLinear size={14} /></button>
    </>}
  </div>;
  return <div inert={preview} className="w-full min-w-0 max-w-[772px]">
    <RewindBranches className={held ? "[&_i]:[animation-play-state:paused]" : undefined} controls={preview ? undefined : controls}
      title="迁移计费服务" now={preview ? rewindDuration : now} duration={rewindDuration} capacity={200000} attempts={rewindAttempts} />
  </div>;
}

export function RootCauseTreeDemo({ preview = false }: { preview?: boolean } = {}) {
  const [fix,setFix] = useState<string>();
  const [round, reset] = useState(0);
  const restart = () => { setFix(undefined); reset(n=>n+1); };
  const { index: frame, controls, replayFrom } = useFrames(preview ? 0 : 5,1900,restart);
  const index = preview ? 3 : frame;
  const status = (n: number, confirmed = false): CauseNode["state"] => index < n ? "pending" : index === n ? "checking" : confirmed ? "confirmed" : "excluded";
  return <div className={preview ? "w-full min-w-0 max-w-[680px] [&_*]:animate-none" : "w-full min-w-0 max-w-[680px]"}><RootCauseTree key={round} follow title="根因分析"
    onRetry={node=>{restart();replayFrom(({api:0,data:1,coupon:2,sent:3,drop:4} as Record<string,number>)[node.id] ?? 0);}}
    onFix={node=>setFix(node.label)}
    root={{
    id:"failure",label:"订单金额异常",source:"checkout.test.ts",files:["tests/checkout.test.ts"],detail:"4 / 12",state:"failure",operator:"OR",evidence:"12 个用例中有 4 个折扣金额不符。",
    children:[
      { id:"coupon",label:"优惠券失效",detail:"3:37",source:"coupon.ts",files:["app/checkout/coupon.ts","app/cart/total.ts"],state:index >= 5 ? "confirmed" : index >= 2 ? "checking" : "pending",operator:"AND",
        evidence:"请求和购物车之间的折扣字段不一致。",children:[
          { id:"sent",label:"传入旧字段",detail:"3:25",source:"payload.ts",files:["app/checkout/payload.ts"],diff:{before:"amount: coupon.value",after:"discount: coupon.value"},state:status(3,true),evidence:"请求仍以 amount 传入折扣金额。" },
          { id:"drop",label:"购物车丢弃",detail:"3:33",source:"cart.ts",files:["app/cart/cart.ts","app/cart/total.ts"],diff:{before:"total = subtotal",after:"total = subtotal - discount"},state:status(4,true),evidence:"购物车只读取 discount，旧字段被忽略。" },
        ] },
      { id:"api",label:"支付异常",detail:"2:57",source:"gateway.log",state:status(0),evidence:"测试未调用支付网关。" },
      { id:"data",label:"价格过期",detail:"3:09",source:"prices.json",state:status(1),evidence:"样本价格与当前基准一致。" },
    ],
  }} />
    {index===5 && fix && <div role="status" className="mt-2 rounded-lg bg-fg-grey-50 p-3 text-sm">
      <p>{fix} · 修复建议</p>
      <p>统一使用 discount 字段，重新运行 12 个结算用例。仅本地演示，未修改代码。</p>
      <button type="button" className="mt-1 cursor-pointer underline" onClick={()=>setFix(undefined)}>关闭建议</button>
    </div>}
    {!preview && controls}</div>;
}
