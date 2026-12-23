import assert from "node:assert/strict";
import { act } from "react";
import { AgentSwimlaneCard } from "../src/components/ui/agent/agent-swimlane-card";
import { setup, click } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("swimlane card reports parallel work, handoffs and keyboard-readable summary", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<AgentSwimlaneCard title="定价页面" runtime={6} motion="none"
      agents={[{id:"a",name:"开发"},{id:"b",name:"评审"}]}
      steps={[{id:"build",label:"编写",agentId:"a",start:0,end:8},
        {id:"check",label:"检查",agentId:"b",start:5,end:10,from:["build"]}]} />));
    const trigger = document.querySelector("button")!;
    assert.match(trigger.getAttribute("aria-label")!,/60%.*评审.*检查/);
    await click(trigger);
    assert.equal(trigger.getAttribute("aria-expanded"),"true");
    assert.match(document.querySelector("ul")!.textContent!, /进行中.*进行中.*交接自 开发/);
    assert.match(document.querySelector("dl")!.textContent!, /1\/1.*0\/2/);
    await click(trigger);
    assert.equal(document.querySelector("ul"),null);
  } finally { await env.cleanup(); }
});
