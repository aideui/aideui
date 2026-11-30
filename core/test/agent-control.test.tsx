import assert from "node:assert/strict";
import { act, useState } from "react";
import { agentControls, isAgentChange } from "../src/lib/agent-control";
import { CheckboxGroup, RadioGroup } from "../src/components/ui/forms/choice-groups";
import { SelectOption } from "../src/components/ui/forms/select-option";
import { Toggle } from "../src/components/ui/forms/selection-control";
import { flush, setup } from "./helpers/dom";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const ROLES = [{ value: "owner", label: "管理员" }, { value: "member", label: "成员" }];
const control = (kind: string, index = 0) => agentControls().filter(entry => entry.control.kind === kind)[index];
async function set(kind: string, value: string | string[] | boolean, index = 0) {
  await act(async () => control(kind, index).control.set(value));
  await flush();
}

test("agent bridge: controls report value and options and set through the app's own state", async () => {
  const env = setup();
  const sources: boolean[] = [];
  function Page() {
    const [members, setMembers] = useState<Record<string, string>>({ 李雷: "member", 王芳: "member" });
    return (
      <>
        {Object.entries(members).map(([person, role]) => (
          // The handler closes over this render's state, as app code usually does.
          <SelectOption key={person} label={person} options={ROLES} value={role} onChange={value => { sources.push(isAgentChange()); setMembers({ ...members, [person]: value }); }} />
        ))}
        <output id="members">{JSON.stringify(members)}</output>
      </>
    );
  }
  try {
    await act(async () => env.root.render(<Page />));
    assert.equal(agentControls().length, 2);
    assert.deepEqual(control("select").control.options, ROLES);
    assert.equal(control("select").control.value, "member");
    assert.equal(control("select").element.getAttribute("role"), "combobox");

    // Reading the registry again between fields sees the re-rendered handler, so the second edit keeps the first.
    await set("select", "owner", 0);
    await set("select", "owner", 1);
    assert.equal(document.getElementById("members")?.textContent, JSON.stringify({ 李雷: "owner", 王芳: "owner" }));
    assert.equal(control("select", 1).control.value, "owner");
    assert.deepEqual(sources, [true, true]);
  } finally {
    await env.cleanup();
  }
});

test("agent bridge: a parent that refuses the value keeps it, uncontrolled groups and toggles hold their own", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<>
      <SelectOption label="锁定" options={ROLES} value="member" onChange={() => undefined} />
      <RadioGroup ariaLabel="可见性" defaultValue="private" options={[{ value: "private", label: "私有" }, { value: "team", label: "团队" }]} />
      <CheckboxGroup ariaLabel="渠道" defaultValue={["mail"]} options={[{ value: "mail", label: "邮件" }, { value: "im", label: "飞书" }]} />
      <Toggle ariaLabel="周报" />
    </>));
    await set("select", "owner");
    assert.equal(control("select").control.value, "member", "a refused change is not reported as applied");

    await set("radio", "team");
    assert.equal(control("radio").control.value, "team");
    assert.equal(document.querySelector('[role="radio"][aria-checked="true"]')?.textContent, "团队");

    await set("checkboxes", ["im"]);
    assert.deepEqual(control("checkboxes").control.value, ["im"]);

    await set("switch", true);
    assert.equal(control("switch").control.value, true);
    assert.equal(document.querySelector('[role="switch"]')?.getAttribute("aria-checked"), "true");
    assert.equal(isAgentChange(), false, "attribution ends with the agent's call");

    await act(async () => env.root.render(<></>));
    assert.equal(agentControls().length, 0, "unmounted controls leave the registry");
  } finally {
    await env.cleanup();
  }
});
