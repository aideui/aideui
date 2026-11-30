import { z } from "zod";
import { defineTool, type AgentTool } from "../tool";
import { beginRun, finishStep, pointAt, ripple, setStep, sleep } from "./overlay";
import { columnLabel, controlOf, describe, elementFor, isRisky, isSensitive, peekElement, readPage, tableRows, tableView, validityOf, type PageFieldControl, type PageTableControl } from "./page";

/** 演示给我看: the pointer travels and every step is paced to be followed. 直接帮我做: the same steps, the pointer only hops. */
export type OperateMode = "show" | "direct";

export type PageToolsOptions = {
  mode: OperateMode;
  /** Client-side navigation, e.g. Next.js `router.push`. Defaults to a full page load. */
  navigate?: (path: string) => void;
  /** Include set_fields and operate_table, which act on registered components directly. Default true. */
  fields?: boolean;
};

let queue: Promise<unknown> = Promise.resolve();

// Bumped by cancelPageActions; a running action that sees a newer generation stops.
let generation = 0;

export function cancelPageActions() {
  generation++;
}

function checkpoint(started: number) {
  if (started !== generation) throw new Error("用户已停止操作");
}

// Waits until the page stops changing after an action (renders, route changes, animations).
function settle(quietMs = 200, maxMs = 2000) {
  return new Promise<void>(resolve => {
    let timer = setTimeout(done, quietMs);
    const limit = setTimeout(done, maxMs);
    const observer = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(done, quietMs);
    });
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    function done() {
      observer.disconnect();
      clearTimeout(timer);
      clearTimeout(limit);
      resolve();
    }
  });
}

async function waitForPath(pathname: string, started: number) {
  for (let waited = 0; location.pathname !== pathname && waited < 8000; waited += 100) {
    checkpoint(started);
    await sleep(100);
  }
  if (location.pathname !== pathname) throw new Error(`没能打开 ${pathname}`);
}

function setNativeValue(element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string) {
  // React tracks the value through the prototype setter; assigning `.value` directly is ignored.
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value")?.set;
  if (setter) setter.call(element, value);
  else element.value = value;
  element.dispatchEvent(new Event("input", { bubbles: true }));
}

const TEXT_INPUTS = new Set(["text", "search", "email", "url", "tel", "number", ""]);

function pointerSequence(element: HTMLElement, x: number, y: number) {
  const init = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: 0 };
  element.dispatchEvent(new PointerEvent("pointerdown", { ...init, pointerType: "mouse", isPrimary: true }));
  element.dispatchEvent(new MouseEvent("mousedown", init));
  element.focus({ preventScroll: true });
  element.dispatchEvent(new PointerEvent("pointerup", { ...init, pointerType: "mouse", isPrimary: true }));
  element.dispatchEvent(new MouseEvent("mouseup", init));
  element.click();
}

// Exact text first, then a partial match ("思源黑体" finds "思源黑体 Source Han Sans"). A partial match
// that fits several options is refused rather than guessed ("工程" under both 总部 and 分部).
function pick<T>(items: T[], textOf: (item: T) => string, wanted: string): T {
  const text = (item: T) => textOf(item).replace(/\s+/g, " ").trim();
  const exact = items.filter(item => text(item) === wanted);
  if (exact.length > 1) throw new Error(`有 ${exact.length} 个都叫「${wanted}」的选项，无法区分`);
  if (exact.length) return exact[0];
  const partial = items.filter(item => text(item).includes(wanted) || (text(item) && wanted.includes(text(item))));
  if (partial.length > 1) throw new Error(`「${wanted}」对应多个选项：${partial.map(text).slice(0, 10).join("、")}，请写完整`);
  if (!partial.length) throw new Error(`没有「${wanted}」这个选项，可选：${items.map(text).filter(Boolean).join("、") || "（列表为空）"}`);
  return partial[0];
}

type FieldValue = string | string[] | boolean | number;

// One macrotask through MessageChannel (React's scheduler uses the same, and it is not throttled in
// background tabs), so the app re-renders between fields and change handlers see the previous field.
const nextTask = () => new Promise<void>(resolve => {
  const channel = new MessageChannel();
  channel.port1.onmessage = () => {
    channel.port1.close();
    resolve();
  };
  channel.port2.postMessage(null);
});

const asList = (value: FieldValue) => (Array.isArray(value) ? value : typeof value === "string" ? value.split(/[、,，|｜;；\n]/) : typeof value === "number" ? [String(value)] : []).map(item => item.trim()).filter(Boolean);

// Anything else ("maybe") is refused instead of read as off.
function asBoolean(value: FieldValue) {
  if (typeof value === "boolean") return value;
  const text = String(value).trim();
  if (/^(true|on|yes|1|开|开启|打开|是|启用|勾选|选中)$/i.test(text)) return true;
  if (/^(false|off|no|0|关|关闭|否|停用|禁用|不勾选|取消勾选|未勾选|不选)$/i.test(text)) return false;
  throw new Error(`这里要 true 或 false，「${text}」不明确`);
}

// Options are matched by label (what the model reads on the page) or by value. Paths ("广东 / 深圳")
// also match without their separators ("广东深圳").
function optionValue(control: PageFieldControl, wanted: string) {
  const options = (control.options ?? []).filter(option => !option.disabled);
  const byValue = options.find(option => option.value === wanted);
  if (byValue) return byValue.value;
  const off = (control.options ?? []).find(option => option.disabled && (option.value === wanted || option.label === wanted));
  if (off) throw new Error(`「${off.label}」当前不可选`);
  try {
    return pick(options, option => option.label, wanted).value;
  } catch (error) {
    const bare = (text: string) => text.replace(/[\s/／>＞、,，-]+/g, "");
    const loose = options.filter(option => bare(option.label) === bare(wanted));
    if (loose.length === 1) return loose[0].value;
    throw error;
  }
}

// Numbers as people write them: "1,200", "３", "1.2万", "4.5 星". A percent is read as a fraction
// when the field's range is 0–1. Several numbers ("1-2") are refused rather than cut to the first.
const MULTIPLIERS: Record<string, number> = { 千: 1e3, k: 1e3, 万: 1e4, w: 1e4, 亿: 1e8 };
function asNumber(value: FieldValue, control: PageFieldControl) {
  const min = typeof control.min === "number" ? control.min : undefined;
  const max = typeof control.max === "number" ? control.max : undefined;
  const bounds = min !== undefined || max !== undefined ? `，范围 ${min ?? "不限"}～${max ?? "不限"}` : "";
  // Commas group thousands; a space between digits ("1 2") is two numbers, not twelve.
  const raw = typeof value === "number" ? String(value) : Array.isArray(value) || typeof value === "boolean" ? "" : value.normalize("NFKC").trim();
  // Commas only as thousands separators ("12,345.6"); "1,2345" is not a number.
  if (raw.includes(",") && !/^-?\d{1,3}(,\d{3})+(\.\d+)?(?![\d,.])/.test(raw)) throw new Error(`「${raw}」不是一个数字${bounds}`);
  const text = raw.replace(/,/g, "");
  const found = text.match(/^(-?(?:\d+(?:\.\d+)?|\.\d+))\s*(千|k|万|w|亿)?\s*(%)?([^\d.]*)$/i);
  if (!found) throw new Error(`这里要一个数字${bounds}`);
  let number = Number(found[1]) * (found[2] ? MULTIPLIERS[found[2].toLowerCase()] : 1);
  if (found[3]) {
    if (max === undefined) throw new Error(`「${text}」是百分比，这个控件没有标范围，请直接填数值`);
    if (max <= 1) number /= 100;
  }
  if ((min !== undefined && number < min) || (max !== undefined && number > max)) throw new Error(`${number} 超出范围${bounds}`);
  const step = control.kind === "number" ? undefined : control.step ?? 1;
  const base = min ?? 0;
  if (step && Math.abs((number - base) / step - Math.round((number - base) / step)) > 1e-9) throw new Error(`${number} 不在刻度上，步长 ${step}（从 ${base} 起）`);
  return number;
}

// Two values from an array or one string ("10~20", "2026-11-01 至 2026-11-30").
function asPair(value: FieldValue): [string, string] {
  const parts = Array.isArray(value) ? value : typeof value === "string" ? value.split(/\s*(?:~|～|至|到|—|－|,|，|\s-\s)\s*/) : [];
  const items = parts.map(item => String(item).trim()).filter(Boolean);
  if (items.length !== 2) throw new Error("这里要起止两个值，如 [\"起\", \"止\"]");
  return [items[0], items[1]];
}

const pad = (number: number) => String(number).padStart(2, "0");

/**
 * A date in the control's format from how a model writes it: 2026/11/30, 2026年11月30日 下午2点05分,
 * 2026年第4季度, 14:05. Throws with the format when the text is not a real date.
 */
export function normalizeDate(text: string, format = "YYYY-MM-DD") {
  // Fractions of a second ("14:05:30.000") are not a separate value.
  const source = text.normalize("NFKC").trim().replace(/(\d:\d{2}:\d{2})\.\d+/, "$1");
  const hint = `格式 ${format}`;
  const afternoon = /下午|晚上|傍晚|pm/i.test(source);
  const morning = /上午|凌晨|早上|am/i.test(source);
  const numbers = (source.match(/\d+/g) ?? []).map(Number);
  // More numbers than the format holds ("14:05 and 16:30") is two values, not one.
  const most: Record<string, number> = { YYYY: 1, "YYYY-Qn": 2, "YYYY-MM": 2, "HH:mm": 3, "HH:mm:ss": 3, "YYYY-MM-DD": 3, "YYYY-MM-DD HH:mm": 6, "YYYY-MM-DD HH:mm:ss": 6 };
  if (numbers.length > (most[format] ?? 3)) throw new Error(`「${text}」里有多个值，这里只要一个，${hint}`);
  const time = (values: number[], withSeconds: boolean) => {
    const [given, minute = 0, second = 0] = values;
    if (given === undefined) throw new Error(`缺少时间，${hint}`);
    if (!withSeconds && second) throw new Error(`「${text}」带了秒，这里只到分钟，${hint}`);
    if ((afternoon || morning) && given > 12) throw new Error(`「${text}」不是有效时间，${hint}`);
    // 12 AM is midnight, 12 PM is noon.
    const hour = afternoon && given < 12 ? given + 12 : morning && given === 12 ? 0 : given;
    if (hour > 23 || minute > 59 || second > 59) throw new Error(`「${text}」不是有效时间，${hint}`);
    return withSeconds ? `${pad(hour)}:${pad(minute)}:${pad(second)}` : `${pad(hour)}:${pad(minute)}`;
  };
  const day = ([year, month, date]: number[]) => {
    if (year === undefined || month === undefined || date === undefined || year < 1000) throw new Error(`「${text}」缺少年月日，${hint}`);
    const real = new Date(year, month - 1, date);
    if (month < 1 || month > 12 || real.getDate() !== date) throw new Error(`「${text}」不是有效日期，${hint}`);
    return `${year}-${pad(month)}-${pad(date)}`;
  };
  switch (format) {
    case "YYYY": {
      const year = numbers.find(number => number >= 1000);
      if (!year) throw new Error(`这里要年份，${hint}`);
      return String(year);
    }
    case "YYYY-Qn": {
      const year = numbers.find(number => number >= 1000);
      const quarter = source.match(/(?:Q|第)\s*([1-4])|([1-4])\s*季/i);
      if (!year || !quarter) throw new Error(`这里要年份和季度，${hint}，如 2026-Q4`);
      return `${year}-Q${quarter[1] ?? quarter[2]}`;
    }
    case "YYYY-MM": {
      const [year, month] = numbers;
      if (!year || year < 1000 || !month || month > 12) throw new Error(`这里要年份和月份，${hint}`);
      return `${year}-${pad(month)}`;
    }
    case "HH:mm": case "HH:mm:ss":
      return time(numbers, format === "HH:mm:ss");
    case "YYYY-MM-DD HH:mm": case "YYYY-MM-DD HH:mm:ss":
      if (numbers.length < 4) throw new Error(`这里要日期和时间，${hint}`);
      return `${day(numbers)} ${time(numbers.slice(3), format.endsWith(":ss"))}`;
    default:
      return day(numbers);
  }
}

// Zero-padded values in one format sort as text, so bounds compare without parsing.
function checkBounds(control: PageFieldControl, value: string) {
  const min = control.min === undefined ? undefined : String(control.min);
  const max = control.max === undefined ? undefined : String(control.max);
  if ((min && value < min) || (max && value > max)) throw new Error(`${value} 超出范围 ${min ?? "不限"}～${max ?? "不限"}`);
  return value;
}

const isEmpty = (value: FieldValue) => value === "" || (Array.isArray(value) && !value.length);

/** What setting one field means: the value it should end up with, how to read it back, how to apply it. */
type FieldPlan = { target: unknown; read: () => unknown; show: (value: unknown) => string; apply: () => void; ordered?: boolean };

/** Read back when the control has left the page: nothing can be confirmed. */
const UNREADABLE = Symbol("unreadable");

// Time pickers offer whole steps of minutes (and seconds); other values cannot be picked by hand.
function checkStep(control: PageFieldControl, value: string) {
  const step = control.step;
  const time = value.match(/(\d{2}):(\d{2})(?::(\d{2}))?$/);
  // A picker clamps to its bounds, so a bound off the step can still be picked.
  if (!step || step === 1 || !time || value === control.min || value === control.max) return value;
  if (Number(time[2]) % step || Number(time[3] ?? 0) % step) throw new Error(`${value} 不在可选时间上，分钟${time[3] ? "和秒" : ""}要是 ${step} 的整数倍`);
  return value;
}

function planControl(element: HTMLElement, control: PageFieldControl, value: FieldValue): FieldPlan {
  if (control.disabled) throw new Error("当前不可用");
  const labelOf = (item: unknown) => control.options?.find(option => option.value === item)?.label ?? String(item);
  const joiner = control.kind === "range" ? "～" : control.kind === "daterange" ? " ~ " : "、";
  const show = (current: unknown) => (typeof current === "boolean" ? (current ? (control.kind === "checkbox" ? "已勾选" : "开启") : control.kind === "checkbox" ? "未勾选" : "关闭") : Array.isArray(current) ? current.map(labelOf).join(joiner) || "空" : current == null || current === "" ? (control.kind === "checkbox" ? "半选" : "空") : labelOf(current));
  if (isEmpty(value) && control.clearable === false) throw new Error("这个控件不能清空");
  let target: string | string[] | boolean | number | number[] | null;
  switch (control.kind) {
    case "switch": case "checkbox":
      target = asBoolean(value);
      break;
    case "multiselect": case "checkboxes": case "transfer": {
      // Disabled options keep their state, as they would for the user.
      const kept = (control.options ?? []).filter(option => option.disabled && Array.isArray(control.value) && control.value.map(String).includes(option.value)).map(option => option.value);
      target = [...new Set([...asList(value).filter(item => !kept.includes(item) && !kept.some(key => labelOf(key) === item)).map(item => optionValue(control, item)), ...kept])];
      break;
    }
    case "number":
      target = isEmpty(value) ? null : asNumber(value, control);
      break;
    case "slider": case "rating":
      target = asNumber(value, control);
      break;
    case "range": {
      const [low, high] = asPair(value).map(item => asNumber(item, control));
      if (low > high) throw new Error("起点不能大于终点");
      target = [low, high];
      break;
    }
    case "date":
      target = isEmpty(value) ? "" : checkStep(control, checkBounds(control, normalizeDate(String(value), control.format)));
      break;
    case "daterange": {
      const [start, end] = asPair(value).map(item => checkBounds(control, normalizeDate(item, control.format)));
      if (start > end) throw new Error("开始日期不能晚于结束日期");
      target = [start, end];
      break;
    }
    case "tags": {
      const tags = [...new Set(asList(value))];
      if (control.maxCount !== undefined && tags.length > control.maxCount) throw new Error(`最多 ${control.maxCount} 个标签`);
      target = tags;
      break;
    }
    default:
      if ((typeof value !== "string" && typeof value !== "number") || value === "") {
        // Only a cascader with a clear button takes an empty value; it reads back as no path.
        if (control.kind === "cascader" && value === "") { target = ""; break; }
        throw new Error("这里要一个选项文字");
      }
      target = optionValue(control, String(value));
  }
  // Read through the registry each time: the value and change handler are replaced on every render.
  const now = () => {
    const current = controlOf(element);
    return current && current.kind !== "table" ? current : undefined;
  };
  // A cleared date or number reads back as null; the plan targets that too. When the component rewrites
  // values (a tree folds a full branch into its parent), the readback is checked against its rewrite.
  const rewritten = control.normalize && target !== null ? control.normalize(target) : target;
  const settled = rewritten === "" ? null : rewritten;
  const read = () => {
    const current = now();
    if (!current) return UNREADABLE;
    return current.value === "" || current.value === undefined ? null : current.value;
  };
  return { target: settled, show, read, apply: () => (now() ?? control).set(target ?? ""), ordered: control.kind === "tags" || control.kind === "range" || control.kind === "daterange" };
}

function planNative(element: HTMLElement, value: FieldValue): FieldPlan {
  if (isSensitive(element)) throw new Error("密码、验证码等敏感字段需要用户自己填写");
  if (element.matches(":disabled")) throw new Error("当前不可用");
  const changed = () => element.dispatchEvent(new Event("change", { bubbles: true }));
  if (element instanceof HTMLSelectElement) {
    if (typeof value !== "string") throw new Error("这里要一个选项文字");
    const target = pick([...element.options], item => item.text, value).value;
    const show = (current: unknown) => [...element.options].find(option => option.value === current)?.text.trim() ?? String(current);
    return { target, show, read: () => element.value, apply: () => { setNativeValue(element, target); changed(); } };
  }
  if (element instanceof HTMLInputElement && ["checkbox", "radio"].includes(element.type)) {
    const target = element.type === "radio" || asBoolean(value);
    return { target, show: current => (current ? "已勾选" : "未勾选"), read: () => element.checked, apply: () => element.click() };
  }
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    if (Array.isArray(value)) throw new Error("这里要一段文字");
    const target = String(value);
    return { target, show: current => String(current) || "空", read: () => element.value, apply: () => { setNativeValue(element, target); changed(); } };
  }
  throw new Error("不能直接设值，请用 click 或 type_text");
}

// Selections compare as sets; tags and ranges keep their order.
const sameValue = (left: unknown, right: unknown, ordered = false) => {
  if (left === UNREADABLE || right === UNREADABLE) return false;
  const normal = (value: unknown) => JSON.stringify(Array.isArray(value) && !ordered ? [...value].map(String).sort() : value ?? null);
  return normal(left) === normal(right);
};

/**
 * Waits until `done` holds: a few macrotasks for synchronous re-renders, then polling while the page
 * loads data (sorting or paging often fetches). False when it never held.
 */
async function waitUntil(done: () => boolean, started: number, maxMs = 5000) {
  for (let tick = 0; tick < 40; tick++) {
    if (done()) return true;
    await nextTask();
  }
  for (let waited = 0; waited < maxMs; waited += 50) {
    checkpoint(started);
    if (done()) return true;
    await sleep(50);
  }
  return done();
}

const tableOf = (element: Element) => {
  const control = controlOf(element);
  return control?.kind === "table" ? control : undefined;
};

// Also takes a JSON array sent as a string ('["SO-1", "SO-2"]'), another thing models do.
const rowList = (value: string | string[]) => (Array.isArray(value) ? value : value.split(/[\s、,，|｜]+/)).map(item => item.replace(/^[[\s"'「]+|[\]\s"'」]+$/g, "")).filter(Boolean);
// Only the string "all" selects every row; in a list, "all" is a row key like any other.
const selectAll = (value: string | string[]) => typeof value === "string" && value.trim().toLowerCase() === "all";

const DIRECTION_NAMES = { asc: "升序", desc: "降序" } as const;

// Columns by key or by the label the model read in the table's column list.
function columnOf(control: PageTableControl, wanted: string) {
  return control.columns.find(column => column.key === wanted) ?? pick(control.columns, column => column.label, wanted);
}

// Rows by key, or by the text of one of their cells when exactly one row has it ("李雷").
// A key the table reports wins over cell text, even for a row that is not mounted.
function rowKeysOf(element: Element, wanted: string[], known: Set<string>) {
  const rows = tableRows(element);
  const keys: string[] = [];
  const missing: string[] = [];
  for (const item of wanted) {
    if (known.has(item) || rows.some(row => row.key === item)) {
      keys.push(item);
      continue;
    }
    const byText = rows.filter(row => Object.values(row.cells).includes(item));
    if (byText.length === 1) keys.push(byText[0].key);
    else missing.push(item);
  }
  return { keys, missing };
}

/** Fields whose change commits something (the app marks them), confirmed by the user like risky clicks. */
const needsConfirm = (element: Element | undefined) => Boolean(element?.closest("[data-agent-confirm]"));

const target = { id: z.string().regex(/^e\d+$/, "用 read_page 结果里的编号，如 e12"), name: z.string().min(1).max(60) };

/**
 * Tools that let the agent read the page and operate it like a person: open, click, type, choose,
 * scroll and wait. Every action returns the page as it is afterwards, so the next step is grounded.
 */
export function pageTools({ mode, navigate = path => location.assign(path), fields = true }: PageToolsOptions): AgentTool[] {
  const animate = mode === "show";

  // Actions run one after another even when the model sends several at once: each starts from the
  // page the previous one left, and a stale id fails the name check instead of hitting something else.
  function step(label: string, action: (started: number) => Promise<string>) {
    // Captured when queued, so 停止 also cancels actions still waiting their turn.
    const started = generation;
    const run = queue.then(async () => {
      checkpoint(started);
      beginRun();
      setStep(label);
      try {
        const done = await action(started);
        checkpoint(started);
        await settle();
        return `${done}。页面已更新，下一轮会附上最新页面。`;
      } finally {
        finishStep();
      }
    });
    queue = run.catch(() => undefined);
    return run;
  }

  const tools = [
    defineTool({
      name: "read_page",
      label: "读取页面",
      labelFor: () => "读取页面",
      description: "读取当前页面：地址、标题、各级标题，以及所有可操作元素（[编号] 类型「名称」 状态）。操作页面前先调用；之后每个操作的结果都会带上最新页面。",
      input: z.object({}),
      execute: () => readPage({ controls: fields }),
    }),
    defineTool({
      name: "open_page",
      description: "打开本站的另一个页面，path 是以 / 开头的站内路径。返回打开后的页面。",
      input: z.object({ path: z.string().regex(/^\/(?!\/)\S*$/, "必须是以 / 开头的站内路径") }),
      labelFor: ({ path }) => `打开 ${path}`,
      execute: ({ path }) => step(`打开 ${path}`, async started => {
        const pathname = new URL(path, location.origin).pathname;
        navigate(path);
        await waitForPath(pathname, started);
        if (animate) await sleep(400);
        return `已打开 ${path}`;
      }),
    }),
    defineTool({
      name: "click",
      description: "点击一个元素（按钮、链接、标签页、选项、复选框等）。id 是 read_page 里的编号，name 是它的名称，用来展示给用户。提交、删除、保存等会先请用户确认。",
      input: z.object(target),
      labelFor: ({ name }) => `点击「${name}」`,
      needsApprovalFor: ({ id }) => {
        const element = peekElement(id);
        return element ? isRisky(element) : false;
      },
      execute: ({ id, name }) => step(`点击「${name}」`, async started => {
        const element = elementFor(id, name);
        if (element instanceof HTMLAnchorElement && element.href && element.origin !== location.origin) throw new Error("只能在本站内操作；外部链接请让用户自己打开");
        if (element.matches(":disabled, [aria-disabled='true']")) throw new Error(`${describe(element)} 当前不可用`);
        const rect = await pointAt(element, animate);
        const x = rect.left + Math.min(rect.width / 2, 40);
        const y = rect.top + rect.height / 2;
        await ripple(animate);
        const leaving = element instanceof HTMLAnchorElement && element.href && element.target !== "_blank" && element.pathname !== location.pathname ? element.pathname : undefined;
        pointerSequence(element, x, y);
        if (leaving) await waitForPath(leaving, started);
        return `已点击 ${describe(element)}`;
      }),
    }),
    defineTool({
      name: "type_text",
      description: "在输入框里填写文字（会先清空原内容）。submit 为 true 时填完按回车提交，需要用户确认。密码、验证码等敏感字段不能填。",
      input: z.object({ ...target, text: z.string().max(2000), submit: z.boolean().optional() }),
      labelFor: ({ name, text }) => `在「${name}」填写「${text.length > 16 ? text.slice(0, 16) + "…" : text}」`,
      needsApprovalFor: ({ submit }) => submit === true,
      execute: ({ id, name, text, submit }) => step(`在「${name}」填写`, async started => {
        const element = elementFor(id, name);
        if (isSensitive(element)) throw new Error("密码、验证码等敏感字段需要用户自己填写");
        const editable = element.isContentEditable;
        const textual = element instanceof HTMLTextAreaElement || (element instanceof HTMLInputElement && TEXT_INPUTS.has(element.type));
        if (!editable && !textual && !(element instanceof HTMLInputElement)) throw new Error(`${describe(element)} 不能输入文字`);
        await pointAt(element, animate);
        await ripple(animate);
        element.focus({ preventScroll: true });
        if (editable) {
          document.execCommand("selectAll");
          for (const character of animate ? [...text] : [text]) {
            checkpoint(started);
            document.execCommand("insertText", false, character);
            if (animate) await sleep(Math.min(45, 1500 / text.length));
          }
        } else if (textual) {
          const field = element as HTMLInputElement | HTMLTextAreaElement;
          setNativeValue(field, "");
          if (animate) {
            const characters = [...text];
            for (let index = 1; index <= characters.length; index++) {
              checkpoint(started);
              setNativeValue(field, characters.slice(0, index).join(""));
              await sleep(Math.min(45, 1500 / characters.length));
            }
          } else setNativeValue(field, text);
          field.dispatchEvent(new Event("change", { bubbles: true }));
        } else {
          // color, date, range…: the value is set in one go.
          setNativeValue(element as HTMLInputElement, text);
          element.dispatchEvent(new Event("change", { bubbles: true }));
        }
        if (submit) {
          const enter = new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true });
          const handled = !element.dispatchEvent(enter);
          const form = (element as HTMLInputElement).form;
          if (!handled && form) form.requestSubmit();
        }
        return `已在 ${describe(element)} 填写${submit ? "并提交" : ""}`;
      }),
    }),
    defineTool({
      name: "select_option",
      description: "在下拉框里选择一项，option 是选项文字；会自动打开下拉框再点选项。选项不存在时会返回可选项列表。",
      input: z.object({ ...target, option: z.string().min(1).max(100) }),
      labelFor: ({ name, option }) => `在「${name}」选择「${option}」`,
      execute: ({ id, name, option }) => step(`在「${name}」选择「${option}」`, async started => {
        const element = elementFor(id, name);
        if (element instanceof HTMLSelectElement) {
          const choice = pick([...element.options], item => item.text, option);
          await pointAt(element, animate);
          setNativeValue(element, choice.value);
          element.dispatchEvent(new Event("change", { bubbles: true }));
          return `已选择「${choice.text.trim()}」`;
        }
        if (element.getAttribute("role") !== "combobox" && !element.hasAttribute("aria-haspopup")) throw new Error(`${describe(element)} 不是下拉框`);
        // Custom select: open it, then press the matching option in the list it controls.
        const opener = await pointAt(element, animate);
        if (element.getAttribute("aria-expanded") !== "true") {
          await ripple(animate);
          pointerSequence(element, opener.left + 10, opener.top + opener.height / 2);
          await settle(150, 1000);
        }
        checkpoint(started);
        const list = document.getElementById(element.getAttribute("aria-controls") ?? "") ?? document;
        const choice = pick([...list.querySelectorAll<HTMLElement>("[role='option']")].filter(item => item.getClientRects().length > 0), item => item.textContent ?? "", option);
        const rect = await pointAt(choice, animate);
        await ripple(animate);
        pointerSequence(choice, rect.left + 10, rect.top + rect.height / 2);
        return `已选择「${(choice.textContent ?? "").trim()}」`;
      }),
    }),
    defineTool({
      name: "set_fields",
      description: "一次设置同一页面上的多个表单项，按顺序执行，只返回一次最新页面。适用于标了「可直接设值」的控件和普通输入框、文本框、原生下拉框。每项都会读回核对，结果里 ✗ 的没有生效、! 的校验未通过，要如实处理。value：输入框填文字；下拉框、单选组、级联选择填选项文字；多选下拉框、复选组、穿梭框填选项文字数组（会替换为这组选项）；开关、复选框填 true 或 false；数字输入框、滑块、评分填数字；范围滑块填 [起, 止]；日期、时间、月份、季度、年份按控件标的格式填；日期范围填 [开始, 结束]；标签输入填标签数组（会替换全部标签）；填空字符串表示清空。只填不提交，保存类按钮仍用 click。",
      input: z.object({ fields: z.array(z.object({ ...target, value: z.union([z.string().max(2000), z.number(), z.array(z.union([z.string().max(100), z.number()])).max(50), z.boolean()]) })).min(1).max(30) }),
      labelFor: ({ fields }) => fields.length === 1 ? `设置「${fields[0].name}」` : `设置 ${fields.length} 项：${fields.map(field => field.name).join("、").slice(0, 40)}`,
      needsApprovalFor: ({ fields }) => fields.some(field => needsConfirm(peekElement(field.id))),
      execute: ({ fields }) => step(`设置 ${fields.length} 项`, async started => {
        const results: string[] = [];
        const touched: HTMLElement[] = [];
        for (const field of fields) {
          checkpoint(started);
          try {
            const element = elementFor(field.id, field.name);
            const control = controlOf(element);
            if (control?.kind === "table") throw new Error("这是表格，用 operate_table");
            const value = Array.isArray(field.value) ? field.value.map(String) : field.value;
            const plan = control ? planControl(element, control, value) : planNative(element, typeof value === "number" ? String(value) : value);
            const before = plan.read();
            if (sameValue(before, plan.target, plan.ordered)) {
              results.push(`✓ ${describe(element)} 本来就是「${plan.show(before)}」`);
              continue;
            }
            if (animate) {
              await pointAt(element, animate);
              await ripple(animate);
            }
            plan.apply();
            touched.push(element);
            // Read back after the app re-renders: a parent may refuse the value or rewrite it, and the next
            // field's change handler must already see this one.
            let now = plan.read();
            for (let tick = 0; tick < 40 && !sameValue(now, plan.target, plan.ordered); tick++) {
              await nextTask();
              now = plan.read();
            }
            if (now === UNREADABLE) results.push(`✗「${field.name}」：设置后这个控件不在页面上了，无法确认是否生效`);
            else if (sameValue(now, plan.target, plan.ordered)) results.push(`✓ ${describe(element)} 已设为「${plan.show(now)}」`);
            else if (!sameValue(now, before, plan.ordered)) results.push(`✗「${field.name}」：页面把它改成了「${plan.show(now)}」，不是要设的「${plan.show(plan.target)}」`);
            else results.push(`✗「${field.name}」：没有生效，页面没有接受「${plan.show(plan.target)}」`);
          } catch (error) {
            results.push(`✗「${field.name}」：${(error instanceof Error ? error.message : String(error)).split("\n")[0]}`);
          }
        }
        // Validation runs on change in many forms; report what the fields now say about themselves.
        await nextTask();
        const invalid = touched.flatMap(element => validityOf(element).filter(item => item.startsWith("校验")).map(item => `! ${describe(element)} ${item}`));
        const failed = results.filter(line => line.startsWith("✗")).length;
        if (failed === results.length) throw new Error(`都没有设置成功：\n${results.join("\n")}`);
        const head = failed ? `有 ${failed} 项没有设置成功，其余已设置：` : "已设置：";
        return [head, ...results, ...invalid].join("\n");
      }),
    }),
    defineTool({
      name: "operate_table",
      description: "直接操作标了「可直接选行/排序/翻页」的表格，不用逐个点勾选框、排序按钮和页码。sort：column 填列名，direction 填 asc（升序）或 desc（降序）；page：页码；select：要选中的行（填「行 xxx」里的 xxx），会替换为这组行，传空数组取消选择，传 all（不是数组）选中当前页全部行。按排序→翻页→选行的顺序执行，select 针对的是排序、翻页之后的那一页；要按内容挑行时先排序翻页，看返回的行再选。每项读回核对，✗ 的没有生效，要如实处理。返回操作后的表格。行里的按钮（编辑、删除等）仍用 click。",
      input: z.object({
        ...target,
        sort: z.object({ column: z.string().min(1).max(60), direction: z.enum(["asc", "desc"]) }).optional(),
        page: z.number().int().min(1).optional(),
        // Models often send the keys as one string ("SO-1, SO-2"), so a string is split like a list.
        select: z.union([z.array(z.string().max(100)).max(200), z.string().max(4000)]).optional(),
      }),
      labelFor: ({ name, sort, page, select: given }) => {
        const select = given === undefined ? undefined : selectAll(given) ? "all" : rowList(given);
        return  `操作表格「${name}」：${[sort && `按${sort.column}${DIRECTION_NAMES[sort.direction]}`, page && `第 ${page} 页`, select && (select === "all" ? "全选本页" : select.length ? `选 ${select.length} 行` : "取消选择")].filter(Boolean).join("、")}`;
      },
      needsApprovalFor: ({ id }) => needsConfirm(peekElement(id)),
      execute: ({ id, name, sort, page, select: given }) => step(`操作表格「${name}」`, async started => {
        const element = elementFor(id, name);
        const select = given === undefined ? undefined : selectAll(given) ? "all" : rowList(given);
        const initial = tableOf(element);
        if (!initial) throw new Error(`${describe(element)} 不是可直接操作的表格`);
        if (!sort && page === undefined && !select) throw new Error("sort、page、select 至少要给一项");
        if (animate) {
          await pointAt(element, animate);
          await ripple(animate);
        }
        const current = () => tableOf(element) ?? initial;
        const results: string[] = [];
        const attempt = async (label: string, action: () => Promise<string>) => {
          checkpoint(started);
          try {
            results.push(await action());
          } catch (error) {
            results.push(`✗ ${label}：${(error instanceof Error ? error.message : String(error)).split("\n")[0]}`);
          }
        };
        if (sort) await attempt("排序", async () => {
          const column = columnOf(current(), sort.column);
          const wanted = `按「${column.label}」${DIRECTION_NAMES[sort.direction]}`;
          if (!column.sortable || !current().sortBy) throw new Error(`「${column.label}」不能排序`);
          const matches = () => current().sort?.column === column.key && current().sort?.direction === sort.direction;
          // A sort button cycles through its states, so press it until the direction is the wanted one.
          for (let press = 0; press < 3 && !matches(); press++) {
            const before = JSON.stringify(current().sort ?? null);
            current().sortBy?.(column.key);
            await waitUntil(() => JSON.stringify(current().sort ?? null) !== before && !current().loading, started);
          }
          if (!matches()) throw new Error(`页面没有排成${wanted}，现在是${current().sort ? `按「${columnLabel(current(), current().sort!.column)}」${current().sort!.direction ? DIRECTION_NAMES[current().sort!.direction!] : ""}` : "未排序"}`);
          return `✓ 已${wanted}`;
        });
        if (page !== undefined) await attempt("翻页", async () => {
          const pager = current().page;
          if (!pager || !current().goToPage) throw new Error("这个表格不能翻页");
          if (page > pager.total) throw new Error(`只有 ${pager.total} 页`);
          if (pager.current === page) return `✓ 本来就在第 ${page} 页`;
          current().goToPage?.(page);
          if (!(await waitUntil(() => current().page?.current === page && !current().loading, started))) throw new Error(`没有翻到第 ${page} 页，现在是第 ${current().page?.current} 页`);
          return `✓ 已翻到第 ${page} 页`;
        });
        if (select) await attempt("选行", async () => {
          // Selecting after a failed sort or page change would pick rows from the wrong view.
          if (results.some(line => line.startsWith("✗"))) throw new Error("前面的排序或翻页没有完成，没有改选择");
          if (!current().select || !current().selected) throw new Error("这个表格不能选行");
          // The table lists every selectable key on the page, including rows a virtualized body has not
          // mounted; without that list, only rendered rows are known.
          const selectable = current().selectable ? new Set(current().selectable) : undefined;
          const rendered = tableRows(element).map(row => row.key);
          const pageKeys = selectable ? [...selectable] : rendered;
          if (select === "all" && !pageKeys.length) throw new Error(current().rowCount ? "当前页的行还没有显示出来，没有改选择" : "表格里没有行");
          const { keys, missing } = select === "all" ? { keys: pageKeys, missing: [] } : rowKeysOf(element, select, selectable ?? new Set());
          if (missing.length) throw new Error(`当前页没有这些行：${missing.join("、")}，没有改选择${missing.some(key => key.toLowerCase() === "all") ? "（全选要传字符串 \"all\"，不是数组）" : ""}`);
          const locked = selectable ? keys.filter(key => !selectable.has(key)) : [];
          if (locked.length) throw new Error(`这些行不能单独选：${locked.join("、")}，没有改选择`);
          const onPage = new Set(pageKeys);
          const chosen = () => current().selected!.filter(key => onPage.has(key));
          const wanted = new Set(keys);
          const matches = () => chosen().length === wanted.size && chosen().every(key => wanted.has(key));
          if (matches()) return keys.length ? `✓ 本来就选中了 ${keys.join("、")}` : "✓ 本来就没有选中的行";
          current().select?.(keys);
          if (!(await waitUntil(matches, started, 1000))) throw new Error(`页面没有接受，现在选中的是 ${chosen().join("、") || "无"}`);
          return keys.length ? `✓ 已选中 ${keys.join("、")}` : "✓ 已取消选择";
        });
        const failed = results.filter(line => line.startsWith("✗")).length;
        if (failed === results.length) throw new Error(`都没有完成：\n${results.join("\n")}`);
        return [failed ? `有 ${failed} 项没有完成，其余已完成：` : `已操作 ${describe(element)}：`, ...results, `现在的${describe(element)}：${tableView(element)}`].join("\n");
      }),
    }),
    defineTool({
      name: "scroll_to",
      description: "把某个元素滚到视口中间（传 id 和 name），或按方向滚动页面（direction：up、down、top、bottom）。",
      input: z.object({ id: target.id.optional(), name: target.name.optional(), direction: z.enum(["up", "down", "top", "bottom"]).optional() }),
      labelFor: ({ name, direction }) => name ? `滚动到「${name}」` : ({ up: "向上滚动", down: "向下滚动", top: "回到顶部", bottom: "滚到底部" } as const)[direction ?? "down"],
      execute: ({ id, name, direction = "down" }) => step(name ? `滚动到「${name}」` : "滚动页面", async () => {
        if (id) {
          // Scrolling is harmless, so a loose name ("生成的 CSS") is not checked against the element.
          const element = elementFor(id);
          await pointAt(element, animate, true);
          return `已滚动到 ${describe(element)}`;
        }
        const scroller = document.scrollingElement ?? document.documentElement;
        const top = { up: scroller.scrollTop - innerHeight * 0.8, down: scroller.scrollTop + innerHeight * 0.8, top: 0, bottom: scroller.scrollHeight }[direction];
        scroller.scrollTo({ top, behavior: animate ? "smooth" : "auto" });
        if (animate) await sleep(500);
        return `已${({ up: "向上滚动", down: "向下滚动", top: "回到顶部", bottom: "滚到底部" } as const)[direction]}`;
      }),
    }),
    defineTool({
      name: "wait_for",
      description: "等待页面上出现某段文字（如保存成功提示），最多等 seconds 秒（默认 5）。",
      input: z.object({ text: z.string().min(1).max(100), seconds: z.number().min(1).max(15).optional() }),
      labelFor: ({ text }) => `等待「${text}」出现`,
      execute: ({ text, seconds = 5 }) => step(`等待「${text}」出现`, async started => {
        for (let waited = 0; waited < seconds * 1000; waited += 200) {
          checkpoint(started);
          if (document.body.innerText.includes(text)) return `「${text}」已出现`;
          await sleep(200);
        }
        throw new Error(`${seconds} 秒内没有出现「${text}」`);
      }),
    }),
  ];
  return fields ? tools : tools.filter(item => item.name !== "set_fields" && item.name !== "operate_table");
}
