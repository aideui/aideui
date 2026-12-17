import assert from "node:assert/strict";
import { act, useState } from "react";
import { agentControls, type AgentControlValue, type AgentFieldControl } from "../src/lib/agent-control";
import { Form, FormField, Fieldset, type FormValues } from "../src/components/ui/forms/form";
import { TextField } from "../src/components/ui/forms/text-field";
import { NumberField } from "../src/components/ui/forms/number-field";
import { SelectOption } from "../src/components/ui/forms/select-option";
import { DateTimePicker } from "../src/components/ui/forms/date-time-picker";
import { TimePicker } from "../src/components/ui/forms/time-picker";
import { TreeSelect } from "../src/components/ui/forms/tree-select";
import { Cascader } from "../src/components/ui/forms/cascader";
import { PeriodPicker } from "../src/components/ui/forms/period-picker";
import { click, flush, press, setup } from "./helpers/dom";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const NODES = [{ id: "rd", label: "研发", children: [{ id: "fe", label: "前端" }, { id: "be", label: "后端" }] }, { id: "ops", label: "运营" }];
const REGIONS = [{ value: "zj", label: "浙江", children: [{ value: "hz", label: "杭州" }] }, { value: "js", label: "江苏" }];
const ROLES = [{ value: "owner", label: "管理员" }, { value: "member", label: "成员" }];

const form = () => document.querySelector("form")!;
const nativeEntries = () => [...new window.FormData(form()).entries()].map(([key, value]) => [key, String(value)]);
async function submit() {
  await act(async () => { form().dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
  await flush();
}
const triggerFor = (labelText: string) => {
  const label = [...document.querySelectorAll("label")].find(node => node.textContent === labelText)!;
  return document.getElementById(label.htmlFor)!;
};
const agentFor = (element: Element) => {
  const entry = agentControls().find(item => item.element === element || item.element.contains(element));
  assert.ok(entry, "control is registered with the agent bridge");
  return entry.control as AgentFieldControl;
};
async function agentSet(element: Element, value: AgentControlValue) {
  await act(async () => agentFor(element).set(value));
  await flush();
}

test("Form.onSubmit receives TextField and all five pickers, in the same format as native FormData", async () => {
  const env = setup(); const submitted: FormValues[] = []; let native: string[][] = [];
  try {
    await act(async () => env.root.render(
      <Form onSubmit={values => { submitted.push(values); native = nativeEntries(); }}>
        <FormField name="title"><TextField name="title" defaultValue="周会" /></FormField>
        <FormField name="meetAt"><DateTimePicker name="meetAt" defaultValue={new Date(2026, 10, 23, 9, 15)} /></FormField>
        <FormField name="remind"><TimePicker name="remind" defaultValue="09:30" /></FormField>
        <FormField name="dept"><TreeSelect name="dept" nodes={NODES} defaultValue="fe" /></FormField>
        <FormField name="region"><Cascader name="region" options={REGIONS} defaultValue={["zj", "hz"]} /></FormField>
        <FormField name="period"><PeriodPicker name="period" granularity="month" defaultValue={new Date(2026, 9, 1)} /></FormField>
      </Form>,
    ));
    await submit();
    assert.deepEqual(native, [["title", "周会"], ["meetAt", "2026-11-23T09:15"], ["remind", "09:30"], ["dept", "fe"], ["region", "zj/hz"], ["period", "2026-10"]]);
    assert.deepEqual(submitted, [{ title: "周会", meetAt: "2026-11-23T09:15", remind: "09:30", dept: "fe", region: "zj/hz", period: "2026-10" }]);
  } finally { await env.cleanup(); }
});

test("FormField names the pickers; multiple, empty and repeated names survive next to Base UI typed values", async () => {
  const env = setup(); const submitted: FormValues[] = []; let native: string[][] = [];
  try {
    await act(async () => env.root.render(
      <Form onSubmit={values => { submitted.push(values); native = nativeEntries(); }}>
        <FormField name="teams"><TreeSelect multiple nodes={NODES} defaultValue={["fe", "be"]} /></FormField>
        <FormField name="owner"><TreeSelect nodes={NODES} /></FormField>
        <FormField name="none"><TreeSelect multiple nodes={NODES} /></FormField>
        <FormField name="start"><TimePicker /></FormField>
        <FormField name="region"><Cascader options={REGIONS} /></FormField>
        <FormField name="slot"><TimePicker defaultValue="08:00" /></FormField>
        <FormField name="slot"><TimePicker defaultValue="09:00" /></FormField>
        <FormField name="count"><NumberField defaultValue={3} /></FormField>
        <FormField name="note"><TextField /></FormField>
      </Form>,
    ));
    // Registration inputs carry no name, so only the pickers' own hidden inputs submit natively.
    assert.equal(document.querySelectorAll('input[type="hidden"][name="teams"]').length, 2);
    await submit();
    assert.equal(submitted.length, 1);
    assert.deepEqual(submitted[0], { teams: ["fe", "be"], owner: null, none: [], start: "", region: "", slot: ["08:00", "09:00"], count: 3, note: "" });
    const all = (name: string) => native.filter(([key]) => key === name).map(([, value]) => value);
    assert.deepEqual(all("teams"), ["fe", "be"]);
    assert.deepEqual(all("owner"), []);
    assert.deepEqual(all("none"), []);
    assert.deepEqual(all("start"), [""]);
    assert.deepEqual(all("region"), [""]);
    assert.deepEqual(all("slot"), ["08:00", "09:00"]);
    assert.deepEqual(all("note"), [""]);
  } finally { await env.cleanup(); }
});

test("FormField validate sees picker values, blocks submit, focuses the picker and clears once fixed", async () => {
  const env = setup(); const submitted: FormValues[] = []; const seen: unknown[] = [];
  try {
    await act(async () => env.root.render(
      <Form onSubmit={values => submitted.push(values)}>
        <FormField name="region" validate={value => (value ? null : "请选择地区")}>
          <Cascader label="地区" motion="none" options={REGIONS} />
        </FormField>
        <FormField name="teams" label="团队" validate={value => { seen.push(value); return Array.isArray(value) && value.length > 0 ? null : "至少选择一个"; }}>
          <TreeSelect multiple motion="none" nodes={NODES} />
        </FormField>
      </Form>,
    ));
    const region = triggerFor("地区");
    const teamsEntry = agentControls().find(entry => entry.control.kind === "multiselect")!;
    const teams = teamsEntry.element.querySelector<HTMLButtonElement>("button[id]")!;
    // Without a label of its own, the picker is named by its FormField label.
    const labelledBy = teams.getAttribute("aria-labelledby")?.split(" ") ?? [];
    assert.equal(document.getElementById(labelledBy[0])?.textContent, "团队");

    await submit();
    assert.equal(submitted.length, 0);
    assert.ok(document.body.textContent?.includes("请选择地区"));
    assert.ok(document.body.textContent?.includes("至少选择一个"));
    assert.ok(seen.every(Array.isArray), "validate receives the TreeSelect ids as an array");
    assert.equal(region.getAttribute("aria-invalid"), "true");
    assert.equal(teams.getAttribute("aria-invalid"), "true");
    assert.equal(document.activeElement, region, "the first invalid picker takes focus");

    await click(region);
    await click([...document.querySelectorAll<HTMLElement>('[role="option"]')].find(option => option.textContent === "江苏")!);
    assert.equal(region.getAttribute("aria-invalid"), null);
    assert.ok(!document.body.textContent?.includes("请选择地区"));

    await agentSet(teams, ["fe"]);
    assert.equal(teams.getAttribute("aria-invalid"), null);
    await submit();
    assert.deepEqual(submitted, [{ region: "js", teams: ["fe"] }]);
    assert.deepEqual(seen.at(-1), ["fe"]);
  } finally { await env.cleanup(); }
});

test("A disabled Fieldset or FormField disables SelectOption and the pickers everywhere, and lets go when enabled", async () => {
  const env = setup(); const submitted: FormValues[] = []; const changes: string[] = []; let native: string[][] = [];
  function Page({ locked }: { locked: boolean }) {
    const [plain, setPlain] = useState("member");
    const [role, setRole] = useState("member");
    return (
      <Form onSubmit={values => { submitted.push(values); native = nativeEntries(); }}>
        <Fieldset legend="权限" disabled={locked}>
          <SelectOption label="直属" options={ROLES} value={plain} onChange={value => { changes.push(value); setPlain(value); }} />
          <FormField name="when"><TimePicker label="提醒" motion="none" defaultValue="10:00" /></FormField>
        </Fieldset>
        <FormField name="role" disabled={locked}>
          <SelectOption label="角色" options={ROLES} value={role} onChange={value => { changes.push(value); setRole(value); }} />
        </FormField>
        <FormField name="dept" disabled={locked}><TreeSelect label="部门" nodes={NODES} defaultValue="fe" /></FormField>
        <FormField name="note"><TextField defaultValue="x" /></FormField>
      </Form>
    );
  }
  try {
    await act(async () => env.root.render(<Page locked />));
    const [plain, role] = [...document.querySelectorAll<HTMLElement>('[role="combobox"]')];
    const when = triggerFor("提醒") as HTMLButtonElement;
    const dept = triggerFor("部门") as HTMLButtonElement;

    for (const select of [plain, role]) {
      assert.equal(select.getAttribute("aria-disabled"), "true");
      assert.equal(agentFor(select).disabled, true);
    }
    await act(async () => plain.focus());
    await press(plain, "ArrowDown");
    assert.notEqual(plain.getAttribute("aria-expanded"), "true", "the keyboard cannot open a disabled select");
    await agentSet(plain, "owner");
    await agentSet(role, "owner");
    assert.deepEqual(changes, []);

    assert.equal(when.disabled, true);
    assert.equal(dept.disabled, true);
    assert.equal(agentFor(when).disabled, true);
    assert.equal(agentFor(dept).disabled, true);
    await agentSet(when, "11:00");
    await agentSet(dept, "ops");
    assert.equal(agentFor(when).value, "10:00");
    assert.equal(agentFor(dept).value, "fe");

    await submit();
    assert.deepEqual(submitted.at(-1), { note: "x" });
    assert.deepEqual(native, [["note", "x"]]);

    await act(async () => env.root.render(<Page locked={false} />));
    await flush();
    for (const select of [plain, role]) {
      assert.equal(select.getAttribute("aria-disabled"), "false");
      assert.equal(agentFor(select).disabled, false);
    }
    await agentSet(role, "owner");
    assert.deepEqual(changes, ["owner"]);
    await act(async () => plain.focus());
    await press(plain, "ArrowDown");
    assert.equal(plain.getAttribute("aria-expanded"), "true");
    await press(plain, "Escape");

    assert.equal(when.disabled, false);
    assert.equal(agentFor(when).disabled, false);
    await agentSet(when, "11:00");
    assert.equal(agentFor(when).value, "11:00");
    await submit();
    assert.deepEqual(submitted.at(-1), { when: "11:00", role: "owner", dept: "fe", note: "x" });
    assert.deepEqual([...native].sort(), [["dept", "fe"], ["note", "x"], ["role", "owner"], ["when", "11:00"]]);

    // Disabling an open picker closes it; enabling again does not reopen it.
    await click(when);
    assert.ok(document.querySelector('[role="dialog"]'), "the time panel opened");
    await act(async () => env.root.render(<Page locked />));
    await flush();
    assert.equal(document.querySelector('[role="dialog"]'), null);
    await act(async () => env.root.render(<Page locked={false} />));
    await flush();
    assert.equal(document.querySelector('[role="dialog"]'), null);
  } finally { await env.cleanup(); }
});
