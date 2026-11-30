import assert from "node:assert/strict";
import { act, useState, type Key } from "react";
import { agentControls, isAgentChange, type AgentFieldControl, type AgentTableControl } from "../src/lib/agent-control";
import { DataTable } from "../src/components/ui/data-table";
import { CheckboxGroup, RadioGroup } from "../src/components/ui/forms/choice-groups";
import { SelectOption } from "../src/components/ui/forms/select-option";
import { Toggle } from "../src/components/ui/forms/selection-control";
import { flush, setup } from "./helpers/dom";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const ROLES = [{ value: "owner", label: "管理员" }, { value: "member", label: "成员" }];
const control = (kind: string, index = 0) => agentControls().filter(entry => entry.control.kind === kind)[index];
const field = (kind: string, index = 0) => control(kind, index).control as AgentFieldControl;
async function set(kind: string, value: string | string[] | boolean, index = 0) {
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
