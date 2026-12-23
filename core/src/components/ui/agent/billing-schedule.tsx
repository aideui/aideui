"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Select } from "@base-ui/react/select";
import { AltArrowDownLinear, ArrowRightLinear, CalendarLinear, CloseCircleLinear, PlusLinear, RefreshLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";
import { CalendarPopup } from "../calendar-popup";
import { useReducedMotion } from "../../../internal/motion";
import { AnchoredPanel } from "../../../internal/anchored-panel";

export type BillingItem = {
  id: string;
  name: string;
  price: number;
  repeat: "once" | "monthly";
  timing: "advance" | "arrears";
};
export type BillingPhase = {
  phase?: string;
  start: string;
  months: number | "milestone";
  items: BillingItem[];
  discount?: number;
  minimum?: number;
};
export type BillingScheduleProps = {
  title: ReactNode;
  value: BillingPhase;
  onChange: (value: BillingPhase) => void;
  catalog?: Omit<BillingItem, "id">[];
  currency?: string;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

const field = "h-8 min-w-0 w-full rounded-lg shadow-sm motion-safe:transition-shadow motion-safe:duration-[140ms] hover:ring-fg-grey-300 ring-1 ring-fg-grey-200 bg-background px-2.5 text-[13px] leading-5 text-fg-black focus-visible:outline-2";
const action = "flex h-7 cursor-pointer items-center gap-1.5 rounded-md pr-2.5 pl-2 text-[13px] leading-5 font-medium text-fg-black shadow-xs focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[140ms] [&>svg]:text-fg-grey-600 ring-1 ring-fg-grey-200 hover:bg-fg-grey-100";

function Choice({ label, value, options, change, className, children }: {
  label: string; value: string | null; options: string[];
  change: (option: number) => void; className?: string; children?: ReactNode;
}) {
  return <Select.Root modal={false} value={value === null ? null : String(options.indexOf(value))} onValueChange={next => { if (next !== null) change(Number(next)); }}>
    <Select.Trigger aria-label={value ? label + " · " + value : label} className={cn("flex min-w-0 cursor-pointer items-center gap-1 rounded-md motion-safe:transition-colors motion-safe:duration-[120ms] hover:bg-fg-grey-100", className)}>
      {children}{value && <><span className={cn("truncate",labelTracking(value))}>{value}</span><AltArrowDownLinear className="size-3 shrink-0" /></>}
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner alignItemWithTrigger={false} sideOffset={5} collisionPadding={8} className="z-50">
        <Select.Popup data-motion="auto" className="forge-popup min-w-36 max-w-[min(var(--available-width),calc(100vw-1rem))] rounded-xl wrap-anywhere border border-fg-grey-200 bg-background p-1 text-[13px] text-fg-black shadow-lg">
          <Select.List className="max-h-[min(240px,var(--available-height))] overflow-y-auto outline-none">
            {options.map((option, index) => <Select.Item key={index} value={String(index)} label={option} className="cursor-pointer rounded-lg px-2 py-1.5 outline-none data-highlighted:bg-fg-grey-100 data-selected:font-semibold">
              <Select.ItemText>{option}</Select.ItemText>
            </Select.Item>)}
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>;
}

const bounded = (n: number, max: number) => Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0;
const cents = (n: number) => Math.round((bounded(n, 1e9) + Number.EPSILON) * 100);

// Round discounts per charge. The phase minimum is reconciled at the end.
function invoices(value: BillingPhase) {
  const months = value.months === "milestone" ? 1 : Math.max(1, Math.floor(bounded(value.months, 120)));
  const discount = Math.round(bounded(value.discount ?? 0, 100) * 100);
  const bills = Array<number>(months + 1).fill(0);
  for (const item of value.items) {
    const charge = Math.round(cents(item.price) * (10000 - discount) / 10000);
    const count = item.repeat === "once" ? 1 : months;
    for (let i = 0; i < count; i++) bills[item.timing === "advance" ? i : item.repeat === "once" ? months : i + 1] += charge;
  }
  const total = bills.reduce((sum, n) => sum + n, 0);
  bills[months] += Math.max(0, cents(value.minimum ?? 0) - total);
  return [bills.find(n => n > 0) ?? 0, bills.reduce((sum, n) => sum + n, 0)];
}

function enterLine(line: HTMLDivElement | null) {
  if (!line?.animate) return;
  const animation=line.animate([{opacity:0,transform:"translateY(-4px)"},{opacity:1,transform:"none"}],
    {duration:320,easing:"cubic-bezier(.22,1,.36,1)"});
  return ()=>animation.cancel();
}

function fadeEnd(node: HTMLSpanElement | null) {
  if (!node?.animate) return;
  const animation=node.animate([{opacity:0},{opacity:1}],{duration:260,easing:"ease"});
  return ()=>animation.cancel();
}

export function BillingSchedule({ title, value, onChange, catalog, motion="auto", currency = "USD", locale = "zh", className }: BillingScheduleProps) {
  const [open, setOpen] = useState(false);
  const rows = useRef<HTMLDivElement>(null);
  const previousHeight = useRef<number | undefined>(undefined);
  const reduced = useReducedMotion(motion);
  const schedule = useRef<HTMLElement>(null);
  const adjustment = useRef<"minimum" | "discount" | undefined>(undefined);
  const removed = useRef<number | undefined>(undefined);
  useLayoutEffect(()=>{
    const index=removed.current;
    if (index===undefined) return;
    removed.current=undefined;
    const names=rows.current?.querySelectorAll<HTMLInputElement>("[data-product-name]");
    const next=names?.[index] ?? names?.[index-1] ?? schedule.current?.querySelector<HTMLButtonElement>("[data-billing-actions] button");
    next?.focus();
  },[value.items.length]);
  const hasDiscount = value.discount !== undefined;
  const hasMinimum = value.minimum !== undefined;
  useLayoutEffect(() => {
    const key = adjustment.current;
    if (!key) return;
    adjustment.current = undefined;
    const field = schedule.current?.querySelector<HTMLInputElement>(`[data-adjustment="${key}"] input`);
    const button = schedule.current?.querySelector<HTMLButtonElement>(`[data-add="${key}"]`);
    (field ?? button)?.focus();
  }, [hasDiscount, hasMinimum]);
  useLayoutEffect(() => {
    const el = rows.current;
    if (!el) return;
    const from = previousHeight.current;
    const to = el.offsetHeight;
    previousHeight.current = to;
    if (reduced || from === undefined || from === to || !el.animate) return;
    const transition = el.animate(
      [{ height: from + "px", overflow: "clip" }, { height: to + "px", overflow: "clip" }],
      { duration: 320, easing: "cubic-bezier(.22,1,.36,1)" },
    );
    return () => transition.cancel();
  }, [value.items.length, hasDiscount, hasMinimum, reduced]);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const update = (part: Partial<BillingPhase>) => onChange({ ...value, ...part });
  const edit = (id: string, part: Partial<BillingItem>) => update({ items: value.items.map(row => row.id === id ? { ...row, ...part } : row) });
  const [first, total] = invoices(value);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function add(product?: Omit<BillingItem, "id">) {
    let i = value.items.length + 1;
    while (value.items.some(row => row.id === "line-" + i)) i++;
    update({ items: [...value.items, { id: "line-" + i, name: "", price: 0, repeat: "monthly", timing: "advance", ...product }] });
  }
  const start = text("开始日期", "Start date");
  const period = text("阶段时长", "Duration");
  const numeric = (label: string, n: number, change: (n: number) => void, max = 1e9) =>
    <input aria-label={label} type="number" min={0} max={max} step="0.01" className={cn(field, "text-right tabular-nums")}
      value={n} onFocus={e => e.target.select()} onChange={e => change(bounded(e.target.valueAsNumber, max))} />;
  const periods = [text("里程碑", "Milestone"), ...Array.from({ length: 120 }, (_, i) => (i + 1) + text(" 个月", i ? " months" : " month"))];
  const repeats = [text("一次性", "Once"), text("每月", "Monthly")];
  const timings = [text("预付", "Billed in advance"), text("后付", "Billed in arrears")];
  const date = new Date(value.start + "T12:00:00");
  const format = (d: Date) => d.toLocaleDateString(locale === "zh" ? "zh-CN" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
  const valid = Number.isFinite(date.getTime());
  const end = new Date(date);
  if (value.months !== "milestone") {
    end.setDate(1);
    end.setMonth(end.getMonth() + value.months + 1, 0);
    end.setDate(Math.min(end.getDate(), date.getDate()));
  }
  const columns = "grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] items-center gap-x-2 px-3.5 @[440px]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1.715fr)] @[440px]:gap-x-3 @[440px]:pr-2.5";
  const [editing, setEditing] = useState<string>();
  const product = text("添加产品", "Add product");
  const phase = value.phase ?? text("建设阶段", "Build-out phase");
  const tracking = locale==="zh" ? labelTracking("计费") : undefined;
  return <section ref={schedule} data-motion={reduced ? "none" : "auto"} className={cn("forge-surface-card @container w-full max-w-[560px] rounded-[10px] shadow-sm ring-1 ring-inset ring-fg-grey-200 bg-background text-[13px] leading-5 text-fg-black", className)}>
    <div className="px-3.5 pt-3.5 pb-3">
      <strong dir="auto" className={cn("block text-[15px] leading-6 font-medium wrap-anywhere",labelTracking(title))}>{title}</strong>
      <div className="mt-0.5 flex min-h-5 flex-wrap items-center gap-x-1.5 text-xs leading-[18px] text-fg-grey-700">
        <input title={phase} dir="auto" className={cn("-ml-1 h-5 min-w-[5em] max-w-[48%] rounded-[5px] px-1 text-[13px] leading-5 font-medium text-fg-black [field-sizing:content] hover:bg-fg-grey-100 motion-safe:transition-colors motion-safe:duration-[120ms]",labelTracking(phase))} aria-label={text("阶段名称", "Phase")} value={phase} onChange={e => update({ phase: e.target.value })} />
        <span aria-hidden>·</span>{valid && format(date)}<ArrowRightLinear className="size-3.5 text-fg-grey-500" /><span key={String(value.months)+value.start} ref={reduced ? undefined : fadeEnd} className={value.months==="milestone" ? tracking : undefined}>{valid && value.months !== "milestone" ? format(end) : periods[0]}</span>
      </div>
    </div>
    <div className="grid gap-2.5 px-3.5 pb-3.5 text-xs leading-[18px] text-fg-grey-700 @[400px]:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-1"><span className={tracking}>{start}</span>
          {locale === "zh" ? <AnchoredPanel label={start} open={open} onOpenChange={setOpen} align="start"
            trigger={<button type="button" aria-label={start} title={valid ? format(date) : start} className={cn(field, "flex cursor-pointer items-center justify-between")}>{valid ? format(date) : start}<CalendarLinear className="size-3.5 text-fg-grey-600" /></button>}>
            <div className="w-72 max-w-[calc(100vw-2rem)]"><CalendarPopup value={value.start ? new Date(value.start + "T12:00:00") : undefined}
              onChange={date => {
                const pad = (n: number) => String(n).padStart(2, "0");
                update({ start: [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-") });
                setOpen(false);
              }} /></div>
          </AnchoredPanel> : <input type="date" aria-label={start} className={field} value={value.start} onChange={e => update({ start: e.target.value })} />}
        </div>
      <div className="flex min-w-0 flex-col gap-1"><span className={tracking}>{period}</span>
        <Choice label={period} value={periods[value.months === "milestone" ? 0 : value.months]} options={periods} change={i => update({ months: i || "milestone" })} className={cn(field, "justify-between")} />
      </div>
    </div>
    <div ref={rows}>
      <div className="overflow-x-auto"><div role="table" className="min-w-[284px]" aria-label={text("计费明细", "Schedule lines")}>
        <div role="row" className={cn(columns, "h-[33px] border-t border-fg-grey-100 text-[11px] font-medium text-fg-grey-700 uppercase",tracking)}>
          <span role="columnheader">{text("产品", "Name")}</span>
          <span role="columnheader" className="hidden @[440px]:block">{text("频率", "Repeats")}</span>
          <span role="columnheader" className="pr-9 text-right">{text("单价", "Price")}</span>
        </div>
        {value.items.map((item, index) => {
          const label = (zh: string, en: string) => text(zh, en) + " " + (index + 1);
          const repeat = repeats[Number(item.repeat === "monthly")];
          const choice = <Choice label={label("频率", "Repeat")} value={repeat} className="min-h-6 pr-1 pl-1.5" options={repeats} change={i => edit(item.id, { repeat: i ? "monthly" : "once" })}><RefreshLinear className="size-3" /></Choice>;
          return <div key={item.id} role="row" data-kind="product" ref={reduced ? undefined : enterLine} className={cn(columns, "group min-h-[61px] border-t border-fg-grey-100 py-1.5 motion-safe:transition-colors motion-safe:duration-[120ms] hover:bg-fg-black/[0.015]")}>
            <div role="cell" className="min-w-0">
              <input data-product-name title={item.name} dir="auto" className={cn("h-6 w-full min-w-0 rounded font-medium hover:bg-fg-grey-100",labelTracking(item.name))} aria-label={label("产品", "Product")} placeholder={text("产品名称", "Product")} value={item.name} onChange={e => edit(item.id, { name: e.target.value })} />
              <div className="text-xs text-fg-grey-700 @[440px]:hidden">{choice}</div>
            </div>
            <div role="cell" className="hidden text-fg-grey-700 @[440px]:block">{choice}</div>
            <div role="cell" className="relative flex min-w-0 flex-col items-end pr-8">
              <div className="flex h-7 w-full items-center justify-end gap-1">
                <input className="h-6 min-w-0 flex-1 rounded text-right font-medium tabular-nums hover:bg-fg-grey-100 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                  aria-label={label("单价", "Price")} title={money.format(item.price)} type={editing === item.id ? "number" : "text"} inputMode="decimal" min={0} max={1e9} step="0.01"
                  value={editing === item.id ? item.price : money.format(item.price)}
                  onFocus={e => { const input = e.currentTarget; setEditing(item.id); requestAnimationFrame(() => input.select()); }}
                  onBlur={() => setEditing(undefined)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
                  onChange={e => edit(item.id, { price: bounded(Number(e.target.value), 1e9) })} />
                <span className="hidden shrink-0 text-xs leading-[18px] text-fg-grey-700 @[440px]:block">/ {repeat}</span>
              </div>
              <Choice className="h-5 px-1 text-xs leading-[18px] text-fg-grey-700" label={label("结算", "Timing")} value={timings[Number(item.timing === "arrears")]} options={timings} change={i => edit(item.id, { timing: i ? "arrears" : "advance" })} />
              <button type="button" aria-label={label("删除产品", "Remove")} className="absolute top-0 right-0 grid size-7 cursor-pointer place-items-center motion-safe:transition-opacity motion-safe:duration-[120ms] rounded text-fg-grey-600 hover:bg-fg-grey-100 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0" onClick={() => { removed.current=index; update({ items: value.items.filter(row => row.id !== item.id) }); }}><CloseCircleLinear size={15} /></button>
            </div>
          </div>;
        })}
      </div></div>
      <div className="text-xs">
        {(["discount", "minimum"] as const).map(key => {
          const label = key === "discount" ? text("折扣 (%)", "Discount (%)") : text("最低承诺", "Minimum");
          return value[key] !== undefined && <div key={key} data-adjustment={key} ref={reduced ? undefined : enterLine} className="grid min-h-10 grid-cols-[1fr_1fr_auto] items-center gap-2 border-t border-fg-grey-100 px-3.5 py-1">
            <span className={cn("leading-[18px]",labelTracking(label))}>{label}</span>{numeric(label, value[key], n => update({ [key]: n }), key === "discount" ? 100 : 1e9)}
            <button type="button" className="cursor-pointer p-2" aria-label={text("移除", "Remove ") + label} onClick={() => { adjustment.current = key; update({ [key]: undefined }); }}><CloseCircleLinear size={15} /></button>
          </div>;
        })}
      </div>
    </div>
    <div className="text-xs">
      <div data-billing-actions className={cn("flex flex-wrap gap-2 border-t border-fg-grey-100 px-3.5 pt-[9px] pb-3",tracking)}>
        {catalog?.length ? <Choice className={cn(action, "mr-auto")} label={product} value={null} options={[...catalog.map(row => row.name), text("自定义产品", "Custom product")]} change={i => add(catalog[i])}><PlusLinear size={14} />{product}</Choice> :
          <button type="button" className={cn(action, "mr-auto")} onClick={() => add()}><PlusLinear size={14} />{product}</button>}
        <button type="button" data-add="discount" disabled={value.discount !== undefined} className={cn(action, "disabled:cursor-default disabled:opacity-50")} onClick={() => { adjustment.current = "discount"; update({ discount: 0 }); }}><svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeLinecap="round"><circle cx="8" cy="8" r="6"/><path d="M6 10l4-4M6 6h.01M10 10h.01" strokeWidth="1.5"/></svg>{text("添加折扣", "Add discount")}</button>
        <button type="button" data-add="minimum" disabled={value.minimum !== undefined} className={cn(action, "disabled:cursor-default disabled:opacity-50")} onClick={() => { adjustment.current = "minimum"; update({ minimum: 0 }); }}><svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M2 13h12M3.5 10h9M5 7h6M7 4h2"/></svg>{text("添加最低承诺", "Add minimum")}</button>
      </div>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-1.5 border-t border-fg-grey-100 py-2 pr-4 pl-3.5 text-fg-grey-700" aria-live="polite">
        {[first, total].map((n, i) => <div key={i} className="flex min-w-0 flex-wrap items-baseline gap-x-2"><span className={cn("leading-[18px]",tracking)}>{i ? text("阶段合计", "Phase total") : text("首张发票", "First invoice")}</span><output className="text-[15px] leading-6 font-medium wrap-anywhere text-fg-black tabular-nums">{money.format(n / 100)}</output></div>)}
      </div>
    </div>
  </section>;
}
