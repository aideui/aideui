import assert from "node:assert/strict";
import { act } from "react";
import { AgentSteering } from "../src/components/ui/agent/agent-steering";
import { click, press, setup, type } from "./helpers/dom";
import { test } from "./helpers/test";

test("steering identifies individual pending notes, returns focus and reports draft changes", async t => {
  const env = setup();
  t.after(env.cleanup);
  const calls:string[] = [];
  const queue = [{id:"syntax",text:"使用旧版语法"},{id:"view",text:"保留旧视图"}];
  await act(async () => env.root.render(<AgentSteering motion="none" current={0} steps={[{id:"a",label:"拆分"},{id:"b",label:"预演"}]}
    queue={queue} elapsedMs={137000} paused={false} onPauseChange={()=>{}} onQueue={text=>calls.push("queue:"+text)}
    onDraftChange={draft=>calls.push("draft:"+draft)} onRemove={id=>calls.push("remove:"+id)} onInterrupt={(_,id)=>calls.push("now:"+id)}/>));
  const field = document.querySelector("textarea")!;
  assert.match(document.querySelector("header")!.textContent!,/2 分 17 秒/);
  assert.equal(document.querySelector(".forge-text-shimmer"), null);
  await click(document.querySelector('[aria-label="立即应用 · 保留旧视图"]')!);
  assert.equal(document.activeElement,field);
  await click(document.querySelector('[aria-label="移除 · 使用旧版语法"]')!);
  await type(field,"要求");
  await press(field,"Enter");
  assert.deepEqual(calls,["now:view","remove:syntax","draft:要求","queue:要求","draft:"]);
});

test("steering ignores composition confirmation and key repeat, then applies a paused Ctrl+Enter once", async t => {
  const env = setup();
  t.after(env.cleanup);
  const calls: string[] = [];
  const render = (current:number) => act(async () => env.root.render(
    <AgentSteering current={current} paused motion="none" queue={[]} model="Opus 5.5"
      steps={[{id:"a",label:"读取迁移记录"},{id:"b",label:"预演"}]}
      onQueue={value => calls.push("queue:"+value)} onInterrupt={value => calls.push("now:"+value)}
      onPauseChange={()=>{}} onRemove={()=>{}} />
  ));
  await render(0);
  const field = document.querySelector("textarea")!;
  await type(field,"  保留旧视图  ");
  const enter = (options:KeyboardEventInit) => act(async () => {
    field.dispatchEvent(new window.KeyboardEvent("keydown",{key:"Enter",bubbles:true,...options}));
  });
  await enter({keyCode:229});
  await enter({repeat:true});
  assert.deepEqual(calls,[]);
  await enter({ctrlKey:true});
  assert.deepEqual(calls,["now:保留旧视图"]);
  assert.equal(field.value,"");
  assert.equal(document.querySelector("section")?.dataset.motion,"none");
  await render(1);
  await type(field,"只做预演");
  await press(field,"Enter");
  assert.deepEqual(calls,["now:保留旧视图","now:只做预演"]);
  await render(2);
  assert.equal(document.querySelector("textarea"),null);
  assert.equal(document.querySelector("section")?.dataset.status,"done");
});
