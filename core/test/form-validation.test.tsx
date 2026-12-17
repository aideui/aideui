import assert from "node:assert/strict";
import { act, useState } from "react";
import { agentControls, type AgentControlValue, type AgentFieldControl } from "../src/lib/agent-control";
import { Form, FormField, type FormValues } from "../src/components/ui/forms/form";
import { TextField } from "../src/components/ui/forms/text-field";
import { TreeSelect } from "../src/components/ui/forms/tree-select";
import { Cascader } from "../src/components/ui/forms/cascader";
import { flush, setup, type } from "./helpers/dom";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const NODES = [{ id: "rd", label: "研发", children: [{ id: "fe", label: "前端" }, { id: "be", label: "后端" }] }, { id: "ops", label: "运营" }];
const REGIONS = [{ value: "zj", label: "浙江", children: [{ value: "hz", label: "杭州" }] }, { value: "js", label: "江苏" }];

const form = () => document.querySelector("form")!;
async function submit() {
  await act(async () => { form().dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
  await flush();
}
const triggerFor = (labelText: string) => {
  const label = [...document.querySelectorAll("label")].find(node => node.textContent === labelText)!;
  return document.getElementById(label.htmlFor)!;
};
const inputFor = (labelText: string) => triggerFor(labelText) as HTMLInputElement;
const expectValid = (element: Element, message?: string) => assert.ok([null, "false"].includes(element.getAttribute("aria-invalid")), message ?? `aria-invalid should be absent or "false", got ${element.getAttribute("aria-invalid")}`);
const hasText = (text: string) => document.body.textContent?.includes(text) ?? false;
async function agentSet(element: Element, value: AgentControlValue) {
  const entry = agentControls().find(item => item.element === element || item.element.contains(element))!;
  await act(async () => (entry.control as AgentFieldControl).set(value));
  await flush();
}

test("Form errors show on first render and each clears only when its own field changes, plain and composite", async () => {
  const env = setup(); const submitted: FormValues[] = [];
  const errors = { title: "标题已存在", region: "地区不可用", teams: "团队已满" };
  try {
    await act(async () => env.root.render(
      <Form errors={errors} onSubmit={values => submitted.push(values)}>
        <FormField name="title"><TextField label="标题" /></FormField>
        <FormField name="region"><Cascader label="地区" motion="none" options={REGIONS} /></FormField>
        <FormField name="teams"><TreeSelect label="团队" multiple motion="none" nodes={NODES} /></FormField>
      </Form>,
    ));
    await flush();
    for (const message of Object.values(errors)) assert.ok(hasText(message), message);
    for (const label of ["标题", "地区", "团队"]) assert.equal(triggerFor(label).getAttribute("aria-invalid"), "true", label);

    await type(inputFor("标题"), "新标题");
    assert.ok(!hasText("标题已存在"));
    expectValid(inputFor("标题"));
    assert.ok(hasText("地区不可用") && hasText("团队已满"), "other fields keep their server errors");

    await agentSet(triggerFor("地区"), "js");
    assert.ok(!hasText("地区不可用"));
    expectValid(triggerFor("地区"));
    assert.ok(hasText("团队已满"));
    assert.equal(triggerFor("团队").getAttribute("aria-invalid"), "true");

    await agentSet(triggerFor("团队"), ["fe"]);
    assert.ok(!hasText("团队已满"));
    expectValid(triggerFor("团队"));
    await submit();
    assert.deepEqual(submitted, [{ title: "新标题", region: "js", teams: ["fe"] }]);
  } finally { await env.cleanup(); }
});

test("A disabled field with a stale server error neither blocks submit nor takes focus", async () => {
  const env = setup(); const submitted: FormValues[] = [];
  function Page({ locked }: { locked: boolean }) {
    return (
      <Form errors={{ region: "地区不可用", note: "备注无效" }} onSubmit={values => submitted.push(values)}>
        <FormField name="region" disabled={locked}><Cascader label="地区" motion="none" options={REGIONS} defaultValue={["zj", "hz"]} /></FormField>
        <FormField name="note" disabled={locked}><TextField label="备注" /></FormField>
        <FormField name="title"><TextField label="标题" defaultValue="周会" /></FormField>
      </Form>
    );
  }
  try {
    await act(async () => env.root.render(<Page locked />));
    await flush();
    expectValid(triggerFor("地区"), "a disabled composite is never shown invalid");
    await submit();
    assert.deepEqual(submitted, [{ title: "周会" }]);
    assert.notEqual(document.activeElement, triggerFor("地区"));
    assert.notEqual(document.activeElement, inputFor("备注"));
  } finally { await env.cleanup(); }
});

test("Custom and async validate see typed values, including empty and multi trees; then focus and resubmit work", async () => {
  const env = setup(); const submitted: FormValues[] = []; const seen: Record<string, unknown[]> = { title: [], owner: [], teams: [] };
  const record = (key: string) => async (value: unknown) => {
    seen[key].push(value);
    await new Promise(resolve => setTimeout(resolve, 1));
    return null;
  };
  try {
    await act(async () => env.root.render(
      <Form onSubmit={values => submitted.push(values)}>
        <FormField name="title" validate={value => { seen.title.push(value); return value ? null : "请填写标题"; }}>
          <TextField label="标题" />
        </FormField>
        <FormField name="owner" validate={record("owner")}><TreeSelect label="负责人" motion="none" nodes={NODES} /></FormField>
        <FormField name="teams" validate={value => { seen.teams.push(value); return Array.isArray(value) && value.length ? null : "至少选择一个团队"; }}>
          <TreeSelect label="团队" multiple motion="none" nodes={NODES} />
        </FormField>
      </Form>,
    ));
    await submit();
    assert.equal(submitted.length, 0);
    assert.deepEqual(seen.title.at(-1), "");
    assert.deepEqual(seen.owner.at(-1), null, "an empty single tree reaches validate as null");
    assert.deepEqual(seen.teams.at(-1), [], "an empty multi tree reaches validate as []");
    assert.ok(hasText("请填写标题") && hasText("至少选择一个团队"));
    assert.equal(document.activeElement, inputFor("标题"), "the first invalid field takes focus");

    await type(inputFor("标题"), "周会");
    await submit();
    assert.equal(submitted.length, 0);
    assert.deepEqual(seen.title.at(-1), "周会");
    assert.ok(!hasText("请填写标题"));
    assert.equal(document.activeElement, triggerFor("团队"), "focus moves on to the next invalid picker");

    await agentSet(triggerFor("团队"), ["fe"]);
    await submit();
    assert.deepEqual(seen.teams.at(-1), ["fe"]);
    assert.deepEqual(submitted, [{ title: "周会", owner: null, teams: ["fe"] }]);
  } finally { await env.cleanup(); }
});

test("A server error returned after submit is cleared by correcting the field, and the form resubmits", async () => {
  const env = setup(); const submitted: FormValues[] = [];
  function Page() {
    const [errors, setErrors] = useState<Record<string, string>>({});
    return (
      <Form errors={errors} onSubmit={values => { submitted.push(values); if (submitted.length === 1) setErrors({ region: "地区已满" }); }}>
        <FormField name="region"><Cascader label="地区" motion="none" options={REGIONS} defaultValue={["zj", "hz"]} /></FormField>
      </Form>
    );
  }
  try {
    await act(async () => env.root.render(<Page />));
    await submit();
    await flush();
    assert.ok(hasText("地区已满"));
    assert.equal(triggerFor("地区").getAttribute("aria-invalid"), "true");
    await agentSet(triggerFor("地区"), "js");
    assert.ok(!hasText("地区已满"));
    await submit();
    assert.deepEqual(submitted, [{ region: "zj/hz" }, { region: "js" }]);
  } finally { await env.cleanup(); }
});
