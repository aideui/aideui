import assert from "node:assert/strict";
import { act } from "react";
import { AgentIssueStack } from "../src/components/ui/agent/agent-issue-stack";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("issue cycle puts next above and previous below, keeps change details scoped, and skips redundant Home", async t => {
  const env = setup();
  t.after(env.cleanup);
  const issues = ["登录","账单","升级"].map((title,i) => ({
    id:title,kind:title,title,description:"说明",priority:"中",users:78,agent:"助手",status:"处理中",time:"刚刚",
    pullRequest:{label:"#"+i,href:"/changes/"+i},diff:i===1 ? {added:214,removed:12} : undefined,
  }));
  const calls: string[] = [];
  await act(async () => env.root.render(<AgentIssueStack issues={issues} variant="cycle" defaultAutoPlay={false}
    onChange={id => calls.push(id)} onOpen={issue => calls.push(issue.pullRequest!.label)} />));
  const carousel = document.querySelector("section")!;
  await press(carousel,"Home");
  const adjacent = document.querySelectorAll<HTMLButtonElement>('button[aria-label^="切换至"]');
  assert.deepEqual([...adjacent].map(button => button.getAttribute("aria-label")),["切换至 账单","切换至 升级"]);
  await click(adjacent[0]);
  const current = document.querySelector('article[aria-hidden="false"]')!;
  assert.match(current.querySelector("footer")!.textContent!,/\+214−12/);
  await click(current.querySelector("button")!);
  await press(carousel,"End");
  await press(carousel,"ArrowRight");
  assert.deepEqual(calls,["账单","#1","升级","登录"]);
});

test("issue stack ignores vertical and canceled swipes and keeps keyboard focus when changing the active card", async t => {
  const env = setup();
  t.after(env.cleanup);
  const issues = ["登录", "账单", "升级"].map((title, i) => ({
    id:title, title, kind:title, description:"说明", priority:"中", users:10, agent:"开发助手", status:"处理中", time:"刚刚",
    pullRequest:{label:"#"+i, href:"/changes/"+i},
  }));
  const changes: string[] = [];
  await act(async () => env.root.render(<AgentIssueStack issues={issues} motion="none" onChange={id => changes.push(id)} />));
  const section = document.querySelector("section")!;
  assert.equal(section.dataset.motion,"none");
  async function swipe(x: number, y: number, cancel = false) {
    const card = section.querySelector("article")!;
    await act(async () => {
      for (const type of ["pointerdown","pointermove",cancel ? "pointercancel" : "pointerup"]) {
        card.dispatchEvent(Object.assign(new MouseEvent(type, {
          bubbles:true,clientX:type==="pointerdown" ? 0 : x,clientY:type==="pointerdown" ? 0 : y,
        }),{isPrimary:true,pointerId:1}));
      }
    });
  }
  await swipe(-50,100);
  await swipe(-50,0,true);
  await swipe(-34,0);
  assert.equal(changes.length,0);
  await swipe(-60,4);
  assert.deepEqual(changes,["账单"]);
  const link = section.querySelector("article a") as HTMLAnchorElement;
  await act(async () => link.focus());
  await press(link,"ArrowRight");
  assert.equal(document.activeElement,section);
  assert.deepEqual(changes,["账单","升级"]);
  assert.match(section.querySelector("article")!.getAttribute("aria-label")!,/第 3 项，共 3 项/);
});
