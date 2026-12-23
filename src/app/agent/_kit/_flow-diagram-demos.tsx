"use client";

import { ChatRoundLineLinear, CodeLinear, DocumentTextLinear, FolderOpenLinear, LetterLinear, StarsLinear, UserLinear } from "@aideui/core/icons";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AgentSequence, AgentStateMachine, AgentTiming, type AgentStateNode, type SequenceMessage, type TimingLane } from "@aideui/core";

function usePlayhead(max: number, initial: number) {
  const [frame, tick] = useState(initial);
  const [paused, pause] = useState(false);
  const done = frame >= max;
  useEffect(() => {
    if (paused || done) return;
    const timer = setInterval(() => tick(v => Math.min(max, v + 1)), 1100);
    return () => clearInterval(timer);
  }, [paused, done, max]);
  const controls = <div className="mt-2 flex justify-end gap-3 text-xs">
    <button type="button" className="cursor-pointer text-fg-black" onClick={() => {
      if (done) { tick(1); pause(false); } else pause(!paused);
    }}>{done ? "重播" : paused ? "继续" : "暂停"}</button>
    {!done && <button type="button" className="cursor-pointer text-fg-black" onClick={() => tick(max)}>查看完整记录</button>}
  </div>;
  return { frame, controls };
}

const messages: SequenceMessage[] = [
  { id:"a", from:"user", to:"lead", label:"修复结算崩溃", at:0, detail:"空购物车进入结算时崩溃。" },
  { id:"b", from:"lead", to:"lead", label:"计划：定位、修补、预览", at:2000, duration:600 },
  { id:"c", from:"lead", to:"research", label:"定位原因", at:3000, frame:"parallel" },
  { id:"d", from:"lead", to:"dev", label:"准备分支", at:3000, frame:"parallel" },
  { id:"e", from:"research", to:"git", label:'搜索 "emptyCart"', at:5000, frame:"parallel" },
  { id:"f", from:"git", to:"research", label:"3 个匹配", at:6000, frame:"parallel", reply:true, duration:1000 },
  { id:"branch", from:"dev", to:"lead", label:"修复分支就绪", at:8000, frame:"parallel", reply:true },
  { id:"g", from:"research", to:"lead", label:"cart.ts:42 总额为空", at:11000, frame:"parallel", reply:true, detail:"结算前应检查商品列表是否为空。" },
  { id:"patch", from:"lead", to:"dev", label:"增加空值检查", at:12000 },
  { id:"preview", from:"dev", to:"deploy", label:"部署预览", at:31000, frame:"retry" },
  { id:"h", from:"deploy", to:"dev", label:"构建失败", at:49000, failed:true, reply:true, frame:"retry", duration:18000, detail:"cart.test.ts:14 — 预期为 0，实际为 undefined" },
  { id:"i", from:"dev", to:"deploy", label:"修正后重新预览", at:52000, frame:"retry" },
  { id:"ready", from:"deploy", to:"dev", label:"预览就绪", at:68000, reply:true, frame:"retry", duration:16000 },
  { id:"j", from:"dev", to:"lead", label:"已创建 PR #482", detail:"构建和回归检查均已通过。", at:70000, reply:true },
  { id:"k", from:"lead", to:"user", label:"修复完成，PR #482 可合并", at:72000, reply:true },
];
function SequenceExample({frame, preview = false}: {frame:number; preview?:boolean}) {
  return <AgentSequence motion={preview ? "none" : "auto"} title="修复结算崩溃" messages={messages.slice(0,frame)} participants={[
    { id:"user", name:"你", detail:"提交结算故障。" },
    { id:"lead", name:"主管", model:"Opus", detail:"协调调研与修复。" },
    { id:"research", name:"调研", model:"Gemini", detail:"搜索相关调用。" },
    { id:"dev", name:"开发", model:"Codex", detail:"编写补丁，部署预览并创建合并请求。" },
    { id:"git", name:"GitHub", icon:<CodeLinear size={16}/>, detail:"检索文件、运行检查。" },
    { id:"deploy", name:"Vercel", icon:<svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M8 2 15 14H1Z"/></svg>, detail:"部署预览并反馈构建结果。" },
  ]} />;
}
export function AgentSequencePreview() {
  return <div inert className="w-[760px]"><SequenceExample frame={messages.length} preview /></div>;
}
const sequenceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)");
function subscribeSequenceMotion(update: () => void) {
  const query = sequenceMotion();
  query?.addEventListener("change",update);
  return () => query?.removeEventListener("change",update);
}
export function AgentSequenceDemo() {
  const reduced = useSyncExternalStore(subscribeSequenceMotion, () => sequenceMotion()?.matches ?? false, () => true);
  return <SequencePlayback key={String(reduced)} initial={reduced ? messages.length : 1} />;
}
function SequencePlayback({ initial }: {initial:number}) {
  const { frame, controls } = usePlayhead(messages.length, initial);
  return <div className="flex w-full min-w-0 max-w-[760px] flex-col justify-between sm:min-h-[700px]">
    <SequenceExample frame={frame} /><div className="sm:-mb-6 [&_button]:rounded [&_button]:tracking-[0.04em] [&_button]:hover:underline">{controls}</div>
  </div>;
}

const toolIcons = {
  文档: <DocumentTextLinear className="size-3 text-fg-violet-500"/>, 代码库: <CodeLinear className="size-3"/>,
  笔记: <FolderOpenLinear className="size-3"/>, 聊天: <ChatRoundLineLinear className="size-3 text-fg-green-700"/>,
  消息: <LetterLinear className="size-3 text-fg-blue-600"/>, 助手: <StarsLinear className="size-3 text-fg-red-400"/>, 工单: <UserLinear className="size-3 text-fg-violet-500"/>,
};
const states:AgentStateNode[] = [
  { id:"plan", label:"制定计划", column:0, row:0, visits:4, duration:6000, tools:["文档","代码库"],detail:"根据任务要求和已有结果，确定下一步操作。" },
  { id:"memory",label:"回忆上下文",column:0,row:1,visits:1,duration:3000,tool:"笔记" },
  { id:"tool",label:"调用工具",column:1,row:0,visits:1,duration:4000,tools:["代码库","笔记","聊天"] },
  { id:"wait",label:"等待审批",column:1,row:1,visits:1,duration:41000,waiting:true,tool:"消息",detail:"是否允许写入演示分支？" },
  { id:"delegate",label:"委派任务",column:1,row:2,visits:1,duration:38000,tools:["助手","代码库"] },
  { id:"check",label:"检查结果",column:2,row:0,visits:3,duration:7000,tools:["代码库","笔记"] },
  { id:"test",label:"运行测试",column:2,row:1,visits:2,duration:26000,tool:"代码库" },
  { id:"fix",label:"修复错误",column:2,row:2,visits:1,duration:9000,failed:true,tools:["代码库","工单"],detail:"回归测试失败，修复后重新运行。" },
  { id:"answer",label:"撰写答复",column:3,row:0,visits:1,duration:12000,tools:["代码库","聊天"] },
  { id:"done",label:"完成",column:3,row:1,visits:0,duration:0 },
];
const edges = [
  ["plan","memory","查阅上下文"],["memory","plan","找到笔记"],["plan","tool","需要数据"],["tool","tool","超时重试"],
  ["tool","check","收到结果"],["check","plan","补充计划"],["plan","wait","需要审批"],["wait","tool","批准后执行"],
  ["plan","delegate","拆分任务"],["delegate","check","收到调研报告"],["check","test","代码变更"],["test","fix","测试失败"],
  ["fix","test","修复后复测"],["test","answer","测试通过"],["check","answer","直接回复"],["answer","done","发送答复"],
];
const before = [0,1,2,4,5,8,9,5,6];
const after = [7,3,4,10,11,12,13,15];

export function AgentStateMachinePreview() {
  return <div inert className="w-[804px]"><StateMachineExample preview/></div>;
}

export function AgentStateMachineDemo() {
  return <StateMachineExample/>;
}

function StateMachineExample({preview=false}:{preview?:boolean}) {
  const [position,set] = useState(preview ? 6 : 5);
  const [inspecting,inspect] = useState(false);
  const [halted,halt] = useState(false);
  const [paused,pause] = useState(false);
  useEffect(()=>{
    if(preview)return;
    const media=window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const sync=()=>{if(media?.matches)pause(true);};
    sync();
    media?.addEventListener("change",sync);
    return ()=>media?.removeEventListener("change",sync);
  },[preview]);
  const waiting=position===before.length;
  const done=position===before.length+after.length;
  useEffect(()=>{
    if(preview || inspecting || halted || paused || waiting)return;
    const timer=setTimeout(()=>set(v=>done ? 0 : v+1),done ? 5000 : [0,6,16].includes(position) ? 3000 : 2000);
    return ()=>clearTimeout(timer);
  },[position,halted,paused,done,waiting,preview,inspecting]);
  const path=[...before,...after].slice(0,position);
  const last=path[path.length-1];
  const current=edges[last]?.[1] ?? "plan";
  const visited=["plan",...path.map(i=>edges[i][1])];
  return <div className="relative w-full min-w-0">
    <AgentStateMachine toolIcons={toolIcons} title="Atlas" motion={preview ? "none" : "auto"} onInspectChange={inspect} model="Claude Opus 5.5" current={current} lastTransition={last===undefined ? undefined : String(last)}
      outcome={done ? "done" : halted ? "halted" : undefined}
      onDecision={(_,ok)=>{if(ok){set(before.length+1);pause(false);}else halt(true);}}
      states={states.map(s=>{
        const visits=visited.filter(id=>id===s.id).length;
        const duration=s.id==="plan" ? [0,2,3,5,6][visits]*1000 :
          s.id==="check" ? [0,2,5,7][visits]*1000 : visits*(s.duration/Math.max(1,s.visits));
        return {...s,visits,duration};
      })}
      transitions={edges.map(([from,to,detail],i)=>({id:String(i),from,to,detail,count:path.filter(n=>n===i).length}))}/>
    {!preview && <div className="mt-3 flex justify-end gap-3 text-xs tracking-[0.04em] [&_button]:cursor-pointer [&_button]:rounded [&_button:focus-visible]:outline-2 sm:absolute sm:right-0">
      {done || halted ? <button type="button" onClick={()=>{set(0);halt(false);pause(false);}}>重置演示</button> :
        waiting ? <span className="text-fg-grey-600">选择「等待审批」继续</span> : <>
          <button type="button" onClick={()=>pause(!paused)}>{paused ? "继续" : "暂停"}</button>
          <button type="button" onClick={()=>{set(position<before.length ? before.length : before.length+after.length);pause(false);}}>{position<before.length ? "跳至审批" : "查看结果"}</button>
        </>}
    </div>}
  </div>;
}

const lanes: TimingLane[] = [
  { id: "you", name: "你", person: true, intervals: [] },
  { id: "lead", name: "主管", intervals: [
    { id: "plan", start: 600, end: 4000, kind: "thinking", label: "规划修复" },
    { id: "find", start: 4000, end: 8000, kind: "tool", label: "search_code", detail: "查找购物车总额的计算入口。" },
    { id: "split", start: 9000, end: 10500, kind: "thinking", label: "拆分任务", detail: "分配开发、回归测试和独立评审。" },
    { id: "reviewing", start: 30500, end: 33000, kind: "thinking", label: "汇总测试结果" },
    { id: "confirm", start: 33500, end: 39500, kind: "waiting", label: "批准修复？", detail: "等待你确认合计金额与结算页一致。" },
    { id: "pr", start: 40000, end: 44000, kind: "tool", label: "open_pull_request", detail: "提交购物车舍入修复，创建合并请求 #482。" },
  ] },
  { id: "dev", name: "开发", intervals: [
    { id: "read", start: 9000, end: 11500, kind: "thinking", label: "阅读购物车代码" },
    { id: "file", start: 11500, end: 15000, kind: "tool", label: "read_file", detail: "打开 src/cart/cart.ts，定位金额计算逻辑。" },
    { id: "round", start: 15000, end: 17000, kind: "thinking", label: "定位舍入误差", detail: "每行单独舍入导致累积误差。" },
    { id: "edit", start: 17000, end: 22500, kind: "tool", label: "edit_file", detail: "汇总所有商品的金额后再统一舍入。" },
  ] },
  { id: "test", name: "测试", intervals: [
    { id: "run", start: 23500, end: 29000, kind: "tool", label: "run_tests", detail: "验证多件商品、折扣和空购物车的合计金额。" },
    { id: "report", start: 29000, end: 30000, kind: "thinking", label: "提交测试结果" },
  ] },
  { id: "review", name: "评审", intervals: [
    { id: "diff", start: 25000, end: 26500, kind: "thinking", label: "阅读变更" },
    { id: "review", start: 26500, end: 29500, kind: "tool", label: "review_diff", detail: "核对折扣前后的舍入顺序。" },
    { id: "notes", start: 29500, end: 31200, kind: "thinking", label: "撰写评审意见" },
  ] },
  { id: "docs", name: "文档", intervals: [
    { id: "notes", start: 40600, end: 41600, kind: "thinking", label: "梳理变更" },
    { id: "write", start: 41600, end: 43600, kind: "tool", label: "update_changelog", detail: "补充购物车的小数金额示例。" },
  ] },
];
const timingHandoffs = [
  { id: "a", from: "you", to: "lead", at: 200, label: "修复购物车总额" },
  { id: "b", from: "lead", to: "dev", at: 8600, label: "修正 cart.ts 的舍入逻辑" },
  { id: "c", from: "dev", to: "test", at: 23000, label: "运行购物车测试" },
  { id: "d", from: "dev", to: "review", at: 24600, label: "评审舍入修复" },
  { id: "results", from: "test", to: "lead", at: 30200, label: "48 项测试全部通过" },
  { id: "e", from: "review", to: "lead", at: 31500, label: "确认评审结果" },
  { id: "request", from: "lead", to: "you", at: 33200, label: "批准修复？" },
  { id: "approved", from: "you", to: "lead", at: 39600, label: "已批准" },
  { id: "f", from: "lead", to: "docs", at: 40200, label: "记录变更" },
  { id: "g", from: "docs", to: "lead", at: 43900, label: "更新变更日志" },
  { id: "ready", from: "lead", to: "you", at: 44400, label: "合并请求 #482 已就绪" },
];
const timingDuration = 46000;

function TimingExample({ now, still = false }: { now: number; still?: boolean }) {
  return <AgentTiming motion={still ? "none" : "auto"} title="修复购物车总额" lanes={lanes}
    duration={timingDuration} now={now} handoffs={timingHandoffs}/>;
}

export function AgentTimingPreview() {
  return <div inert className="w-[720px]"><TimingExample now={39000} still/></div>;
}

export function AgentTimingDemo() {
  const reduced = useSyncExternalStore(subscribeSequenceMotion, () => sequenceMotion()?.matches ?? false, () => true);
  return <TimingPlayback key={String(reduced)} reduced={reduced}/>;
}

function TimingPlayback({ reduced }: { reduced: boolean }) {
  const [now, seek] = useState(reduced ? timingDuration : 0);
  const [paused, pause] = useState(false);
  const done = now >= timingDuration;
  useEffect(() => {
    if (paused || done) return;
    const timer = window.setInterval(() => seek(prev => Math.min(timingDuration,prev+(reduced ? 1000 : 50))),reduced ? 1000 : 50);
    return () => window.clearInterval(timer);
  },[paused,done,reduced]);
  return <div className="relative w-full min-w-0 max-w-[720px]">
    <TimingExample now={now} still={paused || reduced}/>
    <div className="mt-2 flex justify-end gap-3 text-[13px] text-fg-grey-700 sm:absolute sm:right-0">
      <button type="button" className="min-h-7 rounded px-1 tracking-[0.04em] hover:bg-fg-grey-100" onClick={() => {
        if (done) { seek(0); pause(false); } else pause(!paused);
      }}>{done ? "重播" : paused ? "继续" : "暂停"}</button>
      {!done && <button type="button" className="min-h-7 rounded px-1 tracking-[0.04em] hover:bg-fg-grey-100" onClick={event => { (event.currentTarget.previousElementSibling as HTMLButtonElement)?.focus(); seek(timingDuration); }}>查看完整记录</button>}
    </div>
  </div>;
}
