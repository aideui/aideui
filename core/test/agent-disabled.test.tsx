import assert from "node:assert/strict";
import { act, useState } from "react";
import { agentControls, type AgentFieldControl } from "../src/lib/agent-control";
import { Checkbox } from "../src/components/ui/checkbox";
import { RatingStars } from "../src/components/ui/rating-stars";
import { ToggleGroup } from "../src/components/ui/forms/choice-groups";
import { Datepicker } from "../src/components/ui/forms/datepicker";
import { Fieldset, FormField } from "../src/components/ui/forms/form";
import { TagInput } from "../src/components/ui/forms/tag-input";
import { Toggle } from "../src/components/ui/forms/selection-control";
import { Transfer } from "../src/components/ui/forms/transfer";
import { flush, setup } from "./helpers/dom";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const fields = (kind: string) => agentControls().map(entry => entry.control).filter((control): control is AgentFieldControl => control.kind === kind);
const day = (year: number, month: number, date: number) => new Date(year, month - 1, date);
const VIEWS = [{ value: "list", label: "列表" }, { value: "grid", label: "网格" }, { value: "lock", label: "锁定", disabled: true }];
const ITEMS = [{ value: "a", label: "甲" }, { value: "b", label: "乙" }, { value: "c", label: "丙", disabled: true }];

test("agent bridge: a disabled Fieldset or FormField holds back extra registered controls, stale handles included, and lets go when enabled", async () => {
  const env = setup();
  const log: string[] = [];
  function Page({ locked, nestedLocked = false }: { locked: boolean; nestedLocked?: boolean }) {
    const [view, setView] = useState<string | null>("list");
    const [marks, setMarks] = useState<string[]>(["list"]);
    const [stars, setStars] = useState(2);
    const [tags, setTags] = useState<string[]>(["x"]);
    const [chosen, setChosen] = useState<string[]>(["c"]);
    const [on, setOn] = useState(false);
    const [checked, setChecked] = useState(false);
    const [date, setDate] = useState<Date | undefined>(day(2026, 1, 5));
    const [range, setRange] = useState<[Date, Date | null] | undefined>([day(2026, 1, 5), day(2026, 1, 9)]);
    const record = <T,>(name: string, apply: (value: T) => void) => (value: T) => { log.push(name); apply(value); };
    return (
      <>
        <Fieldset legend="外层" disabled={locked}>
          <ToggleGroup ariaLabel="视图" options={VIEWS} value={view} onChange={record("view", setView)} />
          <ToggleGroup ariaLabel="标记" multiple options={VIEWS} value={marks} onChange={record("marks", setMarks)} />
          <RatingStars value={stars} onChange={record("stars", setStars)} />
          <Fieldset legend="内层" disabled={nestedLocked}>
            <TagInput label="标签" value={tags} onChange={record("tags", setTags)} />
            <Transfer items={ITEMS} value={chosen} onChange={record("transfer", setChosen)} />
          </Fieldset>
        </Fieldset>
        <FormField name="on" disabled={locked}>
          <Toggle ariaLabel="开关" checked={on} onChange={record("switch", setOn)} />
        </FormField>
        <FormField name="checked" disabled={locked}>
          <Checkbox aria-label="同意" checked={checked} onChange={record("checkbox", setChecked)} />
        </FormField>
        <Fieldset legend="日期" disabled={locked}>
          <Datepicker label="日期" value={date} onChange={record("date", setDate)} />
          <Datepicker label="区间" mode="range" rangeStart={range?.[0]} rangeEnd={range?.[1] ?? undefined} onRangeChange={(start, end) => { log.push("range"); setRange([start, end]); }} />
        </Fieldset>
      </>
    );
  }
  try {
    await act(async () => env.root.render(<Page locked />));
    await flush();
    const kinds = ["radio", "checkboxes", "rating", "tags", "transfer", "switch", "checkbox", "date", "daterange"];
    const stale = Object.fromEntries(kinds.map(kind => [kind, fields(kind)[0]]));
    for (const kind of kinds) assert.ok(stale[kind], `${kind} is registered`);
    const attempts: Record<string, string | string[] | boolean | number> = {
      radio: "grid", checkboxes: ["list", "grid"], rating: 5, tags: ["x", "y"], transfer: ["a", "c"], switch: true, checkbox: true, date: "2026-02-01", daterange: ["2026-02-01", "2026-02-03"],
    };
    const attempt = async (handle: (kind: string) => AgentFieldControl) => {
      for (const kind of kinds) await act(async () => handle(kind).set(attempts[kind]));
      await flush();
    };

    assert.deepEqual(kinds.filter(kind => fields(kind)[0].disabled !== true), [], "every control reports disabled under a disabled parent");
    await attempt(kind => stale[kind]);
    await attempt(kind => fields(kind)[0]);
    assert.deepEqual(log, [], "no change callback fires while a parent is disabled");

    // Unlocking the outer scope leaves the nested fieldset's own state alone; handles from before the re-render still work.
    await act(async () => env.root.render(<Page locked={false} nestedLocked />));
    await flush();
    assert.deepEqual(["tags", "transfer"].filter(kind => fields(kind)[0].disabled !== true), [], "nested Fieldset keeps its controls disabled");
    assert.deepEqual(kinds.filter(kind => !["tags", "transfer"].includes(kind) && fields(kind)[0].disabled), [], "the rest are enabled again");
    await act(async () => { stale.tags.set(["x", "y"]); stale.transfer.set(["a", "c"]); });
    assert.deepEqual(log, [], "the nested fieldset still blocks its controls");

    await act(async () => env.root.render(<Page locked={false} />));
    await flush();
    await attempt(kind => stale[kind]);
    assert.deepEqual(log, ["view", "marks", "stars", "tags", "transfer", "switch", "checkbox", "date", "range"], "every control writes again through its retained handle");
    assert.equal(fields("radio")[0].value, "grid");
    // A disabled option keeps its state: "lock" is refused for the single group; a chosen disabled item stays chosen in Transfer.
    assert.deepEqual([...(fields("transfer")[0].value as string[])].sort(), ["a", "c"]);
    assert.deepEqual(fields("daterange")[0].value, ["2026-02-01", "2026-02-03"]);
  } finally { await env.cleanup(); }
});

test("agent bridge: disabled options stay put while a parent scope is open or locked", async () => {
  const env = setup();
  const changes: Array<string | string[] | null> = [];
  function Page({ locked }: { locked: boolean }) {
    return (
      <Fieldset legend="视图" disabled={locked}>
        <ToggleGroup ariaLabel="单选" options={VIEWS} defaultValue="list" onChange={value => changes.push(value)} />
        <ToggleGroup ariaLabel="多选" multiple options={[{ value: "list", label: "列表", disabled: true }, ...VIEWS.slice(1, 2)]} defaultValue={["list"]} onChange={value => changes.push(value)} />
      </Fieldset>
    );
  }
  try {
    await act(async () => env.root.render(<Page locked={false} />));
    await flush();
    const [single, multi] = [fields("radio")[0], fields("checkboxes")[0]];
    await act(async () => single.set("lock"));
    assert.deepEqual(changes, [], "a disabled single option is refused");
    await act(async () => multi.set(["grid"]));
    await flush();
    assert.deepEqual([...(multi.value as string[])], ["list"], "the handle snapshot is not mutated");
    assert.deepEqual([...(fields("checkboxes")[0].value as string[])].sort(), ["grid", "list"], "a chosen disabled option survives a rewrite");
    changes.length = 0;
    await act(async () => env.root.render(<Page locked />));
    await flush();
    await act(async () => { single.set("grid"); multi.set(["grid"]); });
    assert.deepEqual(changes, [], "locking blocks the same handles");
  } finally { await env.cleanup(); }
});
