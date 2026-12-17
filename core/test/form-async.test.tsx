import assert from "node:assert/strict";
import { act } from "react";
import { agentControls, type AgentControlValue, type AgentFieldControl } from "../src/lib/agent-control";
import { Form, FormField, type FormValues } from "../src/components/ui/forms/form";
import { TextField } from "../src/components/ui/forms/text-field";
import { TreeSelect } from "../src/components/ui/forms/tree-select";
import { Cascader } from "../src/components/ui/forms/cascader";
import { flush, setup, type } from "./helpers/dom";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const NODES = [{ id: "rd", label: "研发", children: [{ id: "fe", label: "前端" }] }, { id: "ops", label: "运营" }];
const REGIONS = [{ value: "zj", label: "浙江", children: [{ value: "hz", label: "杭州" }] }, { value: "js", label: "江苏" }];

type Result = string | null;
type Deferred = { value: unknown; resolve: (result: Result) => void; reject: (error: unknown) => void };

/** An async validator whose calls the test settles by hand. */
function controlledValidator() {
  const calls: Deferred[] = [];
  const validate = (value: unknown) => new Promise<Result>((resolve, reject) => { calls.push({ value, resolve, reject }); });
  return { calls, validate };
}

const form = () => document.querySelector("form")!;
async function submit() {
  await act(async () => { form().dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
  await flush();
}
async function settle(run: () => void) {
  await act(async () => { run(); });
  await flush();
}
const triggerFor = (labelText: string) => {
  const label = [...document.querySelectorAll("label")].find(node => node.textContent === labelText)!;
  return document.getElementById(label.htmlFor)!;
};
const inputFor = (labelText: string) => triggerFor(labelText) as HTMLInputElement;
const hasText = (text: string) => document.body.textContent?.includes(text) ?? false;
async function agentSet(element: Element, value: AgentControlValue) {
  const entry = agentControls().find(item => item.element === element || item.element.contains(element))!;
  await act(async () => (entry.control as AgentFieldControl).set(value));
  await flush();
}

test("Server errors on composite fields show Base UI's message next to custom messages, and clear on change", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(
      <Form errors={{ region: "地区不可用", teams: ["团队已满", "请联系管理员"] }}>
        <FormField name="region" messages={{ valueMissing: "请选择地区" }}><Cascader label="地区" motion="none" options={REGIONS} /></FormField>
        <FormField name="teams"><TreeSelect label="团队" multiple motion="none" nodes={NODES} /></FormField>
        <FormField name="title" messages={{ valueMissing: "请填写标题" }}><TextField label="标题" required /></FormField>
      </Form>,
    ));
    await flush();
    assert.ok(hasText("地区不可用"), "a composite field shows its server error even with custom messages");
    assert.ok(hasText("团队已满") && hasText("请联系管理员"), "a server error list shows every message");
    await submit();
    assert.ok(hasText("请填写标题"), "custom messages still replace the browser's");
    await agentSet(triggerFor("地区"), "js");
    assert.ok(!hasText("地区不可用"));
    assert.ok(hasText("团队已满"));
  } finally { await env.cleanup(); }
});

test("A delayed async failure blocks submit, shows its error and focuses the field; the corrected value submits once", async () => {
  const env = setup(); const submitted: FormValues[] = []; const username = controlledValidator();
  try {
    await act(async () => env.root.render(
      <Form onSubmit={values => submitted.push(values)}>
        <FormField name="username" validate={username.validate}><TextField label="用户名" /></FormField>
        <FormField name="note"><TextField label="备注" defaultValue="hi" /></FormField>
      </Form>,
    ));
    await type(inputFor("用户名"), "taken");
    await act(async () => inputFor("备注").focus());
    await submit();
    assert.equal(username.calls.length, 1, "the submit's own validation is reused, not repeated");
    assert.equal(submitted.length, 0, "nothing submits while validation is pending");

    await settle(() => username.calls[0].resolve("用户名已被占用"));
    assert.equal(submitted.length, 0);
    assert.ok(hasText("用户名已被占用"));
    assert.equal(inputFor("用户名").getAttribute("aria-invalid"), "true");
    assert.equal(document.activeElement, inputFor("用户名"), "the async-invalid field takes focus");

    // Invalid fields re-validate as the user types (Base UI); settle that check too.
    await type(inputFor("用户名"), "free");
    for (const call of username.calls.slice(1)) await settle(() => call.resolve(null));
    const before = username.calls.length;
    await submit();
    assert.equal(username.calls.length, before + 1, "one validation per submit");
    assert.deepEqual(username.calls.at(-1)!.value, "free");
    await settle(() => username.calls.at(-1)!.resolve(null));
    assert.ok(!hasText("用户名已被占用"));
    assert.deepEqual(submitted, [{ username: "free", note: "hi" }]);
  } finally { await env.cleanup(); }
});

test("An async failure on a picker focuses its trigger", async () => {
  const env = setup(); const submitted: FormValues[] = []; const owner = controlledValidator();
  try {
    await act(async () => env.root.render(
      <Form onSubmit={values => submitted.push(values)}>
        <FormField name="owner" validate={owner.validate}><TreeSelect label="负责人" motion="none" nodes={NODES} defaultValue="ops" /></FormField>
      </Form>,
    ));
    await submit();
    assert.deepEqual(owner.calls[0].value, "ops");
    await settle(() => owner.calls[0].resolve("负责人已离职"));
    assert.ok(hasText("负责人已离职"));
    assert.equal(document.activeElement, triggerFor("负责人"));
    assert.equal(submitted.length, 0);
  } finally { await env.cleanup(); }
});

test("Edits, resubmits and unmounting while async validation is pending drop the stale submit", async () => {
  const env = setup(); const submitted: FormValues[] = []; const username = controlledValidator();
  function Page({ shown }: { shown: boolean }) {
    return shown ? (
      <Form onSubmit={values => submitted.push(values)}>
        <FormField name="username" validate={username.validate}><TextField label="用户名" /></FormField>
      </Form>
    ) : null;
  }
  try {
    await act(async () => env.root.render(<Page shown />));
    await type(inputFor("用户名"), "a");
    await submit();
    const firstSubmit = username.calls.at(-1)!;
    await type(inputFor("用户名"), "ab");
    await settle(() => firstSubmit.resolve(null));
    assert.equal(submitted.length, 0, "an edit during validation makes the pending submit stale");
    for (const call of username.calls) await settle(() => call.resolve(null));

    await submit();
    const earlier = username.calls.at(-1)!;
    await submit();
    const latest = username.calls.at(-1)!;
    assert.notEqual(earlier, latest);
    await settle(() => earlier.resolve(null));
    assert.equal(submitted.length, 0, "a newer submit supersedes the earlier one");
    await settle(() => latest.resolve(null));
    assert.deepEqual(submitted, [{ username: "ab" }], "only the latest submit goes through");

    await submit();
    const beforeUnmount = username.calls.at(-1)!;
    await act(async () => env.root.render(<Page shown={false} />));
    await settle(() => beforeUnmount.resolve(null));
    assert.equal(submitted.length, 1, "nothing submits after unmount");
  } finally { await env.cleanup(); }
});

const VALIDATION_FAILED = "校验失败，请稍后重试";

/** Captures `reportError` calls and unhandled rejections for the duration of a test. */
function watchFailures() {
  const reported: unknown[] = []; const unhandled: unknown[] = [];
  const onUnhandled = (reason: unknown) => { unhandled.push(reason); };
  const originalReportError = globalThis.reportError;
  globalThis.reportError = (error: unknown) => { reported.push(error); };
  process.on("unhandledRejection", onUnhandled);
  return {
    reported, unhandled,
    restore: () => { process.off("unhandledRejection", onUnhandled); globalThis.reportError = originalReportError; },
  };
}

test("A rejected async validator blocks submit with a generic error, focuses the field and is reported; a retry submits cleanly", async () => {
  const env = setup(); const submitted: FormValues[] = []; const username = controlledValidator(); const failures = watchFailures();
  try {
    await act(async () => env.root.render(
      <Form onSubmit={values => submitted.push(values)}>
        <FormField name="username" validate={username.validate}><TextField label="用户名" defaultValue="x" /></FormField>
        <FormField name="note"><TextField label="备注" /></FormField>
      </Form>,
    ));
    await act(async () => inputFor("备注").focus());
    await submit();
    const failure = new Error("network down: secret-host:5432");
    await settle(() => username.calls[0].reject(failure));
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal(submitted.length, 0);
    assert.deepEqual(failures.reported, [failure]);
    assert.deepEqual(failures.unhandled, []);
    assert.ok(hasText(VALIDATION_FAILED), "a rejection settles as a generic validation error");
    assert.ok(!hasText("network down") && !hasText("secret-host"), "exception details never reach the UI");
    assert.equal(inputFor("用户名").getAttribute("aria-invalid"), "true");
    assert.equal(document.activeElement, inputFor("用户名"), "the failed field takes focus");

    await submit();
    await settle(() => username.calls.at(-1)!.resolve(null));
    assert.ok(!hasText(VALIDATION_FAILED), "a successful retry clears the failure");
    assert.notEqual(inputFor("用户名").getAttribute("aria-invalid"), "true");
    assert.deepEqual(submitted, [{ username: "x", note: "" }], "the retry submits once");
    assert.equal(failures.reported.length, 1);
  } finally {
    failures.restore();
    await env.cleanup();
  }
});

test("A rejected async validator on a picker shows the generic error on its trigger", async () => {
  const env = setup(); const submitted: FormValues[] = []; const owner = controlledValidator(); const failures = watchFailures();
  try {
    await act(async () => env.root.render(
      <Form onSubmit={values => submitted.push(values)}>
        <FormField name="owner" validate={owner.validate}><TreeSelect label="负责人" motion="none" nodes={NODES} defaultValue="ops" /></FormField>
      </Form>,
    ));
    await submit();
    await settle(() => owner.calls[0].reject("timeout"));
    assert.ok(hasText(VALIDATION_FAILED));
    assert.equal(document.activeElement, triggerFor("负责人"));
    assert.equal(submitted.length, 0);
    assert.deepEqual(failures.reported, ["timeout"]);
  } finally {
    failures.restore();
    await env.cleanup();
  }
});

test("The most recent async validation of a field wins, whether an older one resolves or rejects late", async () => {
  const env = setup(); const submitted: FormValues[] = []; const username = controlledValidator(); const failures = watchFailures();
  const invalid = () => inputFor("用户名").getAttribute("aria-invalid") === "true";
  try {
    await act(async () => env.root.render(
      <Form validationMode="onChange" onSubmit={values => submitted.push(values)}>
        <FormField name="username" validate={username.validate}><TextField label="用户名" /></FormField>
      </Form>,
    ));

    // Older error arrives after the newer success.
    await type(inputFor("用户名"), "taken");
    await type(inputFor("用户名"), "free");
    const [takenCheck, freeCheck] = username.calls;
    assert.deepEqual([takenCheck.value, freeCheck.value], ["taken", "free"]);
    await settle(() => freeCheck.resolve(null));
    await settle(() => takenCheck.resolve("用户名已被占用"));
    assert.ok(!hasText("用户名已被占用") && !invalid(), "a late older error does not overwrite the newer success");

    // Older rejection arrives after the newer success.
    let base = username.calls.length;
    await type(inputFor("用户名"), "flaky");
    await type(inputFor("用户名"), "fine");
    await settle(() => username.calls[base + 1].resolve(null));
    await settle(() => username.calls[base].reject(new Error("old request failed")));
    assert.ok(!hasText(VALIDATION_FAILED) && !invalid(), "a late older rejection does not overwrite the newer success");

    // Older success arrives after the newer rejection.
    base = username.calls.length;
    await type(inputFor("用户名"), "okay");
    await type(inputFor("用户名"), "down");
    await settle(() => username.calls[base + 1].reject(new Error("newer request failed")));
    assert.ok(hasText(VALIDATION_FAILED) && invalid());
    await settle(() => username.calls[base].resolve(null));
    assert.ok(hasText(VALIDATION_FAILED) && invalid(), "a late older success does not clear the newer failure");

    // Older error arrives after the newer, different error.
    base = username.calls.length;
    await type(inputFor("用户名"), "bad");
    await type(inputFor("用户名"), "worse");
    await settle(() => username.calls[base + 1].resolve("太短了"));
    await settle(() => username.calls[base].resolve("用户名已被占用"));
    assert.ok(hasText("太短了") && !hasText("用户名已被占用") && !hasText(VALIDATION_FAILED), "only the newest error shows");

    // Older rejection resolves first while the newer one is pending; the newer success decides.
    base = username.calls.length;
    await type(inputFor("用户名"), "again");
    await type(inputFor("用户名"), "valid");
    await settle(() => username.calls[base].reject(new Error("stale failure")));
    await settle(() => username.calls[base + 1].resolve(null));
    assert.ok(!hasText(VALIDATION_FAILED) && !hasText("太短了") && !invalid(), "no stale error survives the newer success");

    await submit();
    await settle(() => username.calls.at(-1)!.resolve(null));
    assert.deepEqual(submitted, [{ username: "valid" }], "the newest value submits, never an older invalid one");
    assert.equal(failures.reported.length, 3, "every rejection is still reported");
    assert.deepEqual(failures.unhandled, []);
  } finally {
    failures.restore();
    await env.cleanup();
  }
});

test("A later synchronous validation supersedes a pending asynchronous result", async () => {
  const env = setup();
  const delayed = controlledValidator();
  try {
    await act(async () => env.root.render(
      <Form validationMode="onChange">
        <FormField name="username" validate={value => value === "first" ? delayed.validate(value) : "本地校验错误"}>
          <TextField label="用户名" />
        </FormField>
      </Form>,
    ));
    await type(inputFor("用户名"), "first");
    await type(inputFor("用户名"), "second");
    assert.ok(hasText("本地校验错误"));
    await settle(() => delayed.calls[0].resolve(null));
    assert.ok(hasText("本地校验错误"));
  } finally { await env.cleanup(); }
});
