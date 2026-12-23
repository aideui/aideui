import assert from "node:assert/strict";
import { act } from "react";
import { MemoryGraph } from "../src/components/ui/agent/memory-graph";
import { MemoryPanel, type MemoryItem } from "../src/components/ui/agent/memory-panel";
import { ProjectTaskCard } from "../src/components/ui/agent/project-task-card";
import { click, setup, type, press } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (name: string) => [...document.querySelectorAll("button")].find(el => el.textContent === name || el.getAttribute("aria-label") === name)!;

test("memory graph directs sources to the agent and selects a single tool", async () => {
  const env = setup();
  try {
    const calls: string[] = [];
    const tools = ["a","b"].map(id => ({ id, name: id, access: "read", activity: "search", time: "now" }));
    await act(async () => env.root.render(<MemoryGraph agent="agent" activeTool="a" onSelectTool={id => calls.push(id)} tools={tools}
      memories={[{ id:"a", fact:"short", source:"chat", context:"reply" }]} />));
    assert.equal(document.querySelectorAll("path[pathLength]").length, 3);
    assert.equal(document.querySelectorAll("button[aria-pressed=true]").length, 1);
    await click(document.querySelector("button[aria-pressed=false]")!);
    assert.deepEqual(calls, ["b"]);
    assert.match(document.querySelector("[role=dialog]")!.textContent!, /read.*search/);
  } finally { await env.cleanup(); }
});

test("memory graph keeps the recalled node visible to assistive tech and drops disabled links", async () => {
  const env = setup();
  try {
    const memories = ["first", "second"].map(id => ({ id, fact:id, context:"reply", source:"chat" }));
    const draw = (disabledMemories:string[]) => act(async () => env.root.render(
      <MemoryGraph agent="assistant" tools={[]} memories={memories} activeMemory="first" disabledMemories={disabledMemories} />
    ));
    await draw([]);
    assert.equal(document.querySelector("[aria-current=true] strong")?.textContent, "first");
    assert.equal(document.querySelector("[data-flow]")?.getAttribute("data-flow"), "-20");
    assert.equal(document.querySelectorAll("[data-pixel]").length, 9);
    await draw(["first"]);
    assert.equal(document.querySelectorAll("path[pathLength]").length, 1);
    assert.equal(document.querySelector("[aria-current=true]"), null);
    assert.equal(document.querySelector("[data-flow]"), null);
  } finally { await env.cleanup(); }
});

test("undo forget restores original order without reverting a subsequent pause", async () => {
  const env = setup();
  try {
    let items: MemoryItem[] = ["a","b","c"].map(id => ({id, text:id, source:"manual", category:"group"}));
    const render = () => act(async () => env.root.render(<MemoryPanel enabled items={items} onChange={next => { items = next; }} onEnabledChange={() => undefined} />));
    await render();
    await click(button("忘记 b"));
    assert.deepEqual(items.map(item => item.id), ["a","c"]);
    await render();
    await click(button("暂停 c"));
    await render();
    await click(button("撤销忘记"));
    assert.deepEqual(items.map(item => item.id), ["a","b","c"]);
    assert.ok(items[2].paused);
  } finally { await env.cleanup(); }
});

test("project members filter tasks, link ring segments and emit scoped toggles", async () => {
  const env = setup();
  try {
    const calls: string[] = [];
    const tasks = ["Lee","Sam","Lee"].map((member, i) => ({id:String(i), member, title: "task" + i, done:i === 0}));
    await act(async () => env.root.render(<ProjectTaskCard title="Project" due="Mon" tasks={tasks} status="running"
      onStatusChange={s => calls.push(s)} onToggle={id => calls.push(id)} />));
    assert.equal(document.querySelectorAll("circle[pathLength]").length, 3);
    assert.equal(document.querySelectorAll("li").length, 0);
    await click(button("筛选 Sam"));
    assert.equal(document.querySelectorAll("li").length, 1);
    await click(document.querySelector("input")!);
    assert.deepEqual(calls, ["1"]);
    await click(button("筛选 Sam"));
    assert.equal(document.querySelectorAll("li").length, 3);
  } finally { await env.cleanup(); }
});

test("memory search crosses categories and Escape restores the list", async () => {
  const env = setup();
  try {
    const items = ["偏好","工作"].map((category,index)=>({id:String(index),category,text:"记录"+index,source:"来源"+index,paused:index===0}));
    await act(async () => env.root.render(<MemoryPanel enabled items={items} onChange={()=>{}} onEnabledChange={()=>{}}/>));
    assert.match(document.querySelector("footer")!.textContent!,/2 条记忆 · 1 条暂停/);
    await click(button("偏好 1"));
    await click(button("搜索记忆"));
    const search = document.querySelector<HTMLInputElement>("input[type=search]")!;
    await type(search,"来源1");
    assert.match(document.querySelector("li")!.textContent!,/记录1/);
    await press(search,"Escape");
    assert.equal(document.querySelectorAll("li").length,2);
  } finally { await env.cleanup(); }
});

test("project review is explicit and Escape returns from the status choices to the card",async()=>{
  const env=setup();
  try {
    const calls:string[]=[];
    await act(async()=>env.root.render(<ProjectTaskCard title="Project" due="Mon" tasks={[]} status="running"
      onStatusChange={s=>calls.push(s)} onToggle={()=>{}}/>));
    const trigger=button("项目状态 · 进行中");
    await click(trigger);
    await press(button("审核中"),"Escape");
    assert.equal(document.activeElement,trigger);
    assert.equal(trigger.getAttribute("aria-expanded"),"false");
    assert.deepEqual(calls,[]);
    await click(trigger);
    await click(button("审核中"));
    assert.deepEqual(calls,["review"]);
    await press(trigger,"Escape");
    assert.equal(button("Project").getAttribute("aria-expanded"),"false");
    assert.equal(document.activeElement,button("Project"));
  } finally {await env.cleanup();}
});

test("memory trail runs from tool to recalled fact and stays still inside a preview", async () => {
  const env = setup();
  try {
    const timings: number[] = [];
    Object.assign(window.SVGElement.prototype, { getTotalLength: () => 100 });
    Object.assign(window.Element.prototype, {
      animate(_frames: Keyframe[], options: KeyframeAnimationOptions) {
        timings.push(Number(options.duration));
        return { cancel() {} };
      },
    });
    const draw = (activeTool?: string, inert = false) => act(async () => env.root.render(
      <div inert={inert}><MemoryGraph agent="assistant" activeTool={activeTool} activeMemory="answer"
        tools={[{id:"docs", name:"Docs", access:"read", activity:"search", time:"now"}]}
        memories={[{id:"answer",fact:"short",source:"chat",context:"reply"}]} /></div>
    ));
    await draw("docs");
    const trail = () => [...document.querySelectorAll("[data-memory-trail] path")];
    assert.equal(trail().length, 8);
    assert.equal(trail()[0].getAttribute("stroke-dasharray"), "44 188");
    assert.equal(trail()[7].getAttribute("stroke-dasharray"), "5.5 188");
    assert.equal(timings.filter(ms=>ms===540).length, 8);
    assert.equal(timings.includes(950), false);
    await draw();
    assert.match(trail()[0].getAttribute("d")!, /^M546 .*L268 .*H214$/);
    assert.equal(timings.filter(ms=>ms===950).length, 3);
    timings.length = 0;
    await draw("docs",true);
    assert.deepEqual(timings, []);
  } finally { await env.cleanup(); }
});

test("memory editor reuses a category, accepts custom labels and announces the forgotten item", async () => {
  const env = setup();
  try {
    let items: MemoryItem[] = [{id:"one",text:"第一条",category:"工作",source:"对话"}];
    const render = () => act(async () => env.root.render(<MemoryPanel enabled items={items}
      onChange={next=>{items=next;}} onEnabledChange={()=>undefined}
      onAdd={(text,category)=>{items=[{id:"two",text,category,source:"手动"},...items];}}/>));
    await render();
    await click(button("新增记忆"));
    assert.ok(button("保存").disabled);
    const category = document.querySelector<HTMLInputElement>('input[aria-label="分类"]')!;
    await type(category,"自定义");
    await click(button("工作"));
    assert.equal(category.value,"工作");
    await type(category,"项目");
    await type(document.querySelector("textarea")!,"第二条");
    await click(button("保存"));
    await render();
    assert.equal(items[0].category,"项目");
    await click(button("忘记 第二条"));
    await render();
    assert.match(document.querySelector("footer")!.textContent!,/已忘记「第二条」/);
    await click(button("撤销忘记"));
    await render();
    assert.equal(document.activeElement,button("编辑 第二条"));
  } finally { await env.cleanup(); }
});

test("project preview starts expanded and Escape returns focus without changing tasks", async () => {
  const env = setup();
  try {
    const calls: string[] = [];
    await act(async () => env.root.render(<ProjectTaskCard defaultExpanded title="引导流程" due="周一" status="running"
      tasks={[{id:"first",member:"林晓",title:"欢迎页",done:true}]}
      onStatusChange={s=>calls.push(s)} onToggle={id=>calls.push(id)}/>));
    const title = button("引导流程");
    assert.equal(title.getAttribute("aria-expanded"), "true");
    const checkbox = document.querySelector("input")!;
    assert.equal(checkbox.checked, true);
    await press(checkbox,"Escape");
    assert.equal(title.getAttribute("aria-expanded"), "false");
    assert.equal(document.activeElement,title);
    assert.deepEqual(calls,[]);
  } finally { await env.cleanup(); }
});

test("memory graph moves focus independently in each group and clears stale learning status", async () => {
  const env = setup();
  try {
    const memories = ["first", "second"].map(id => ({ id, fact:id, context:"reply", source:"chat" }));
    const tools = ["one", "two"].map(id => ({id,name:id,access:"read",activity:"query",time:"now"}));
    const draw = (disabledMemories:string[]) => act(async () => env.root.render(
      <MemoryGraph agent="assistant" memories={memories} tools={tools} activeMemory="first" disabledMemories={disabledMemories}/>
    ));
    await draw([]);
    const rows = [...document.querySelectorAll<HTMLButtonElement>("li > button")];
    assert.deepEqual(rows.map(row=>row.tabIndex), [0,-1,0,-1]);
    await press(rows[0],"ArrowDown");
    assert.equal(document.activeElement,rows[1]);
    await press(rows[2],"End");
    assert.deepEqual(rows.map(row=>row.tabIndex), [-1,0,-1,0]);
    await press(rows[3],"ArrowDown");
    assert.equal(document.activeElement,rows[2]);
    const agent = document.querySelector('[data-link-node="agent"]')!;
    assert.match(agent.getAttribute("aria-label")!,/学习中/);
    await draw(["first"]);
    assert.match(agent.getAttribute("aria-label")!,/空闲/);
    await click(rows[0]);
    assert.equal(rows[0].getAttribute("aria-expanded"),"true");
    assert.ok(document.querySelector('[role="dialog"]'));
  } finally { await env.cleanup(); }
});
