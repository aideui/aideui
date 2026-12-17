import assert from "node:assert/strict";
import { act } from "react";
import { CalendarDayCell } from "../src/components/ui/calendar-day-cell";
import { CalendarWeekRow } from "../src/components/ui/calendar-week-row";
import { SmallDailyCalendar } from "../src/components/ui/small-daily-calendar";
import { Checklist } from "../src/components/ui/checklist";
import { TableCell, CellCode, CellFile, CellImageText, CellKebabMenu, CellLink, CellMuted, CellProgressBar, CellProgressValue, CellRating, CellStatusDot, CellText, CellTextSubtitle } from "../src/components/ui/data-table";
import { FilterGroup } from "../src/components/ui/filter-group";
import { FilterPanel } from "../src/components/ui/filter-panel";
import { Fieldset } from "../src/components/ui/forms/form";
import { FileInput } from "../src/components/ui/forms/file-input";
import { FileUpload } from "../src/components/ui/forms/file-upload";
import { MediaUpload, ProfileImgUpload } from "../src/components/ui/forms/media-upload";
import { ColorPicker, IconPicker, IconSelector } from "../src/components/ui/forms/icon-selector";
import { Autocomplete } from "../src/components/ui/forms/autocomplete";
import { OtpInput } from "../src/components/ui/otp-input";
import { TextField } from "../src/components/ui/forms/text-field";
import { RadioButton } from "../src/components/ui/forms/selection-control";
import { TextFieldSelectSuffix } from "../src/components/ui/forms/text-field-select";
import { ToolbarActions, ToolbarPillTabs, ToolbarSearchInput } from "../src/components/ui/toolbar";
import { click, flush, setup, type } from "./helpers/dom";
import { test } from "./helpers/test";

function button(label: string) {
  const node = Array.from(document.querySelectorAll("button")).find(b => b.textContent?.trim() === label || b.getAttribute("aria-label") === label);
  assert.ok(node, label);
  return node;
}

test("calendar overflow never submits the host form, and counts only hidden events", async () => {
  const env = setup();
  const calls: string[] = [];
  try {
    await act(() => env.root.render(<form onSubmit={event => { event.preventDefault(); calls.push("submit"); }}>
      <CalendarDayCell day={3} events={[{ label: "first", color: "blue" }, { label: "hidden", color: "blue" }]} maxVisible={1} onMoreClick={() => calls.push("more")} />
      <CalendarWeekRow time="09:00" events={[{ label: "Monday", color: "green" }]} />
      <SmallDailyCalendar events={[{ title: "sync", timeRange: "10–11", startHour: 10, duration: 1 }]} onMenuClick={() => calls.push("menu")} />
    </form>));
    await click(button("还有 1 项"));
    await click(button("更多操作"));
    assert.deepEqual(calls, ["more", "menu"]);
    assert.match(document.body.textContent!, /first.*09:00.*Monday.*sync/);
    assert.ok(!document.body.textContent!.includes("hidden"));
    await act(() => env.root.render(<CalendarDayCell day={3} events={[{ label: "entry", color: "blue" }]} maxVisible={-3} />));
    assert.match(document.body.textContent!, /还有 1 项/);
    assert.ok(button("还有 1 项").disabled);
  } finally { await env.cleanup(); }
});

test("table cells preserve values and expose named independent actions", async () => {
  const env = setup();
  const calls: string[] = [];
  try {
    await act(() => env.root.render(<>
      <TableCell variant="header" sortable onSort={() => calls.push("sort")}>Amount</TableCell>
      <CellKebabMenu onClick={() => calls.push("more")} /><CellLink label="Open" onClick={() => calls.push("open")} />
      <CellText>sample</CellText><CellMuted>hint</CellMuted><CellTextSubtitle title="first" subtitle="second" />
      <CellImageText src="/photo" title="item" subtitle="owner" /><CellCode code="SKU-0" />
      <CellFile name="file.pdf" size="2 MB" /><CellRating score={0} /><CellStatusDot label="accepted" />
      <CellProgressValue value="34" badge="+7" /><CellProgressBar value="finished" percent={68} />
    </>));
    assert.match(document.body.textContent!, /samplehintfirstseconditemownerSKU-0file.pdf2 MB0accepted34\+7/);
    assert.match(document.body.textContent!, /68%/);
    for (const name of ["排序 Amount", "更多操作", "Open"]) await click(button(name));
    assert.deepEqual(calls, ["sort", "more", "open"]);
  } finally { await env.cleanup(); }
});

test("checklist moves settled tasks by id and preserves their checkbox state", async () => {
  const env = setup();
  try {
    await act(() => env.root.render(<Checklist motion="none" defaultTasks={[{ id: "a", label: "First" }, { id: "b", label: "Next" }]} />));
    const first = button("First");
    await click(first);
    await flush();
    assert.equal(first.getAttribute("aria-checked"), "true");
    assert.deepEqual(Array.from(document.querySelectorAll("li"), item => item.textContent), ["Next", "First"]);
    await click(first);
    assert.equal(first.getAttribute("aria-checked"), "false");
    assert.equal(document.querySelector("li")?.textContent, "First");
  } finally { await env.cleanup(); }
});

test("filter controls and toolbar submit the live input and keep callbacks independent", async () => {
  const env = setup();
  const calls: string[] = [];
  try {
    await act(() => env.root.render(<>
      <ToolbarActions><ToolbarSearchInput onSubmit={value => calls.push(value)} />
        <ToolbarPillTabs tabs={[{ label: "All", active: true }, { label: "Open" }]} onChange={index => calls.push(String(index))} />
      </ToolbarActions>
      <FilterPanel onReset={() => calls.push("reset")} onCancel={() => calls.push("cancel")} onApply={() => calls.push("apply")}>
        <FilterGroup title="Status" content={{ type: "checkbox", options: [{ value: "resolved", label: "Done" }], onToggle: (id, checked) => calls.push(id + checked) }} />
      </FilterPanel>
    </>));
    await type(document.querySelector("input[type=search]")!, "needle");
    await act(() => document.querySelector("form")!.requestSubmit());
    await click(button("Open"));
    assert.equal(button("All").getAttribute("aria-pressed"), "true");
    await click(document.querySelector('[role="checkbox"]')!);
    for (const name of ["重置", "取消", "应用筛选"]) await click(button(name));
    assert.deepEqual(calls, ["needle", "1", "resolvedtrue", "reset", "cancel", "apply"]);
  } finally { await env.cleanup(); }
});

test("file and media controls expose retry, errors and progress and suppress drops when disabled", async () => {
  const env = setup();
  const calls: string[] = [];
  const upload = (files: FileList) => calls.push(files[0].name);
  const content = (disabled: boolean) => <Fieldset legend="Files" disabled={disabled}>
    <FileInput />
    <FileUpload files={[{ id: "d", name: "docs.PDF", size: "1 MB", state: "error" }]} onUpload={upload} onRetry={id => calls.push(id)} />
    <MediaUpload items={[{ id: "m", src: "/m", state: "error" }, { id: "p", src: "/p", state: "uploading", progress: 125 }]} onRemove={id => calls.push(id)} onUpload={upload} />
    <ProfileImgUpload onUpload={upload} />
  </Fieldset>;
  try {
    await act(() => env.root.render(content(false)));
    assert.ok(document.querySelector('img[alt="pdf"]')?.getAttribute("src")?.startsWith("data:"));
    await click(button("重试上传 docs.PDF"));
    await click(button("移除上传失败的图片 1"));
    assert.equal(document.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow"), "100");
    const inputs = [...document.querySelectorAll<HTMLInputElement>('input[type="file"]')];
    const files = [new window.File(["photo"], "photo.png")];
    for (const input of inputs.slice(1)) {
      Object.defineProperty(input, "files", { value: files });
      await act(() => { input.dispatchEvent(new Event("change", { bubbles: true })); });
    }
    await act(() => env.root.render(content(true)));
    for (const input of inputs) {
      assert.ok(input.disabled);
      const drop = Object.assign(new Event("drop", { bubbles: true, cancelable: true }), { dataTransfer: { files } });
      await act(() => { input.dispatchEvent(drop); });
    }
    assert.deepEqual(calls, ["d", "m", "photo.png", "photo.png", "photo.png"]);
  } finally { await env.cleanup(); }
});

test("icon, color, radio and suffix selection respect disabled fieldsets", async () => {
  const env = setup();
  const calls: number[] = [];
  const render = (disabled: boolean) => act(() => env.root.render(<Fieldset legend="Pick" disabled={disabled}>
    <ColorPicker colors={["red", "blue"]} selectedIndex={0} onChange={id => calls.push(id)} />
    <IconPicker icons={["A", "B"]} labels={["Alpha", "Bravo"]} onChange={id => calls.push(id)} />
    <IconSelector icons={["A"]} onChange={id => calls.push(id)} />
    <RadioButton ariaLabel="Mode" onChange={v => calls.push(Number(v))} />
    <TextFieldSelectSuffix value="USD" options={["USD", "EUR"]} onChange={v => calls.push(v === "EUR" ? 2 : 0)} />
  </Fieldset>));
  try {
    await render(false);
    assert.equal(button("颜色 1").getAttribute("aria-pressed"), "true");
    for (const name of ["颜色 2", "Alpha", "Mode", "USD"]) await click(button(name));
    await click([...document.querySelectorAll('[role="option"]')].find(node => node.textContent === "EUR")!);
    await render(true);
    for (const name of ["颜色 2", "Alpha", "Mode", "USD", "选择"]) {
      const node = button(name);
      assert.ok(node.disabled || node.getAttribute("aria-disabled") === "true", name);
      await click(node);
    }
    assert.deepEqual(calls, [1, 0, 1, 2]);
  } finally { await env.cleanup(); }
});

test("disabling a form stops OTP, checklist and suggestion input and never reopens stale options", async () => {
  const env = setup();
  const render = (disabled: boolean) => act(() => env.root.render(<Fieldset legend="Access" disabled={disabled}>
    <Autocomplete label="City" options={["Berlin", "Bern"]} />
    <OtpInput length={4} inputLabel="Access code" />
    <Checklist defaultTasks={[{ id: "task", label: "Task" }]} />
  </Fieldset>));
  try {
    await render(false);
    const slots = document.querySelectorAll(".forge-otp__field");
    assert.equal(document.getElementById(slots[0].getAttribute("aria-labelledby")!)?.textContent, "Access code");
    assert.equal(slots[1].getAttribute("aria-label"), "Access code 2/4");
    await type(document.querySelector<HTMLInputElement>('[role="combobox"]')!, "Ber");
    assert.ok(document.querySelector('[role="option"]'));
    await render(true);
    await flush();
    assert.equal(document.querySelector('[role="option"]'), null);
    assert.ok(document.querySelector("[data-status][data-disabled]"));
    assert.ok(button("Task").disabled);
    assert.ok(document.querySelector<HTMLInputElement>('[role="combobox"]')!.disabled);
    await render(false);
    await flush();
    assert.equal(document.querySelector('[role="option"]'), null);
    assert.ok(!button("Task").disabled);
    await act(() => env.root.render(<TextField disabled suffix={<TextFieldSelectSuffix value="USD" options={["USD", "EUR"]} />} />));
    assert.ok(button("USD").disabled);
  } finally { await env.cleanup(); }
});
