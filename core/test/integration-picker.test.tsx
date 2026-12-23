import assert from "node:assert/strict";
import { act, useState } from "react";
import { IntegrationPicker } from "../src/components/ui/agent/integrations";
import { click, press, setup, type } from "./helpers/dom";
import { test } from "./helpers/test";

const items = ["Linear","Figma","Vercel"].map((name,index) => ({
  id:name.toLowerCase(), name, connected:index===0, domain:name.toLowerCase()+".example",
  category:"工具", description:name+" 详情", features:["同步状态"],
}));

test("IntegrationPicker keeps the current service when it changes groups and resets details on back", async t => {
  const env = setup();
  t.after(env.cleanup);
  const visits: string[] = [];
  function Demo() {
    const [services, setServices] = useState(items);
    return <IntegrationPicker motion="none" services={services} hostIcon={<svg data-host="aideui"/>}
      onExplore={id => visits.push(id)} onNavigate={() => visits.push("reset")}
      onToggle={(id,connected) => setServices(rows => rows.map(row => row.id===id ? {...row,connected} : row))}/>;
  }
  await act(async () => env.root.render(<Demo/>));
  assert.ok(document.querySelector('[data-host="aideui"]'));
  const input = document.querySelector<HTMLInputElement>('[role="combobox"]')!;
  await press(input,"ArrowUp");
  const active = () => document.getElementById(input.getAttribute("aria-activedescendant")!)!;
  assert.equal(active().dataset.service,"vercel");
  await press(input,"Enter");
  assert.equal(active().dataset.service,"vercel");
  assert.equal(document.querySelectorAll('[role="option"]')[1],active());
  const toggle = document.querySelector('[role="switch"]')!;
  assert.equal(toggle.getAttribute("aria-checked"),"true");
  assert.match(document.querySelector("footer")!.textContent!,/2\/3/);
  await click(toggle);
  assert.equal(toggle.getAttribute("aria-checked"),"false");
  assert.equal(active().dataset.service,"vercel");
  await click(document.querySelector("[data-explore]")!);
  await click(document.querySelector("[data-back]")!);
  assert.deepEqual(visits.slice(-2),["vercel","reset"]);
  assert.equal(document.activeElement,input);
  assert.equal(active().dataset.service,"linear");
});

test("IntegrationPicker filters domains and suppresses IME and held Enter events", async t => {
  const env = setup();
  t.after(env.cleanup);
  const calls: string[] = [];
  await act(async () => env.root.render(<IntegrationPicker services={items} onToggle={id => calls.push(id)}/>));
  const input = document.querySelector<HTMLInputElement>('[role="combobox"]')!;
  await type(input,"FIGMA.EXAMPLE");
  await act(async () => {
    for (const init of [{isComposing:true},{repeat:true}]) {
      input.dispatchEvent(new KeyboardEvent("keydown",{bubbles:true,key:"Enter",...init}));
    }
  });
  assert.equal(calls.length,0);
  await press(input,"Enter");
  assert.deepEqual(calls,["figma"]);
  await press(document.querySelector('[role="switch"]')!,"Escape");
  assert.equal(input.value,"");
  assert.equal(document.querySelectorAll('[role="option"]').length,3);
});

test("IntegrationPicker keeps the active id across groups and preserves Home and End while editing", async t => {
  const env = setup();
  t.after(env.cleanup);
  function Demo() {
    const [services, setServices] = useState(items);
    return <IntegrationPicker motion="none" services={services}
      onToggle={(id,connected) => setServices(rows => rows.map(row => row.id===id ? {...row,connected} : row))}/>;
  }
  await act(async () => env.root.render(<Demo/>));
  const input = document.querySelector<HTMLInputElement>('[role="combobox"]')!;
  const active = () => document.getElementById(input.getAttribute("aria-activedescendant")!)!;
  await press(input,"End");
  const id = active().id;
  assert.equal(active().dataset.service,"vercel");
  assert.equal(active().closest('[role="group"]')?.getAttribute("aria-label"),"可连接");
  await press(input,"Enter");
  assert.equal(active().id,id);
  assert.equal(active().closest('[role="group"]')?.getAttribute("aria-label"),"已连接");
  await press(input,"Home");
  assert.equal(active().dataset.service,"linear");
  await type(input,"工具");
  await press(input,"End");
  assert.equal(active().dataset.service,"linear");
  await type(input,"未知");
  assert.equal(input.hasAttribute("aria-activedescendant"),false);
  assert.equal(document.querySelectorAll('[role="group"]').length,0);
});
