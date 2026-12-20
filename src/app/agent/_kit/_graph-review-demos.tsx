"use client";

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
  { id:"a", label:"构建接口", agent:"后端", column:1,row:0, inputs:["api"],outputs:["backend"] },
  { id:"b", label:"构建界面", agent:"前端", column:1,row:1, inputs:["ui"],outputs:["frontend"] },
  { id:"c", label:"撰写文档", agent:"文档", column:1,row:2, inputs:["doc"],outputs:["draft"] },
  { id:"d", label:"集成测试", agent:"测试", column:3,row:.5, inputs:["backend","frontend"],outputs:["tested"] },
  { id:"e", label:"审核文档", agent:"人工", column:3,row:2, inputs:["draft"],outputs:["approved"],human:true },
  { id:"f", label:"发布版本", agent:"发布助手", column:5,row:1.25, inputs:["tested","approved"],outputs:["done"] },
];
export function PetriNetDemo() {
  const [places, set] = useState(initial);
  const [steps, update] = useState(tasks);
  const [paused, pause] = useState(false);
  return <PetriNet title="发布 v2.4 · 流程模拟" steps={steps} places={places} paused={paused} onPauseChange={pause} intervalMs={1700}
    onReset={() => { set(initial); update(tasks); pause(true); }}
    onFire={(step,next) => { set(next); update(prev => prev.map(s => s.id === step.id ? { ...s, fired:(s.fired ?? 0)+1 } : s)); }} />;
}

export function useFrames(end: number, ms: number) {
  const [index, seek] = useState(0);
  const [paused, pause] = useState(false);
  const finished = index >= end;
  useEffect(() => {
    if (paused || finished) return;
    const handle = setInterval(() => seek(i => Math.min(i+1,end)), ms);
    return () => clearInterval(handle);
  }, [finished, paused, end, ms]);
  const controls = <div className="mt-2 flex justify-end gap-3 text-xs text-fg-blue">
    <button type="button" className="cursor-pointer" onClick={() => { if (finished) { seek(0); pause(false); } else pause(!paused); }}>{finished ? "重播" : paused ? "继续" : "暂停"}</button>
    {!finished && <><button type="button" className="cursor-pointer" onClick={() => { pause(true); seek(i => Math.min(end,i+1)); }}>下一步</button>
      <button type="button" className="cursor-pointer" onClick={() => seek(end)}>查看完整记录</button></>}
  </div>;
  return { index, controls };
}

const files = ["app/layout.tsx","app/page.tsx","app/route.ts","ui/Dialog.tsx","ui/Header.tsx","ui/Login.tsx","lib/auth.ts","lib/session.ts","lib/db.ts","test/auth.test.ts","test/session.test.ts","docs/auth.md"];
const paths = [[6,7,8,2,7,6],[3,4,5,1,0,2],[9,10,7,11,9,10]];
export function RepoMapDemo() {
  const { index, controls } = useFrames(5,2200);
  const agents = ["认证","界面","测试"].map((name,i) => ({ name, id:String(i), path:files[paths[i][index]] }));
  return <div className="w-full min-w-0 max-w-3xl"><RepoMap title="acme/web · 登录改造" agents={agents} files={files.map((path,i) => {
    const editors = agents.filter((_,j) => paths[j].slice(0,index+1).includes(i)).map(a => a.id);
    return { path, lines: [140,220,121,190,150,260,240,199,180,180,150,130][i], editors, additions: editors.length*(i+5), deletions: editors.length*(i+2) };
  })} />{controls}</div>;
}

export function RewindBranchesDemo() {
  const { index, controls } = useFrames(18,800);
  return <div className="w-full min-w-0 max-w-3xl"><RewindBranches title="迁移计费服务" now={index*2000} duration={36000} capacity={32000} attempts={[
    { id:"a",name:"尝试 1",start:0,checkpoints:[
      { id:"read",label:"读接口",at:2000,tokens:3000 },{ id:"plan",label:"计划",at:6000,tokens:2000 },
      { id:"write",label:"改写",at:10000,tokens:4000 },{ id:"fail",label:"失败",at:14000,tokens:3000 }] },
    { id:"b",name:"尝试 2",start:16000,from:{ attempt:"a",checkpoint:"plan" },checkpoints:[
      { id:"split",label:"拆分",at:18000,tokens:3000 },{ id:"retry",label:"重试",at:22000,tokens:5000 }] },
    { id:"c",name:"尝试 3",start:26000,from:{ attempt:"b",checkpoint:"split" },checkpoints:[
      { id:"fix",label:"修复",at:28000,tokens:4000 },{ id:"pass",label:"通过",at:34000,tokens:2000 }] },
  ]} />{controls}</div>;
}

export function RootCauseTreeDemo() {
  const { index, controls } = useFrames(5,1900);
  const status = (n: number, confirmed = false): CauseNode["state"] => index < n ? "pending" : index === n ? "checking" : confirmed ? "confirmed" : "excluded";
  return <div className="w-full min-w-0 max-w-3xl"><RootCauseTree title="结算测试失败" root={{
    id:"failure",label:"订单金额异常",source:"checkout.test.ts",state:"failure",operator:"OR",evidence:"12 个用例中有 4 个折扣金额不符。",
    children:[
      { id:"coupon",label:"优惠券失效",source:"coupon.ts",state:index >= 5 ? "confirmed" : index >= 2 ? "checking" : "pending",operator:"AND",
        evidence:"请求和购物车之间的折扣字段不一致。",children:[
          { id:"sent",label:"传入旧字段",source:"payload.ts",state:status(3,true),evidence:"请求仍以 amount 传入折扣金额。" },
          { id:"drop",label:"购物车丢弃",source:"cart.ts",state:status(4,true),evidence:"购物车只读取 discount，旧字段被忽略。" },
        ] },
      { id:"api",label:"支付异常",source:"gateway.log",state:status(0),evidence:"测试未调用支付网关。" },
      { id:"data",label:"价格过期",source:"prices.json",state:status(1),evidence:"样本价格与当前基准一致。" },
    ],
  }} />{controls}</div>;
}
