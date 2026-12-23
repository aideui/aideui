import assert from "node:assert/strict";
import { act } from "react";
import { AgentMailroom, type MailroomItem } from "../src/components/ui/agent/agent-mailroom";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

const teams = [{id:"a",name:"Billing"},{id:"b",name:"Support"},{id:"c",name:"Sales",additionalCount:6}];
const quote: MailroomItem = {id:"quote",subject:"40 seats",sender:"A",channel:"mail",status:"reading",agent:"Leads",teamId:"c"};
const pause: MailroomItem = {id:"pause",subject:"Pause",sender:"B",channel:"ticket",status:"review",reason:"Ambiguous",message:"Two months"};
const lane = (name:string) => document.querySelector<HTMLElement>('[data-link-node="'+name+'"]')!;

test("mailroom separates dispatcher handoff from team arrival and includes older counts", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (item:MailroomItem) => act(async () => env.root.render(<AgentMailroom teams={teams} items={[item,pause]} movedId={item.id} />));
  await render(quote);
  assert.match(lane("reading").textContent!,/读取中…/);
  assert.match(lane("reading").textContent!,/你Pause/);
  await render({...quote,delivering:true});
  assert.match(lane("reading").textContent!,/40 seatsLeads/);
  assert.equal(lane("team-c").textContent,"Sales6");
  assert.equal(document.querySelector("animate")?.getAttribute("dur"),"1s");
  await render({...quote,status:"assigned"});
  assert.match(lane("team-c").textContent!,/Sales740 seats/);
  assert.match(lane("reading").textContent!,/Leads40 seats/);
  assert.equal(lane("team-b").querySelector("button"),null);
});

test("mailroom opens route details, closes on Escape and sends manual assignment once", async t => {
  const env = setup();
  t.after(env.cleanup);
  const events:(string|boolean)[] = [];
  await act(async () => env.root.render(<AgentMailroom items={[pause]} teams={teams} onInspectChange={open => events.push(open)}
    onAssign={(id,team) => events.push(id,team)} />));
  const open = () => click(lane("review").querySelector("button")!);
  await open();
  const modal = () => document.querySelector('[role="dialog"]')!;
  assert.match(modal().textContent!,/Two months.*发件人B.*分派依据Ambiguous/);
  await press(modal().querySelector("button")!,"Escape");
  await open();
  await click([...modal().querySelectorAll("button")].find(node => node.textContent === "分给 Support")!);
  assert.deepEqual(events,[true,false,true,"pause","b",false]);
});
