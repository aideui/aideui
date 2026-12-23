import assert from "node:assert/strict";
import { act } from "react";
import { IntegrationSettings, type IntegrationConfig } from "../src/components/ui/agent/integrations";
import { click, press, setup, type } from "./helpers/dom";
import { test } from "./helpers/test";

const saved = { enabled:true, site:"lumen-studio.com", timezone:"Europe/Berlin" };
const names = {
  "America/Los_Angeles":"(GMT −08:00) 洛杉矶",
  "Europe/Berlin":"(GMT +01:00) 柏林",
  "Asia/Shanghai":"(GMT +08:00) 上海",
};
const button = (label:string) => [...document.querySelectorAll("button")].find(item => item.getAttribute("aria-label")===label || item.textContent===label)!;
const trigger = () => document.querySelector<HTMLButtonElement>("[data-timezone]")!;
const search = () => document.querySelector<HTMLInputElement>('[role="combobox"]')!;
const picker = (save:(config:IntegrationConfig, key?:string)=>void) => <IntegrationSettings name="Shopify" saved={saved}
  connectedAt="已连接" motion="none" timezones={Object.keys(names)} timezoneLabels={names} onGenerate={() => "local-demo"} onSave={save}/>;

test("IntegrationSettings supports keyboard navigation, typeahead by city or offset, cancellation and explicit save", async t => {
  const env = setup();
  t.after(env.cleanup);
  const calls:IntegrationConfig[] = [];
  await act(async () => env.root.render(picker(config => calls.push(config))));
  await press(trigger(),"ArrowDown");
  assert.equal(document.activeElement,search());
  await press(search(),"ArrowUp");
  await press(search(),"Enter");
  assert.equal(document.activeElement,trigger());
  assert.equal(trigger().textContent,names["America/Los_Angeles"]);
  await click(trigger());
  await type(search(),"+08:00");
  assert.equal(document.querySelectorAll('[role="option"]').length,1);
  await press(search(),"Escape");
  assert.equal(trigger().textContent,names["America/Los_Angeles"]);
  await click(trigger());
  await type(search(),"shanghai");
  await press(search(),"Enter");
  assert.equal(trigger().textContent,names["Asia/Shanghai"]);
  await click(trigger());
  await type(search(),"not a zone");
  await press(search(),"Enter");
  assert.equal(trigger().getAttribute("aria-expanded"),"true");
  await press(search(),"Escape");
  assert.equal(calls.length,0);
  await click(button("保存"));
  assert.deepEqual(calls,[{...saved,timezone:"Asia/Shanghai"}]);
});

test("IntegrationSettings discards local key and zone edits, masks replacements and folds paused inputs", async t => {
  const env = setup();
  t.after(env.cleanup);
  const calls:unknown[] = [];
  await act(async () => env.root.render(picker((...args) => calls.push(args))));
  await click(button("生成密钥"));
  const replacement = document.querySelector<HTMLInputElement>('input[type="password"]')!;
  assert.equal(replacement.value,"local-demo");
  assert.doesNotMatch(document.body.textContent!,/local-demo/);
  await click(trigger());
  await click(document.querySelector('[data-zone="Asia/Shanghai"]')!);
  await click(button("放弃修改"));
  assert.equal(replacement.value,"");
  assert.equal(trigger().textContent,names["Europe/Berlin"]);
  await click(button("手动输入密钥"));
  assert.equal(document.activeElement,replacement);
  await type(replacement,"manual-demo");
  await click(button("放弃修改"));
  await click(document.querySelector('[role="switch"]')!);
  assert.ok(trigger().closest("[inert]"));
  assert.equal(calls.length,0);
  await click(button("保存"));
  assert.deepEqual(calls,[[{...saved,enabled:false},undefined]]);
});
