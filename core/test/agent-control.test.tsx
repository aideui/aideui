import assert from "node:assert/strict";
import { act, useState, type Key } from "react";
import { agentControls, isAgentChange, type AgentFieldControl, type AgentTableControl } from "../src/lib/agent-control";
import { DataTable } from "../src/components/ui/data-table";
import { CheckboxGroup, RadioGroup } from "../src/components/ui/forms/choice-groups";
import { SelectOption } from "../src/components/ui/forms/select-option";
import { Toggle } from "../src/components/ui/forms/selection-control";
import { Checkbox } from "../src/components/ui/checkbox";
import { RatingStars } from "../src/components/ui/rating-stars";
import { Cascader } from "../src/components/ui/forms/cascader";
import { Combobox } from "../src/components/ui/forms/combobox";
import { DateTimePicker } from "../src/components/ui/forms/date-time-picker";
import { Datepicker } from "../src/components/ui/forms/datepicker";
import { NumberField } from "../src/components/ui/forms/number-field";
import { PeriodPicker } from "../src/components/ui/forms/period-picker";
import { Slider } from "../src/components/ui/forms/slider";
import { TagInput } from "../src/components/ui/forms/tag-input";
import { TimePicker } from "../src/components/ui/forms/time-picker";
import { Transfer } from "../src/components/ui/forms/transfer";
import { TreeSelect } from "../src/components/ui/forms/tree-select";
import { ToggleGroup } from "../src/components/ui/forms/choice-groups";
import { flush, setup } from "./helpers/dom";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const ROLES = [{ value: "owner", label: "管理员" }, { value: "member", label: "成员" }];
const control = (kind: string, index = 0) => agentControls().filter(entry => entry.control.kind === kind)[index];
const field = (kind: string, index = 0) => control(kind, index).control as AgentFieldControl;
async function set(kind: string, value: string | string[] | boolean | number | number[], index = 0) {
  const entry = control(kind, index).control;
  if (entry.kind === "table") throw new Error("not a field");
  await act(async () => entry.set(value));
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
    assert.deepEqual(field("select").options, ROLES);
    assert.equal(field("select").value, "member");
    assert.equal(control("select").element.getAttribute("role"), "combobox");

    // Reading the registry again between fields sees the re-rendered handler, so the second edit keeps the first.
    await set("select", "owner", 0);
    await set("select", "owner", 1);
    assert.equal(document.getElementById("members")?.textContent, JSON.stringify({ 李雷: "owner", 王芳: "owner" }));
    assert.equal(field("select", 1).value, "owner");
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
    assert.equal(field("select").value, "member", "a refused change is not reported as applied");

    await set("radio", "team");
    assert.equal(field("radio").value, "team");
    assert.equal(document.querySelector('[role="radio"][aria-checked="true"]')?.textContent, "团队");

    await set("checkboxes", ["im"]);
    assert.deepEqual(field("checkboxes").value, ["im"]);

    await set("switch", true);
    assert.equal(field("switch").value, true);
    assert.equal(document.querySelector('[role="switch"]')?.getAttribute("aria-checked"), "true");
    assert.equal(isAgentChange(), false, "attribution ends with the agent's call");

    await act(async () => env.root.render(<></>));
    assert.equal(agentControls().length, 0, "unmounted controls leave the registry");
  } finally {
    await env.cleanup();
  }
});

test("agent bridge: a data table reports columns, selection, sort and page and changes them through its props", async () => {
  const env = setup();
  const PEOPLE = [{ id: "u1", name: "李雷", age: 30 }, { id: "u2", name: "王芳", age: 25 }, { id: "u3", name: "张伟", age: 41 }];
  const sources: boolean[] = [];
  function Page() {
    const [selected, setSelected] = useState<Set<Key>>(new Set());
    const [sort, setSort] = useState<{ key?: string; direction?: "asc" | "desc" }>({});
    const [page, setPage] = useState(1);
    return (
      <DataTable
        title="成员"
        columns={[{ key: "name", header: "姓名", render: (row: (typeof PEOPLE)[number]) => row.name }, { key: "age", header: "年龄", sortable: true, render: row => String(row.age) }]}
        rows={PEOPLE}
        getRowKey={row => row.id}
        showCheckbox
        selectedRowKeys={selected}
        onSelectedRowKeysChange={keys => { sources.push(isAgentChange()); setSelected(keys); }}
        onSort={key => setSort(current => ({ key, direction: current.key === key && current.direction === "asc" ? "desc" : "asc" }))}
        sortColumnKey={sort.key}
        sortDirection={sort.direction}
        showPagination
        currentPage={page}
        totalPages={3}
        onPageChange={setPage}
      />
    );
  }
  const table = () => control("table").control as AgentTableControl;
  try {
    await act(async () => env.root.render(<Page />));
    assert.equal(control("table").element.getAttribute("data-agent-table"), "成员");
    assert.deepEqual(table().columns, [{ key: "name", label: "姓名", sortable: undefined }, { key: "age", label: "年龄", sortable: true }]);
    assert.equal(table().rowCount, 3);
    assert.deepEqual(table().selected, []);
    assert.deepEqual(table().page, { current: 1, total: 3 });
    assert.equal(document.querySelector('tr[data-row-key="u2"] td[data-col-key="name"]')?.textContent, "王芳");

    await act(async () => table().select?.(["u1", "u3", "missing"]));
    await flush();
    assert.deepEqual(table().selected, ["u1", "u3"]);
    assert.deepEqual(sources, [true]);

    await act(async () => table().sortBy?.("age"));
    await act(async () => table().sortBy?.("name"));
    await flush();
    assert.deepEqual(table().sort, { column: "age", direction: "asc" }, "unsortable columns are ignored");

    await act(async () => table().goToPage?.(9));
    await flush();
    assert.deepEqual(table().page, { current: 3, total: 3 }, "pages are clamped to the range");
  } finally {
    await env.cleanup();
  }
});

test("agent bridge: every value component reports and takes its value, uncontrolled, and refuses what its UI would not offer", async () => {
  const env = setup();
  const dates: string[] = [];
  function Calendars() {
    const [day, setDay] = useState<Date | undefined>();
    const [range, setRange] = useState<[Date | undefined, Date | undefined]>([undefined, undefined]);
    return <>
      <Datepicker label="交付日" value={day} onChange={next => { setDay(next); dates.push(next.toDateString()); }} minDate={new Date(2026, 0, 1)} maxDate={new Date(2026, 11, 31)} />
      <Datepicker label="周期" mode="range" rangeStart={range[0]} rangeEnd={range[1]} onRangeChange={(start, end) => setRange([start ?? undefined, end ?? undefined])} />
    </>;
  }
  const kinds = (kind: string) => agentControls().filter(entry => entry.control.kind === kind).length;
  try {
    await act(async () => env.root.render(<>
      <NumberField label="预算" min={0} max={100} />
      <Slider label="音量" min={0} max={100} step={10} />
      <Slider label="价格" defaultValue={[0, 100]} min={0} max={100} />
      <RatingStars value={0} onChange={() => undefined} ariaLabel="满意度" />
      <Checkbox aria-label="同意" checked={false} onChange={() => undefined} />
      <TagInput label="标签" max={2} />
      <Combobox label="城市" options={[{ value: "sz", label: "深圳" }, { value: "gz", label: "广州" }]} />
      <Cascader label="地区" options={[{ value: "gd", label: "广东", children: [{ value: "sz", label: "深圳" }] }]} />
      <TreeSelect multiple label="部门" nodes={[{ id: "rd", label: "研发", children: [{ id: "fe", label: "前端" }, { id: "be", label: "后端" }] }]} />
      <Transfer items={[{ value: "a", label: "甲" }, { value: "b", label: "乙", disabled: true }]} />
      <ToggleGroup ariaLabel="视图" options={[{ value: "list", label: "列表" }, { value: "board", label: "看板" }]} />
      <DateTimePicker label="开会" />
      <TimePicker label="提醒" step={15} />
      <PeriodPicker label="季度" granularity="quarter" />
      <Calendars />
    </>));
    assert.equal(kinds("date"), 4);

    await set("number", 42);
    assert.equal(field("number").value, 42);
    assert.deepEqual([field("number").min, field("number").max], [0, 100]);

    await set("slider", 70);
    assert.equal(field("slider").value, 70);
    await set("range", [20, 80]);
    assert.deepEqual(field("range").value, [20, 80]);
    assert.equal(field("rating").max, 5);

    await set("tags", ["重点", "重点", "复投", "多余"]);
    assert.deepEqual(field("tags").value, ["重点", "复投"], "duplicates go and the list stops at max");

    await set("select", "gz");
    assert.equal(field("select").value, "gz");

    const cascader = field("cascader");
    assert.deepEqual(cascader.options?.map(option => option.label), ["广东 / 深圳"]);
    await set("cascader", cascader.options![0].value);
    assert.equal(field("cascader").value, cascader.options![0].value);

    const tree = field("multiselect");
    assert.deepEqual(tree.options?.map(option => option.label), ["研发", "研发 / 前端", "研发 / 后端"]);
    await set("multiselect", ["rd"]);
    assert.deepEqual(field("multiselect").value, ["rd"], "a parent stands for its whole branch");

    await set("transfer", ["a", "b"]);
    assert.deepEqual(field("transfer").value, [], "moving a disabled item is refused");
    await set("transfer", ["a"]);
    assert.deepEqual(field("transfer").value, ["a"]);

    await set("radio", "board");
    assert.equal(field("radio").value, "board");

    const date = (label: string) => agentControls().map(entry => entry.control as AgentFieldControl).find(item => item.kind === "date" && item.label === label)!;
    await act(async () => date("开会").set("2026-11-30 14:05"));
    await act(async () => date("提醒").set("09:30"));
    await act(async () => date("季度").set("2026-Q4"));
    await act(async () => date("交付日").set("2027-01-01"));
    await act(async () => date("交付日").set("2026-03-05"));
    await flush();
    assert.equal(date("开会").value, "2026-11-30 14:05");
    assert.equal(date("开会").format, "YYYY-MM-DD HH:mm");
    assert.equal(date("提醒").value, "09:30");
    assert.equal(date("季度").value, "2026-Q4");
    assert.equal(date("交付日").value, "2026-03-05");
    assert.equal(dates.length, 1, "a day outside the calendar's range is refused");

    await act(async () => date("提醒").set("09:20"));
    await flush();
    assert.equal(date("提醒").value, "09:30", "a minute the 15-minute columns do not offer is refused");

    await set("daterange", ["2026-11-01", "2026-11-30"]);
    assert.deepEqual(field("daterange").value, ["2026-11-01", "2026-11-30"]);
  } finally {
    await env.cleanup();
  }
});

test("agent bridge: disabled fields and options are out of reach, rewrites are reported, tables only offer what they can do", async () => {
  const env = setup();
  const calls: string[] = [];
  const archived: string[][] = [];
  try {
    await act(async () => env.root.render(<>
      <RadioGroup ariaLabel="锁定" disabled defaultValue="a" options={[{ value: "a", label: "甲" }, { value: "b", label: "乙" }]} onChange={() => calls.push("radio")} />
      <CheckboxGroup ariaLabel="渠道" defaultValue={["mail"]} options={[{ value: "mail", label: "邮件", disabled: true }, { value: "im", label: "飞书" }, { value: "sms", label: "短信", disabled: true }]} />
      <Checkbox aria-label="全选" checked={false} indeterminate onChange={() => undefined} />
      <TreeSelect multiple label="部门" nodes={[{ id: "rd", label: "研发", children: [{ id: "fe", label: "前端" }, { id: "be", label: "后端" }] }]} />
      <TreeSelect multiple label="项目" defaultValue={["a", "x"]} nodes={[{ id: "a", label: "甲" }, { id: "b", label: "乙" }, { id: "x", label: "封存", disabled: true }]} />
      <TreeSelect multiple label="归档" onChange={ids => archived.push(ids)} defaultValue={["a", "x"]} nodes={[{ id: "a", label: "甲" }, { id: "b", label: "乙" }, { id: "x", label: "旧部门", disabled: true, children: [{ id: "x1", label: "一组" }] }]} />
      <DateTimePicker label="开会" step={15} minDate={new Date(2026, 10, 10, 14, 5)} />
      <TagInput label="标签" />
      <DataTable title="只读" columns={[{ key: "name", header: "姓名", render: (row: { id: string }) => row.id }]} rows={[{ id: "u1" }]} getRowKey={row => row.id} showCheckbox />
    </>));
    await set("radio", "b");
    assert.equal(field("radio").value, "a");
    assert.deepEqual(calls, [], "a disabled group does not call onChange");

    await set("checkboxes", ["im", "sms"]);
    assert.deepEqual(field("checkboxes").value, ["mail"], "asking for a disabled option is refused as a whole");
    await set("checkboxes", ["im"]);
    assert.deepEqual(field("checkboxes").value, ["im", "mail"], "a chosen disabled option stays chosen");

    assert.equal(field("checkbox").value, null, "a partly checked box reports no definite value");

    assert.deepEqual(field("multiselect").normalize?.(["fe", "be"]), ["rd"], "a full branch folds into its parent");
    await set("multiselect", ["b"], 1);
    assert.deepEqual([...(field("multiselect", 1).value as string[])].sort(), ["b", "x"], "a chosen disabled node stays chosen");
    await set("multiselect", ["b"], 2);
    assert.deepEqual([...(field("multiselect", 2).value as string[])].sort(), ["b", "x"], "a chosen disabled branch stays chosen");
    assert.deepEqual([...archived[0]].sort(), ["b", "x"], "its children are not added to the value");
    const meeting = field("date");
    await act(async () => meeting.set("2026-11-10 14:05"));
    await flush();
    assert.equal(field("date").value, "2026-11-10 14:05", "the lower bound is pickable even off the step");
    await act(async () => field("date").set("2026-11-10 14:20"));
    await flush();
    assert.equal(field("date").value, "2026-11-10 14:05", "other off-step minutes are refused");
    assert.deepEqual(field("tags").normalize?.([" Beta  ", "Beta", "x"]), ["Beta", "x"]);

    assert.equal((control("table").control as AgentTableControl).select, undefined, "no selection handler, no select");
  } finally {
    await env.cleanup();
  }
});
