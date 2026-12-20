"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";
import { CalendarPopup } from "../calendar-popup";
import { AnchoredPanel } from "../../../internal/anchored-panel";

export type BillingItem = {
  id: string;
  name: string;
  price: number;
  repeat: "once" | "monthly";
  timing: "advance" | "arrears";
};
export type BillingPhase = {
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
  currency?: string;
  locale?: AgentLocale;
  className?: string;
};

const field = "min-w-0 w-full rounded-lg border border-fg-grey-200 bg-background px-2 py-2 text-sm";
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

export function BillingSchedule({ title, value, onChange, currency = "USD", locale = "zh", className }: BillingScheduleProps) {
  const [open, setOpen] = useState(false);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const update = (part: Partial<BillingPhase>) => onChange({ ...value, ...part });
  const edit = (id: string, part: Partial<BillingItem>) => update({ items: value.items.map(row => row.id === id ? { ...row, ...part } : row) });
  const [first, total] = invoices(value);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function add() {
    let i = value.items.length + 1;
    while (value.items.some(row => row.id === "line-" + i)) i++;
    update({ items: [...value.items, { id: "line-" + i, name: "", price: 0, repeat: "monthly", timing: "advance" }] });
  }
  const start = text("开始日期", "Start date");
  const period = text("阶段时长", "Duration");
  const numeric = (label: string, n: number, change: (n: number) => void, max = 1e9) =>
    <input aria-label={label} type="number" min={0} max={max} step="0.01" className={cn(field, "text-right tabular-nums")}
      value={n} onFocus={e => e.target.select()} onChange={e => change(bounded(e.target.valueAsNumber, max))} />;
  return <AgentCard title={title} className={cn("@container w-full", className)}>
    <div className="space-y-4 text-xs">
      <div className="grid grid-cols-1 gap-3 @[26rem]:grid-cols-2">
        <div className="space-y-1"><span>{start}</span>
          {locale === "zh" ? <AnchoredPanel label={start} open={open} onOpenChange={setOpen} align="start"
            trigger={<button type="button" aria-label={start} className={cn(field, "flex cursor-pointer justify-between")}>{value.start || start}<span>▾</span></button>}>
            <div className="w-72 max-w-[calc(100vw-2rem)]"><CalendarPopup value={value.start ? new Date(value.start + "T12:00:00") : undefined}
              onChange={date => {
                const pad = (n: number) => String(n).padStart(2, "0");
                update({ start: [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-") });
                setOpen(false);
              }} /></div>
          </AnchoredPanel> : <input type="date" aria-label={start} className={field} value={value.start} onChange={e => update({ start: e.target.value })} />}
        </div>
        <label className="space-y-1"><span>{period}</span>
          <select className={field} aria-label={period} value={value.months} onChange={e => update({ months: e.target.value === "milestone" ? "milestone" : Number(e.target.value) })}>
            <option value="milestone">{text("里程碑", "Milestone")}</option>
            {Array.from({ length: 120 }, (_, i) => <option key={i} value={i + 1}>{i + 1}{text(" 个月", i ? " months" : " month")}</option>)}
          </select>
        </label>
      </div>
      <div className="hidden grid-cols-[1fr_0.65fr_0.8fr_0.75fr_auto] gap-2 text-fg-grey-600 @[32rem]:grid">
        <span>{text("产品", "Product")}</span><span>{text("频率", "Repeat")}</span>
        <span className="text-right">{text("单价", "Price")} ({currency})</span><span>{text("结算", "Timing")}</span><span className="w-6" />
      </div>
      {value.items.map((item, index) => {
        const label = (zh: string, en: string) => text(zh, en) + " " + (index + 1);
        return <div key={item.id} className="grid grid-cols-2 items-center gap-2 border-t border-fg-grey-100 pt-3 @[32rem]:grid-cols-[1fr_0.65fr_0.8fr_0.75fr_auto]">
          <input className={cn(field, "col-span-2 @[32rem]:col-auto")} aria-label={label("产品", "Product")} placeholder={text("产品名称", "Product")} value={item.name} onChange={e => edit(item.id, { name: e.target.value })} />
          <select aria-label={label("频率", "Repeat")} className={field} value={item.repeat} onChange={e => edit(item.id, { repeat: e.target.value as BillingItem["repeat"] })}>
            <option value="once">{text("一次性", "Once")}</option><option value="monthly">{text("每月", "Monthly")}</option>
          </select>
          {numeric(label("单价", "Price"), item.price, price => edit(item.id, { price }))}
          <select aria-label={label("结算", "Timing")} className={field} value={item.timing} onChange={e => edit(item.id, { timing: e.target.value as BillingItem["timing"] })}>
            <option value="advance">{text("预付", "Advance")}</option><option value="arrears">{text("后付", "Arrears")}</option>
          </select>
          <button type="button" aria-label={label("删除产品", "Remove")} className="cursor-pointer justify-self-end p-2" onClick={() => update({ items: value.items.filter(row => row.id !== item.id) })}>×</button>
        </div>;
      })}
      {(["discount", "minimum"] as const).map(key => {
        const label = key === "discount" ? text("折扣 (%)", "Discount (%)") : text("最低承诺", "Minimum");
        return value[key] !== undefined && <div key={key} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
          <span>{label}</span>{numeric(label, value[key], n => update({ [key]: n }), key === "discount" ? 100 : 1e9)}
          <button type="button" className="cursor-pointer p-2" aria-label={text("移除", "Remove ") + label} onClick={() => update({ [key]: undefined })}>×</button>
        </div>;
      })}
      <div className="flex flex-wrap gap-3 text-fg-blue">
        <button type="button" className="cursor-pointer" onClick={add}>{text("添加产品", "Add product")}</button>
        {value.discount === undefined && <button type="button" className="cursor-pointer" onClick={() => update({ discount: 0 })}>{text("添加折扣", "Add discount")}</button>}
        {value.minimum === undefined && <button type="button" className="cursor-pointer" onClick={() => update({ minimum: 0 })}>{text("添加最低承诺", "Add minimum")}</button>}
      </div>
      <div className="flex flex-wrap justify-between gap-2 border-t border-fg-grey-200 pt-3" aria-live="polite">
        {[first, total].map((n, i) => <div key={i}>{i ? text("阶段合计", "Phase total") : text("首张发票", "First invoice")} <output className="text-sm font-semibold tabular-nums">{money.format(n / 100)}</output></div>)}
      </div>
    </div>
  </AgentCard>;
}
