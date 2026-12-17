import assert from "node:assert/strict";
import { test } from "./helpers/test";
import { act, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Checkbox, CheckboxControl } from "../src";
import { setup, click, press, flush } from "./helpers/dom";
import { CopyButton } from "../src/components/ui/data-display";
import { DescriptionItem } from "../src/components/ui/list-item";
import { DropdownDivider, DropdownPanel } from "../src/components/ui/dropdown-panel";
import { LoadingOverlay } from "../src/components/ui/feedback";
import { Folder } from "../src/components/ui/folder";
import { FolderFloat } from "../src/components/ui/folder-float";
import { IconTrigger } from "../src/components/ui/icon-trigger";
import { ImageGrid } from "../src/components/ui/image-grid";
import { StyledLink } from "../src/components/ui/link";
import { ListGroup } from "../src/components/ui/list-group";
import { NotificationItem } from "../src/components/ui/notification-item";
import { PageDot } from "../src/components/ui/page-dot";
import { SidebarMenu } from "../src/components/ui/sidebar-menu";
import { Stepper } from "../src/components/ui/stepper";
import { TooltipBubble } from "../src/components/ui/tooltip";
import { TopBar } from "../src/components/ui/topbar";

const button = (selector = "button") => document.querySelector<HTMLButtonElement>(selector)!;
async function mount() {
  const env = setup();
  return { ...env, render: async (ui: ReactNode) => { await act(async () => env.root.render(ui)); await flush(); } };
}

test("folder disclosure precedes its files, requests controlled dismissal, and stays quiet while disabled", async t => {
  const env = await mount();
  t.after(env.cleanup);
  const changes: boolean[] = [];
  const view = (disabled = false) => env.render(<Folder label="资料" open disabled={disabled} items={[{ label: "文件" }]} onOpenChange={open => changes.push(open)} />);
  await view();
  const trigger = button("[aria-expanded]");
  assert.ok(trigger === button(), "forward Tab from the trigger must reach files");
  const item = button('[aria-hidden="false"]');
  item.focus();
  await press(item, "Escape");
  assert.ok(document.activeElement === trigger);
  assert.deepEqual(changes, [false]);
  await click(document.body);
  assert.deepEqual(changes, [false, false]);
  await view(true);
  assert.ok(trigger.disabled && item.disabled);
  await click(document.body);
  assert.equal(changes.length, 2);
});

test("FolderFloat returns focus after selection and only handles Escape while open", async t => {
  const env = await mount();
  t.after(env.cleanup);
  const selected: string[] = [];
  let escaped = 0;
  await env.render(<div onKeyDown={event => { if (event.key === "Escape") escaped++; }}>
    <FolderFloat trigger="click" label="便签" items={[{ id: "b", label: "第二条" }]} onSelect={id => selected.push(id)} />
  </div>);
  const trigger = button("[aria-expanded]");
  await click(trigger);
  assert.ok(trigger === button());
  const note = button('[aria-hidden="false"]');
  note.focus();
  await click(note);
  assert.deepEqual(selected, ["b"]);
  assert.ok(document.activeElement === trigger && note.disabled);
  await click(trigger);
  await press(note, "Escape");
  assert.equal(escaped, 0);
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
  await press(trigger, "Escape");
  assert.equal(escaped, 1);
});

test("clipboard denial cleans up, announces failure, and stale completions cannot mark another value as copied", async t => {
  const env = await mount();
  t.after(env.cleanup);
  const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  t.after(() => { if (original) Object.defineProperty(navigator, "clipboard", original); else Reflect.deleteProperty(navigator, "clipboard"); });
  let finish!: () => void;
  const writes: string[] = [], copied: string[] = [];
  const writeText = (value: string) => {
    writes.push(value);
    if (value === "denied") return Promise.reject(new Error("blocked"));
    if (value === "slow") return new Promise<void>(resolve => { finish = resolve; });
    return Promise.resolve();
  };
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  const view = (value: string) => env.render(<CopyButton value={value} onCopy={v => copied.push(v)} />);
  await view("denied");
  button().focus();
  await click(button());
  assert.equal(document.querySelector("textarea"), null);
  assert.match(document.querySelector('[role="status"]')!.textContent!, /失败/);
  assert.ok(document.activeElement === button());
  await view("slow");
  await click(button());
  await click(button());
  assert.deepEqual(writes, ["denied", "slow"]);
  await view("fresh");
  await act(async () => finish());
  assert.ok(!document.body.textContent!.includes("已复制"));
  await click(button());
  assert.deepEqual(copied, ["fresh"]);
  assert.ok(document.body.textContent!.includes("已复制"));
  await view("next");
  assert.ok(!document.body.textContent!.includes("已复制"));
});

test("LoadingOverlay blocks keyboard access while keeping the same child mounted", async t => {
  const env = await mount();
  t.after(env.cleanup);
  const view = (loading: boolean) => env.render(<LoadingOverlay loading={loading} label="正在加载"><input defaultValue="草稿" /></LoadingOverlay>);
  await view(false);
  const input = document.querySelector("input")!;
  await view(true);
  assert.ok(input.closest("[inert]"));
  assert.ok(input.closest('[aria-busy="true"]'));
  assert.ok(!document.querySelector('[role="status"]')?.closest("[inert]"));
  await view(false);
  assert.equal(input.closest("[inert]"), null);
  assert.ok(input === document.querySelector("input"));
});

test("step marker, current step and progress semantics agree on out-of-range and non-finite input", () => {
  const items = [{ id: "a", label: "First" }, { id: "b", label: "Last" }];
  for (const [value, current] of [[99, "Last"], [-1, "First"], [NaN, "First"]] as const) {
    const html = renderToStaticMarkup(<Stepper items={items} current={value} indicator="v" />);
    assert.equal(html.match(/aria-current="step"/g)?.length, 1);
    assert.ok(html.split('aria-current="step"')[1].split("</li>")[0].includes(current));
    assert.doesNotMatch(html, /NaN/);
  }
  assert.match(renderToStaticMarkup(<TopBar value={130} />), /aria-valuenow="100"/);
  assert.doesNotMatch(renderToStaticMarkup(<TopBar value={NaN} />), /NaN/);
  assert.match(renderToStaticMarkup(<PageDot active>2</PageDot>), /aria-current="page"/);
});

test("static links and images expose no fake action or zero overflow count", () => {
  const html = renderToStaticMarkup(<><StyledLink href="/target" disabled>锁定</StyledLink><ImageGrid images={[]} overflowCount={0} /></>);
  assert.doesNotMatch(html, /href=|>0<|<img/);
  assert.match(html, /aria-disabled="true"/);
  assert.match(renderToStaticMarkup(<StyledLink href="/target">打开</StyledLink>), /href="\/target"/);
  assert.match(renderToStaticMarkup(<ImageGrid images={["/one.png"]} overflowCount={3} />), /\+3/);
  assert.match(renderToStaticMarkup(<TooltipBubble content="帮助" />), /帮助/);
});

test("read-only sidebar and list omit dead actions; list recovers from an obsolete tab key", async t => {
  const env = await mount();
  t.after(env.cleanup);
  await env.render(<><SidebarMenu mainMenuItems={[]} /><SidebarMenu mode="minimized" mainMenuItems={[]} /><ListGroup title="记录" closable items="一条" /></>);
  assert.equal(document.querySelectorAll('button[aria-label="关闭"],button[aria-label="展开"],button[aria-label="收起"]').length, 0);
  const tabs = [{ label: "第一", value: "a" }, { label: "第二", value: "b" }];
  const selected: string[] = [];
  await env.render(<ListGroup title="记录" activeTab="removed" tabs={tabs} items="详情" onTabChange={key => selected.push(key)} />);
  assert.equal(document.querySelector('[aria-selected="true"]')?.textContent, "第一");
  await click(document.querySelectorAll('[role="tab"]')[1]);
  assert.deepEqual(selected, ["b"]);
});

test("notification action, description slot and dropdown divider preserve names and form boundaries", async t => {
  const env = await mount();
  t.after(env.cleanup);
  let reads = 0, submits = 0;
  await env.render(<form onSubmit={event => { event.preventDefault(); submits++; }}>
    <DropdownPanel><DescriptionItem label="编号" content="A1" /><DropdownDivider />
      <NotificationItem title="消息" unread onMarkRead={() => { reads++; }} />
      <NotificationItem title="已读" />
    </DropdownPanel>
  </form>);
  assert.equal(document.querySelectorAll("button").length, 1);
  assert.ok(document.body.textContent?.includes("A1"));
  assert.ok(document.querySelector('[role="separator"]'));
  await click(button());
  assert.deepEqual([reads, submits], [1, 0]);
});

test("IconTrigger moves focus to an enabled selection and Escape returns to the trigger", async t => {
  const env = await mount();
  t.after(env.cleanup);
  await env.render(<IconTrigger icon="+" ariaLabel="选择" initialFocus="selected" panel={<><button role="checkbox" disabled aria-checked="true">锁定</button><button>可用</button></>} />);
  const trigger = button();
  trigger.focus();
  await click(trigger);
  assert.equal(document.activeElement?.textContent, "可用");
  await press(document.activeElement!, "Escape");
  assert.ok(document.activeElement === trigger);
});

test("public CheckboxControl remains an alias of Checkbox", () => {
  assert.equal(CheckboxControl, Checkbox);
});
