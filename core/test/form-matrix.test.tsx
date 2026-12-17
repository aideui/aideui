import assert from "node:assert/strict";
import { act, useState, type ReactNode } from "react";
import { agentControls, type AgentControlValue, type AgentFieldControl } from "../src/lib/agent-control";
import { Fieldset, Form, FormField, type FormValues } from "../src/components/ui/forms/form";
import { TextField } from "../src/components/ui/forms/text-field";
import { TextArea } from "../src/components/ui/forms/text-area";
import { SelectOption } from "../src/components/ui/forms/select-option";
import { Combobox } from "../src/components/ui/forms/combobox";
import { NumberField } from "../src/components/ui/forms/number-field";
import { Slider } from "../src/components/ui/forms/slider";
import { CheckboxControl, CheckboxWithLabel, Toggle } from "../src/components/ui/forms/selection-control";
import { CheckboxGroup, RadioGroup } from "../src/components/ui/forms/choice-groups";
import { DateTimePicker } from "../src/components/ui/forms/date-time-picker";
import { TimePicker } from "../src/components/ui/forms/time-picker";
import { PeriodPicker } from "../src/components/ui/forms/period-picker";
import { Cascader } from "../src/components/ui/forms/cascader";
import { TreeSelect } from "../src/components/ui/forms/tree-select";
import { click, flush, setup, type } from "./helpers/dom";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

// 16 form-aware controls x 4 disabled states. Every case: native FormData and typed Form.onSubmit,
// disabled exclusion, UI + agent effective state, a valid change while disabled is refused, then editable again.

type ChangeRecorder =(value: unknown) => void;
type Mode = "normal" | "own" | "field" | "fieldset";
type CaseProps = { disabled: boolean; record: ChangeRecorder };
type Spec = {
  label: string;
  Control: (props: CaseProps) => ReactNode;
  /** Interactive elements that must show the effective disabled state. */
  targets: () => HTMLElement[];
  /** Entries natively submitted before the change, and the typed value Form.onSubmit reports. */
  initial: { native: string[]; typed: unknown };
  /** Registered with the agent bridge: a valid value to set. Otherwise `interact` drives the control as a user would. */
  agentValue?: AgentControlValue;
  agentInitial?: AgentControlValue | null;
  interact?: (targets: HTMLElement[]) => Promise<void>;
  /** After one valid change: the callback payload, native entries and typed value. */
  changed: { callback: unknown; native: string[]; typed: unknown };
};

const NAME = "field";
const NODES = [{ id: "rd", label: "研发", children: [{ id: "fe", label: "前端" }, { id: "be", label: "后端" }] }, { id: "ops", label: "运营" }];
const REGIONS = [{ value: "zj", label: "浙江", children: [{ value: "hz", label: "杭州" }] }, { value: "js", label: "江苏" }];
const ROLES = [{ value: "owner", label: "管理员" }, { value: "member", label: "成员" }];
const TAGS = [{ value: "alpha", label: "甲" }, { value: "beta", label: "乙" }, { value: "gamma", label: "丙" }];
const PLANS = [{ value: "free", label: "免费版" }, { value: "pro", label: "专业版" }, { value: "team", label: "团队版" }];
const CHANNELS = [{ value: "email", label: "邮件" }, { value: "sms", label: "短信" }, { value: "push", label: "推送" }];
const dateText = (date: Date | null) => (date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}` : null);

const form = () => document.querySelector("form")!;
const within = (selector: string) => [...form().querySelectorAll<HTMLElement>(selector)];
const nativeEntries = (name: string) => new window.FormData(form()).getAll(name).map(String);

// A browser never delivers user input to a disabled control, so the simulated user does not either.
const userCan = (element: HTMLElement) => !element.matches(":disabled");
async function refuseDisabled(element: HTMLElement) {
  await act(async () => { element.focus(); });
  // Buttons rendered by Base UI stay focusable in jsdom even when disabled, so focus refusal is only asserted for native text fields.
  if (element instanceof window.HTMLInputElement || element instanceof window.HTMLTextAreaElement) assert.notEqual(document.activeElement, element, "a disabled text field refuses focus()");
  await act(async () => { element.click(); });
  await flush();
}
const userClick = async (element: HTMLElement) => { if (userCan(element)) await click(element); else await refuseDisabled(element); };

function ControlledSelect({ disabled, record }: CaseProps) {
  const [value, setValue] = useState("member");
  return <SelectOption label="角色" options={ROLES} state={disabled ? "disabled" : "idle"} value={value} onChange={next => { record(next); setValue(next); }} />;
}
function ControlledCheckbox({ disabled, record }: CaseProps) {
  const [checked, setChecked] = useState(true);
  return <CheckboxControl checked={checked} value="agree" disabled={disabled} onChange={next => { record(next); setChecked(next); }} />;
}
function ControlledLabelledCheckbox({ disabled, record }: CaseProps) {
  const [checked, setChecked] = useState(true);
  return <CheckboxWithLabel label="同意条款" checked={checked} value="agree" disabled={disabled} onChange={next => { record(next); setChecked(next); }} />;
}

const SPECS: Spec[] = [
  {
    label: "TextField",
    Control: ({ disabled, record }) => <TextField aria-label="标题" data-case defaultValue="周会纪要" disabled={disabled} onChange={record} />,
    targets: () => within("input[data-case]"),
    initial: { native: ["周会纪要"], typed: "周会纪要" },
    interact: async ([input]) => { if (userCan(input)) await type(input as HTMLInputElement, "季度复盘"); else await refuseDisabled(input); },
    changed: { callback: "季度复盘", native: ["季度复盘"], typed: "季度复盘" },
  },
  {
    label: "TextArea",
    Control: ({ disabled, record }) => <TextArea aria-label="备注" data-case defaultValue="需要补充预算说明" disabled={disabled} onChange={record} />,
    targets: () => within("textarea[data-case]"),
    initial: { native: ["需要补充预算说明"], typed: "需要补充预算说明" },
    interact: async ([area]) => {
      if (!userCan(area)) return refuseDisabled(area);
      await act(async () => {
        Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")!.set!.call(area, "预算已确认");
        area.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "预算已确认" }));
      });
      await flush();
    },
    changed: { callback: "预算已确认", native: ["预算已确认"], typed: "预算已确认" },
  },
  {
    label: "SelectOption",
    Control: props => <ControlledSelect {...props} />,
    targets: () => within('[role="combobox"]'),
    initial: { native: ["member"], typed: "member" },
    agentValue: "owner", agentInitial: "member",
    changed: { callback: "owner", native: ["owner"], typed: "owner" },
  },
  {
    label: "Combobox",
    Control: ({ disabled, record }) => <Combobox multiple label="标签" options={TAGS} defaultValue={["alpha", "gamma"]} state={disabled ? "disabled" : "idle"} onChange={record} />,
    targets: () => within('input[role="combobox"]'),
    initial: { native: ["alpha", "gamma"], typed: ["alpha", "gamma"] },
    agentValue: ["alpha", "beta"], agentInitial: ["alpha", "gamma"],
    changed: { callback: ["alpha", "beta"], native: ["alpha", "beta"], typed: ["alpha", "beta"] },
  },
  {
    label: "NumberField",
    Control: ({ disabled, record }) => <NumberField label="数量" defaultValue={12} state={disabled ? "disabled" : "idle"} onChange={record} />,
    targets: () => within("input[inputmode]"),
    initial: { native: ["12"], typed: 12 },
    agentValue: 18, agentInitial: 12,
    changed: { callback: 18, native: ["18"], typed: 18 },
  },
  {
    label: "Slider",
    Control: ({ disabled, record }) => <Slider label="音量" defaultValue={40} disabled={disabled} onChange={record} />,
    targets: () => within('input[type="range"]'),
    initial: { native: ["40"], typed: 40 },
    agentValue: 70, agentInitial: 40,
    changed: { callback: 70, native: ["70"], typed: 70 },
  },
  {
    label: "Toggle",
    Control: ({ disabled, record }) => <Toggle ariaLabel="通知" defaultChecked value="yes" disabled={disabled} onChange={record} />,
    targets: () => within('[role="switch"]'),
    initial: { native: ["yes"], typed: true },
    agentValue: false, agentInitial: true,
    changed: { callback: false, native: [], typed: false },
  },
  {
    label: "CheckboxControl",
    Control: props => <ControlledCheckbox {...props} />,
    targets: () => within('[role="checkbox"]'),
    initial: { native: ["agree"], typed: true },
    agentValue: false, agentInitial: true,
    changed: { callback: false, native: [], typed: false },
  },
  {
    label: "CheckboxWithLabel",
    Control: props => <ControlledLabelledCheckbox {...props} />,
    targets: () => within('[role="checkbox"]'),
    initial: { native: ["agree"], typed: true },
    interact: async ([box]) => { await userClick(box); },
    changed: { callback: false, native: [], typed: false },
  },
  {
    label: "RadioGroup",
    Control: ({ disabled, record }) => <RadioGroup ariaLabel="套餐" options={PLANS} defaultValue="pro" disabled={disabled} onChange={record} />,
    targets: () => within('[role="radio"]'),
    initial: { native: ["pro"], typed: "pro" },
    agentValue: "team", agentInitial: "pro",
    changed: { callback: "team", native: ["team"], typed: "team" },
  },
  {
    label: "CheckboxGroup",
    Control: ({ disabled, record }) => <CheckboxGroup ariaLabel="通知渠道" options={CHANNELS} defaultValue={["email", "sms"]} disabled={disabled} onChange={record} />,
    targets: () => within('[role="checkbox"]'),
    initial: { native: ["email", "sms"], typed: ["email", "sms"] },
    agentValue: ["email", "push"], agentInitial: ["email", "sms"],
    changed: { callback: ["email", "push"], native: ["email", "push"], typed: ["email", "push"] },
  },
  {
    label: "DateTimePicker",
    Control: ({ disabled, record }) => <DateTimePicker label="开会时间" defaultValue={new Date(2026, 10, 23, 9, 15)} disabled={disabled} onChange={date => record(dateText(date))} />,
    targets: () => within("button[id]"),
    initial: { native: ["2026-11-23T09:15"], typed: "2026-11-23T09:15" },
    agentValue: "2026-12-01 10:30", agentInitial: "2026-11-23 09:15",
    changed: { callback: "2026-12-01 10:30", native: ["2026-12-01T10:30"], typed: "2026-12-01T10:30" },
  },
  {
    label: "TimePicker",
    Control: ({ disabled, record }) => <TimePicker label="提醒" defaultValue="09:30" disabled={disabled} onChange={record} />,
    targets: () => within("button[id]"),
    initial: { native: ["09:30"], typed: "09:30" },
    agentValue: "11:00", agentInitial: "09:30",
    changed: { callback: "11:00", native: ["11:00"], typed: "11:00" },
  },
  {
    label: "PeriodPicker",
    Control: ({ disabled, record }) => <PeriodPicker label="账期" granularity="month" defaultValue={new Date(2026, 9, 1)} disabled={disabled} onChange={date => record(dateText(date)?.slice(0, 7))} />,
    targets: () => within("button[id]"),
    initial: { native: ["2026-10"], typed: "2026-10" },
    agentValue: "2026-12", agentInitial: "2026-10",
    changed: { callback: "2026-12", native: ["2026-12"], typed: "2026-12" },
  },
  {
    label: "Cascader",
    Control: ({ disabled, record }) => <Cascader label="地区" options={REGIONS} defaultValue={["zj", "hz"]} disabled={disabled} onChange={path => record(path.join("/"))} />,
    targets: () => within("button[id]"),
    initial: { native: ["zj/hz"], typed: "zj/hz" },
    agentValue: "js", agentInitial: "zj\u001fhz",
    changed: { callback: "js", native: ["js"], typed: "js" },
  },
  {
    label: "TreeSelect",
    Control: ({ disabled, record }) => <TreeSelect multiple label="部门" nodes={NODES} defaultValue={["fe", "ops"]} disabled={disabled} onChange={record} />,
    targets: () => within("button[id]"),
    initial: { native: ["fe", "ops"], typed: ["fe", "ops"] },
    agentValue: ["be", "ops"], agentInitial: ["fe", "ops"],
    changed: { callback: ["be", "ops"], native: ["be", "ops"], typed: ["be", "ops"] },
  },
];

const MODES: { mode: Mode; label: string }[] = [
  { mode: "normal", label: "normal" },
  { mode: "own", label: "own disabled" },
  { mode: "field", label: "FormField disabled" },
  { mode: "fieldset", label: "Fieldset disabled" },
];

function Page({ spec, mode, locked, record, onSubmit }: { spec: Spec; mode: Mode; locked: boolean; record: ChangeRecorder; onSubmit: (values: FormValues, native: NativeSnapshot) => void }) {
  const own = mode === "own" && locked;
  const control = <spec.Control disabled={own} record={record} />;
  const field = <FormField name={NAME} disabled={mode === "field" && locked}>{control}</FormField>;
  return (
    <Form onSubmit={values => onSubmit(values, { entries: nativeEntries(NAME), sentinel: nativeEntries("sentinel") })}>
      <FormField name="sentinel"><TextField aria-label="哨兵" defaultValue="ok" /></FormField>
      {mode === "fieldset" ? <Fieldset legend="分组" disabled={locked}>{field}</Fieldset> : field}
    </Form>
  );
}
type NativeSnapshot = { entries: string[]; sentinel: string[] };

const isDisabledUi = (element: HTMLElement) => element.matches(":disabled") || element.getAttribute("aria-disabled") === "true" || element.hasAttribute("data-disabled");
const agentEntry = () => {
  const entries = agentControls().filter(entry => form().contains(entry.element));
  return entries.map(entry => entry.control as AgentFieldControl);
};

for (const spec of SPECS) {
  for (const { mode, label } of MODES) {
    test(`${spec.label} × ${label}`, async () => {
      const env = setup();
      const submitted: { values: FormValues; native: NativeSnapshot }[] = [];
      const changes: unknown[] = [];
      const deferred: string[] = [];
      const record: ChangeRecorder = value => { changes.push(value); };
      const onSubmit = (values: FormValues, native: NativeSnapshot) => { submitted.push({ values, native }); };
      const render = async (locked: boolean) => {
        await act(async () => env.root.render(<Page spec={spec} mode={mode} locked={locked} record={record} onSubmit={onSubmit} />));
        await flush();
      };
      const submit = async () => {
        const before = submitted.length;
        await act(async () => { form().dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
        await flush();
        assert.equal(submitted.length, before + 1, "submit fires onSubmit exactly once");
        return submitted.at(-1)!;
      };
      const agent = () => {
        const found = agentEntry();
        assert.equal(found.length, spec.agentValue === undefined ? 0 : 1, "agent registration matches the declared coverage");
        return found[0];
      };
      const expectState = (disabled: boolean) => {
        const targets = spec.targets();
        assert.ok(targets.length > 0, "the control rendered an interactive element");
        for (const target of targets) assert.equal(isDisabledUi(target), disabled, `UI disabled=${disabled}`);
        // Reported at the end so the later checks (the agent actually editing) still run.
        if (spec.agentValue !== undefined && (agent().disabled === true) !== disabled) deferred.push(`agent effective disabled should be ${disabled}`);
      };
      const attemptChange = async () => {
        if (spec.agentValue !== undefined) await act(async () => agent().set(spec.agentValue!));
        else await spec.interact!(spec.targets());
        await flush();
      };
      const expectSubmitted = async (native: string[], typed: unknown) => {
        const result = await submit();
        assert.deepEqual(result.native.entries, native, "native FormData");
        assert.deepEqual(result.native.sentinel, ["ok"], "an enabled field still submits");
        assert.equal(result.values.sentinel, "ok");
        if (native.length === 0 && typed === undefined) assert.equal(Object.hasOwn(result.values, NAME), false, "disabled field is absent from Form.onSubmit");
        else assert.deepEqual(result.values[NAME], typed, "typed Form.onSubmit value");
      };
      const expectEditableAndChange = async () => {
        expectState(false);
        if (spec.agentValue !== undefined) assert.deepEqual(agent().value, spec.agentInitial, "value untouched");
        assert.deepEqual(changes, [], "no callback before the change");
        await expectSubmitted(spec.initial.native, spec.initial.typed);
        await attemptChange();
        assert.deepEqual(changes, [spec.changed.callback], "exactly one callback with the new value");
        await expectSubmitted(spec.changed.native, spec.changed.typed);
      };
      try {
        await render(mode !== "normal");
        if (mode === "normal") {
          await expectEditableAndChange();
          assert.deepEqual(deferred, []);
          return;
        }
        expectState(true);
        await attemptChange();
        assert.deepEqual(changes, [], "a disabled control fires no callback");
        if (spec.agentValue !== undefined) assert.deepEqual(agent().value, spec.agentInitial, "a disabled control keeps its value");
        await expectSubmitted([], undefined);
        await render(false);
        await expectEditableAndChange();
        assert.deepEqual(deferred, []);
      } finally { await env.cleanup(); }
    });
  }
}
