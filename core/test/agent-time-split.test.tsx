import assert from "node:assert/strict";
import { act } from "react";
import { AgentTimeSplit } from "../src/components/ui/agent/agent-time-split";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

const minutes = {working:1545, tools:405, waiting:659, idle:219};

test("time split keeps the four durations, link, and keyboard selection accessible", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async()=>env.root.render(<AgentTimeSplit title="客服助手" motion="none" minutes={minutes} href="/detail"/>));
  assert.match(document.body.textContent!,/47时 08分/);
  assert.equal(document.querySelector("a")?.getAttribute("href"),"/detail");
  const buttons=document.querySelectorAll("button");
  assert.equal(buttons.length,4);
  assert.match(buttons[1].textContent!,/工具调用6时 45分14%/);
  await click(buttons[1]);
  assert.equal(buttons[1].getAttribute("aria-pressed"),"true");
  await press(buttons[1],"ArrowLeft");
  assert.equal(document.activeElement,buttons[0]);
  await press(buttons[0],"ArrowLeft");
  assert.equal(document.activeElement,buttons[3]);
  await press(buttons[3],"Escape");
  assert.equal(document.querySelector("[aria-pressed=true]"),null);
  await click(buttons[0]);
  await click(buttons[0]);
  assert.equal(document.querySelector("[aria-pressed=true]"),null);
});

test("time split staggers only on entry, disables motion and cleans up the live shine", async t => {
  const env = setup();
  t.after(env.cleanup);
  const calls:KeyframeAnimationOptions[]=[];
  let stopped=0;
  Object.defineProperty(window.HTMLElement.prototype,"animate",{configurable:true,value:(_:unknown, options:KeyframeAnimationOptions)=>{
    calls.push(options);
    return {cancel(){stopped++;}};
  }});
  t.after(()=>{Reflect.deleteProperty(window.HTMLElement.prototype,"animate");});
  const render=(motion:"auto"|"none",live:boolean)=>act(async()=>env.root.render(
    <AgentTimeSplit title="客服助手" motion={motion} live={live} minutes={minutes}/>
  ));
  await render("auto",false);
  assert.equal(calls.length,60);
  assert.equal(calls[59].delay,531);
  assert.equal(calls[59].duration,420);
  await render("auto",true);
  assert.equal(calls.length,61);
  assert.equal(calls[60].duration,1300);
  await render("none",true);
  assert.equal(stopped,61);
  assert.equal(calls.length,61);
});

test("time split presents the four sampled shares and moves to either end without locking a choice", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async()=>env.root.render(<AgentTimeSplit title="客服助手 · 本周" motion="none"
    minutes={{working:1510, tools:396, waiting:653, idle:219}}/>));
  const list = document.querySelector("ul")!;
  assert.equal(list.getAttribute("aria-label"),"客服助手 · 本周，46时 18分");
  const buttons = [...list.querySelectorAll("button")];
  assert.deepEqual(buttons.map(item=>item.getAttribute("aria-label")),[
    "工作，25时 10分，54%","工具调用，6时 36分，14%","等你确认，10时 53分，24%","空闲，3时 39分，8%",
  ]);
  assert.deepEqual(["working","tools","waiting","idle"].map(id=>document.querySelectorAll("[data-activity="+id+"]").length),[33,8,14,5]);
  await press(buttons[1],"End");
  assert.equal(document.activeElement,buttons[3]);
  await press(buttons[3],"Home");
  assert.equal(document.activeElement,buttons[0]);
  assert.equal(list.querySelector("[aria-pressed=true]"),null);
});
