"use client";

import { useState } from "react";
import { Button, cn } from "@aideui/core";

export interface CreditLine {
  id: string;
  label: string;
  quantity: number;
  unitCents: number;
}
export interface InvoiceCreditProps {
  invoice?: string;
  issuer?: string;
  customer?: string;
  date?: string;
  lines?: CreditLine[];
  onIssue?: (invoice: string, credits: { id: string; cents: number }[]) => void | Promise<void>;
}
const sample: CreditLine[] = [
  { id: "plan", label: "团队版订阅", quantity: 1, unitCents: 125000 },
  { id: "seat", label: "新增席位", quantity: 12, unitCents: 4000 },
  { id: "usage", label: "按量服务", quantity: 32, unitCents: 1650 },
];
const money = (n: number) => (n / 100).toLocaleString("zh-CN", { style: "currency", currency: "CNY" });
const limit = (line: CreditLine) => line.quantity * line.unitCents;
const amount = (s: string) => {
  if (!/^\d+(?:\.\d{1,2})?$/.test(s)) return 0;
  const [whole, part = ""] = s.split(".");
  return Number(whole) * 100 + Number(part.padEnd(2, "0"));
};
export function InvoiceCredit({
  invoice = "INV-2041",
  issuer = "知行软件",
  customer = "远航物流",
  date = "2026-12-01",
  lines = sample,
  onIssue,
}: InvoiceCreditProps) {
  const [credit, flip] = useState(false);
  const [picked, select] = useState<Record<string, number>>({});
  const [editing, edit] = useState<string>();
  const [draft, type] = useState("");
  const [state, status] = useState<"ready" | "pending" | "issued" | "error">("ready");
  const locked = state === "pending" || state === "issued";
  const selected = lines.filter((l) => picked[l.id] > 0);
  const total = lines.reduce((n, l) => n + limit(l), 0);
  const sum = selected.reduce((n, l) => n + picked[l.id], 0);
  const valid = selected.every((l) => Number.isSafeInteger(picked[l.id]) && picked[l.id] <= limit(l));
  function finish(l: CreditLine) {
    const n = amount(draft);
    if (n > 0 && Number.isSafeInteger(n) && n <= limit(l)) {
      select({ ...picked, [l.id]: n });
      edit(undefined);
    }
  }
  async function issue() {
    if (locked || !sum || editing || !valid) return;
    status("pending");
    try {
      await onIssue?.(
        invoice,
        selected.map((l) => ({ id: l.id, cents: picked[l.id] })),
      );
      status("issued");
    } catch {
      status("error");
    }
  }
  return (
    <section aria-label="发票与红字单据" className="mx-auto max-w-3xl space-y-5 pb-5 text-sm">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-lg bg-fg-grey-100 p-1">
          {["发票", "红字单据"].map((name, i) => (
            <button
              type="button"
              key={name}
              aria-pressed={credit === !!i}
              className="cursor-pointer rounded-md px-3 py-1 aria-pressed:bg-background"
              onClick={() => {
                flip(!!i);
                edit(undefined);
              }}
            >
              {name}
            </button>
          ))}
        </div>
        {!credit && (
          <Button size="sm" variant="secondary" onClick={() => flip(true)}>
            {state === "issued" ? "查看冲销结果" : "冲销发票"}
          </Button>
        )}
      </header>
      <div className="isolate grid px-4">
        {[false, true].map((red) => (
          <article
            key={String(red)}
            inert={credit !== red}
            aria-hidden={credit !== red}
            className={cn(
              "col-start-1 row-start-1 min-w-0 rounded-xl border border-fg-grey-200 bg-background p-4 shadow-sm motion-safe:transition-all motion-safe:duration-500 sm:p-8",
              credit === red ? "relative z-10" : "pointer-events-none -translate-y-3 scale-[.97] opacity-65",
              credit !== red && (red ? "translate-x-3 rotate-1" : "-translate-x-3 -rotate-1"),
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-xs text-fg-grey-600">{red ? "冲销金额" : "发票金额"}</h2>
                <strong className={cn("text-2xl tabular-nums", red && "text-fg-red")}>
                  {money(red && sum ? -sum : red ? 0 : total)}
                </strong>
              </div>
              <div className="text-right text-xs">
                {red ? "关联发票 " : "发票编号 "}
                {invoice}
                <p className="text-fg-grey-600">{date}</p>
              </div>
            </div>
            <dl className="my-6 grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-fg-grey-600">开票方</dt>
                <dd>{issuer}</dd>
              </div>
              <div>
                <dt className="text-xs text-fg-grey-600">购买方</dt>
                <dd>{customer}</dd>
              </div>
            </dl>
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-fg-grey-200">
                    <th className="py-3 pr-3">项目</th>
                    <th>{red ? "可冲销" : "数量"}</th>
                    <th className="text-right">{red ? "冲销金额" : "含税金额"}</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l) => {
                    const chosen = !!picked[l.id];
                    const invalid = !amount(draft) || amount(draft) > limit(l);
                    return (
                      <tr key={l.id} className="border-b border-fg-grey-100">
                        <td className="py-4 pr-3">
                          {red ? (
                            <label className="flex cursor-pointer items-center gap-2">
                              <input
                                type="checkbox"
                                aria-label={l.label}
                                disabled={locked}
                                checked={chosen}
                                className="size-4 accent-fg-blue motion-safe:checked:animate-[forge-checklist-pop_360ms_ease-out]"
                                onChange={(e) => {
                                  select({ ...picked, [l.id]: e.target.checked ? limit(l) : 0 });
                                  if (editing === l.id) edit(undefined);
                                }}
                              />
                              {l.label}
                            </label>
                          ) : (
                            l.label
                          )}
                        </td>
                        <td>{red ? money(limit(l)) : l.quantity}</td>
                        <td className="pl-3 text-right">
                          {!red ? (
                            money(limit(l))
                          ) : !chosen ? (
                            "—"
                          ) : editing === l.id ? (
                            <div className="flex items-center justify-end gap-1">
                              <input
                                autoFocus
                                inputMode="decimal"
                                aria-label={"调整" + l.label}
                                aria-invalid={invalid}
                                className="w-20 rounded border border-fg-grey-200 p-1 text-right aria-invalid:border-fg-red"
                                value={draft}
                                onChange={(e) => type(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" && !e.nativeEvent.isComposing) finish(l);
                                  if (e.key === "Escape") edit(undefined);
                                }}
                              />
                              <button
                                type="button"
                                className="cursor-pointer text-fg-blue disabled:text-fg-grey-500"
                                disabled={invalid}
                                onClick={() => finish(l)}
                              >
                                确认
                              </button>
                              <button type="button" className="cursor-pointer" onClick={() => edit(undefined)}>
                                取消
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label={"编辑" + l.label}
                              disabled={locked || !!editing}
                              className="cursor-pointer text-fg-blue disabled:text-fg-grey-600"
                              onClick={() => {
                                type((picked[l.id] / 100).toFixed(2));
                                edit(l.id);
                              }}
                            >
                              {money(picked[l.id])}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {red && editing && (
              <p className="mt-3 text-xs text-fg-grey-600">
                金额须大于零，不超过该行可冲销金额，最多保留两位小数。按 Enter 确认，Esc 取消。
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <span>{red ? "已选 " + selected.length + " 项" : "共 " + lines.length + " 项"}</span>
              <strong>
                {red ? "冲销后余额" : "剩余金额"} {money(total - (red || state === "issued" ? sum : 0))}
              </strong>
            </div>
            {red && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                <output>
                  {state === "issued"
                    ? onIssue
                      ? "已确认冲销"
                      : "已生成本地红字单据"
                    : onIssue
                      ? "核对后确认冲销"
                      : "仅在本地预览"}
                </output>
                <Button
                  color="blue"
                  loading={state === "pending"}
                  disabled={locked || !!editing || !sum || !valid}
                  onClick={issue}
                >
                  {onIssue ? "确认冲销" : "生成红字单据"}
                </Button>
              </div>
            )}
            {red && state === "error" && (
              <p role="alert" className="mt-2 text-fg-red">
                未能完成冲销，请重试。
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
