"use client";

import { useEffect, useRef, useState } from "react";
import { AltArrowLeftLinear, AltArrowRightLinear, PauseLinear, PlayBoldDuotone, RefreshLinear, CheckCircleLinear, DocumentTextLinear, TrashBinMinimalisticLinear } from "@aideui/core/icons";
import { useReplay } from "./_use-replay";
import { Modal, SourceMap, StatCard, ToastProvider, useToast, type SourceMapField } from "@aideui/core";

const fields: SourceMapField[] = [
  { id: "vendor", type: "string", value: "北岸设计", quote: "北岸设计" },
  { id: "invoice_no", type: "string", value: "INV-20418", quote: "INV-20418" },
  { id: "amount", type: "number", value: 4280, quote: "4,280.00 元" },
  { id: "due_date", type: "date", value: "2026-12-15", quote: "2026 年 12 月 15 日" },
  { id: "account_last4", type: "string", value: "7731", quote: "7731" },
  { id: "vendor_id", type: "string" },
  { id: "po_number", type: "string" },
];

const documents = [
  {
    heading: "十一月服务费账单",
    metadata: "billing@north.example · 11 月 30 日",
    text: "林经理，您好！\n\n附件是十一月服务费发票 INV-20418，金额为 4,280.00 元。请在 2026 年 12 月 15 日前汇至尾号为 7731 的账户。\n\n谢谢！\n北岸设计",
    fields,
  },
  {
    heading: "收到的台灯破损了",
    metadata: "林嘉 · 订单售后 · 2 分钟前",
    text: "订单 #48213 刚送到，玻璃台灯的灯罩已经裂开了。请帮我退款，不用再寄一件。\n\n联系邮箱是 lin@example.com。",
    fields: [
      { id: "order_id", type: "string", value: "48213", quote: "#48213" },
      { id: "product", type: "string", value: "玻璃台灯", quote: "玻璃台灯" },
      { id: "issue", type: "enum", value: "破损", quote: "裂开了" },
      { id: "wants_refund", type: "boolean", value: "true", quote: "请帮我退款" },
      { id: "email", type: "string", value: "lin@example.com", quote: "lin@example.com" },
      { id: "order_total", type: "number" },
      { id: "photo_attached", type: "boolean" },
    ],
  },
  {
    heading: "十二月印刷费账单",
    metadata: "finance@print.example · 12 月 20 日",
    text: "林经理，您好！\n\n海报已寄出。发票 INV-20612 对应采购单 PO-521，合计 1,280.00 元，请在 2026 年 12 月 31 日前付款。\n\n谢谢！\n山川印务",
    fields: [
      { id: "vendor", type: "string", value: "山川印务", quote: "山川印务" },
      { id: "invoice_no", type: "string", value: "INV-20612", quote: "INV-20612" },
      { id: "amount", type: "number", value: 1280, quote: "1,280.00 元" },
      { id: "due_date", type: "date", value: "2026-12-31", quote: "2026 年 12 月 31 日" },
      { id: "account_last4", type: "string" },
      { id: "vendor_id", type: "string" },
      { id: "po_number", type: "string", value: "PO-521", quote: "PO-521" },
    ],
  },
];

export function SourceMapDemo({ preview = false }: { preview?: boolean } = {}) {
  const [page, setPage] = useState(0);
  const doc = documents[page];
  const { frame, finished, held, pause, replay } = useReplay(doc.fields.length, 850, preview ? doc.fields.length : 0);
  const playbackButton = useRef<HTMLButtonElement>(null);
  function move(delta: number) {
    setPage(current => (current + delta + documents.length) % documents.length);
    replay();
    if (held && !finished) pause(true);
    else playbackButton.current?.focus({ preventScroll: true });
  }
  const control = "grid size-6 cursor-pointer place-items-center rounded-md text-fg-grey-700 hover:bg-fg-grey-100 hover:text-fg-black focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[140ms]";
  const playback = finished ? "重新提取" : held ? "继续" : "暂停";
  const showNav = held || finished;
  return <SourceMap title="收件箱" heading={doc.heading} metadata={doc.metadata} text={doc.text}
    actions={!preview && <button ref={playbackButton} type="button" className={control} title={playback} aria-label={playback} onClick={finished ? replay : () => pause(!held)}>
      {finished ? <RefreshLinear size={15} /> : held ? <PlayBoldDuotone size={15} /> : <PauseLinear size={15} />}
    </button>}
    navigation={!preview && <div inert={!showNav} className={`overflow-hidden motion-safe:transition-[height,opacity] motion-safe:duration-[320ms] ${showNav ? "h-[34px] opacity-100" : "h-0 opacity-0"}`}>
      <div className="flex items-center justify-center gap-2 pt-1 pb-1.5 text-xs leading-5 text-fg-grey-700 tabular-nums">
        <button type="button" className={control} aria-label="上一份文档" onClick={() => move(-1)}><AltArrowLeftLinear size={14} /></button>
        <span>{page + 1} / {documents.length}</span>
        <button type="button" className={control} aria-label="下一份文档" onClick={() => move(1)}><AltArrowRightLinear size={14} /></button>
      </div>
    </div>}
    fields={doc.fields.map((field, i) => ({ ...field, pending: i >= frame }))} />;
}

// Illustrative daily values reconstructed from the two chart ranges.
const metrics = [
  { title: "支出", values: [2700, 13400], format: { style: "currency", currency: "USD", notation: "compact" }, trend: [16.5, 24.1], data: [435.0, 414.96, 363.16, 402.49, 331.66, 313.93, 419.84, 483.72, 509.93, 444.22, 427.07, 345.12, 337.63, 415.61, 454.5, 532.1, 510.74, 476.13, 383.19, 407.37, 496.71, 466.5, 531.19, 534.51, 472.5, 362.68, 428.42, 582.42, 531.56, 585.16] },
  { title: "令牌用量", values: [257700000, 1250000000], format: { notation: "compact" }, trend: [8.2, 11.7], data: [40287540, 36789780, 37507980, 31790760, 31939320, 39015720, 40354800, 44561160, 40787760, 36592080, 30084360, 33401880, 42803700, 42558780, 49560780, 50219460, 43652280, 31705680, 35387880, 45989220, 41085780, 46571460, 52678140, 49087680, 34248120, 39320100, 55841340, 48191880, 47500920, 53618940] },
  { title: "平均延迟", values: [1.18, 1.14], format: { style: "unit", unit: "second", unitDisplay: "narrow" }, trend: [-6.1, -9.4], data: [1.39, 1.2487, 0.9731, 1.0151, 1.2126, 1.1234, 1.2837, 1.3108, 1.1665, 0.8829, 1.0172, 1.3469, 1.1866, 1.2587, 1.3309, 1.1595, 0.7626, 0.8758, 1.2768, 1.1434, 1.1745, 1.3489, 1.2968, 0.8067, 0.8387, 1.2527, 1.1104, 1.0071, 1.1575, 1.2417] },
  { title: "错误率", values: [0.0035, 0.004], format: { style: "percent" }, trend: [12.3, 0], data: [0.0035, 0.0024876, 0.002849, 0.0038409, 0.0034795, 0.0039753, 0.0045228, 0.0042023, 0.0028181, 0.0031799, 0.0045432, 0.0038822, 0.00381, 0.0044193, 0.0043575, 0.0028077, 0.0031386, 0.0050598, 0.0047189, 0.0043266, 0.0048015, 0.0049668, 0.0030351, 0.0029421, 0.0048429, 0.004905, 0.0044402, 0.0048429, 0.0055764, 0.0037274] },
] as const;

function UsagePlot({ title, points, bars, beside, preview, samples, onOpen }: {
  title: string; points: number[]; bars: boolean; beside: boolean; preview: boolean;
  samples: string[]; onOpen: () => void;
}) {
  const plot = useRef<HTMLDivElement>(null);
  const [index, select] = useState<number>();
  const x = (i: number) => bars ? (i + 0.5) / points.length * 100 : i / (points.length - 1) * 100;
  const line = points.map((height, i) => x(i) + "," + (100 - height)).join(" ");
  useEffect(() => {
    const el = plot.current;
    if (!el?.animate || preview) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const easing = "cubic-bezier(.22,1,.36,1)";
    const animations = Array.from(el.querySelectorAll("[data-series]"), (node, i) =>
      bars ? node.animate([{transform:"scaleY(0)", easing}, {transform:"none"}], {duration:700, delay:i*18, fill:"backwards"})
        : node.animate([{clipPath:"inset(-10% 100% -10% 0px)", easing}, {clipPath:"inset(-10% -2% -10% 0px)"}], {duration:1100})
    );
    const stop = () => animations.forEach(animation => animation.cancel());
    media.addEventListener("change", stop);
    return () => { stop(); media.removeEventListener("change", stop); };
  }, [bars, preview]);
  return <div ref={plot} data-usage-chart="" tabIndex={0} role="group" aria-label={title + "每日数据，方向键查看，回车打开详情"}
    className={`relative cursor-pointer rounded text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 ${beside ? "h-9 w-16" : "h-10 w-full"}`}
    onPointerMove={event => {
      const rect = event.currentTarget.getBoundingClientRect();
      const ratio = (event.clientX - rect.left) / rect.width;
      const i = bars ? Math.floor(ratio * points.length) : Math.round(ratio * (points.length - 1));
      select(Math.min(points.length - 1,Math.max(0,i)));
    }}
    onPointerLeave={() => select(undefined)}
    onFocus={() => select(i => i ?? 0)} onBlur={() => select(undefined)}
    onClick={() => { select(undefined); onOpen(); }}
    onKeyDown={event => {
      const last = points.length - 1;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onOpen();
        return;
      }
      const next = event.key === "ArrowLeft" ? Math.max(0,(index ?? 1) - 1)
        : event.key === "ArrowRight" ? Math.min(last,(index ?? -1) + 1)
        : event.key === "Home" ? 0 : event.key === "End" ? last : undefined;
      if (next !== undefined || event.key === "Escape") {
        event.preventDefault();
        select(next);
      }
    }}>
    {bars ? points.map((height,i) => <span key={i} data-series="" aria-hidden
      className={`absolute bottom-0 origin-bottom -translate-x-1/2 rounded-t-[3px] rounded-b-[1px] bg-current motion-safe:transition-opacity motion-safe:duration-[160ms] ${index !== undefined && index !== i ? "opacity-40" : ""}`}
      style={{ left:x(i)+"%", width:`max(1px, calc(min(${points.length > 7 ? 2.4 : 50 / points.length}%, 28px) - 2px))`, height:height+"%" }} />)
      : <svg data-series="" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="block size-full">
        <polygon points={"0,100 " + line + " 100,100"} fill="currentColor" className="opacity-[.16] [mask-image:linear-gradient(black,transparent)]" />
        <polyline points={line} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>}
    <span role="status" className="pointer-events-none absolute inset-0">
      {index !== undefined && <span className="absolute motion-safe:transition-[left,top] motion-safe:duration-[90ms]" style={{ left: x(index)+"%", top: (100 - points[index])+"%" }}>
        {!bars && <span className="absolute size-1.5 -translate-1/2 rounded-full bg-foreground ring-1 ring-background" />}
        <span className={`absolute -translate-y-1/2 rounded-[5px] bg-foreground px-[7px] py-0.5 text-xs leading-[18px] whitespace-nowrap text-background tabular-nums ${beside || x(index) >= 50 ? "right-2" : "left-2"}`}>{samples[index]}</span>
      </span>}
    </span>
  </div>;
}

export function StatCardDemo({ preview = false }: { preview?: boolean } = {}) {
  const [period, setPeriod] = useState(0);
  const [detail, inspect] = useState<{ title: string; values: string[] }>();
  const [beside, setBeside] = useState(false);
  const comparison = period ? "较上月" : "较上周";
  return <div inert={preview || undefined} className="@container w-full max-w-[640px] space-y-3 text-[13px] leading-5 text-fg-black">
    <div className="flex items-center justify-between gap-3">
      <h3 className="font-medium tracking-[0.04em]">模型用量</h3>
      <div role="radiogroup" aria-label="统计周期" className="flex gap-0.5">
        {[7, 30].map((days, i) => <button key={days} type="button" role="radio" aria-checked={i === period} tabIndex={i === period ? 0 : -1}
          className="h-6 cursor-pointer rounded-md px-2 text-xs font-medium leading-5 text-fg-grey-700 hover:bg-fg-grey-50 focus-visible:outline-2 aria-checked:bg-fg-grey-100 aria-checked:text-fg-black"
          onClick={() => setPeriod(i)} onKeyDown={event => {
            const next = event.key === "Home" ? 0 : event.key === "End" ? 1 : ["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key) ? 1-i : undefined;
            if (next === undefined) return;
            event.preventDefault();
            setPeriod(next);
            event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
          }}>{days} 天</button>)}
      </div>
    </div>
    <div className="grid gap-3 @min-[480px]:grid-cols-2">
      {metrics.map(({ title, values, format, trend, data }, i) => {
        const daily = data.slice(0,period ? 30 : 7);
        const low = Math.min(...daily);
        const high = Math.max(...daily);
        const points = daily.map(n => i === 1 ? n / (period ? 600000 : 500000) : 10 + 80 * (n-low) / (high-low || 1));
        const options = { ...format, minimumFractionDigits: i >= 2 ? 2 : 0, maximumFractionDigits: 2 };
        const formatter = new Intl.NumberFormat("en-US", options);
        const sampleFormat = new Intl.NumberFormat("en-US", { ...options, maximumFractionDigits: i === 0 ? 0 : i === 1 ? 1 : 2 });
        const samples = daily.map((n,j) => {
          const day = (period ? 8 : 31) + j;
          return sampleFormat.format(n) + " · " + (day > 28 ? "3月" + (day-28) : "2月" + day) + "日";
        });
        const change = Math.abs(trend[period]) + "%";
        const upward = trend[period] > 0;
        const open = () => inspect({title,values:samples});
        return <div key={title} className="group/metric relative min-w-0">
          <button type="button" className="absolute inset-0 z-[1] cursor-pointer rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2"
            aria-label={title + "详情，" + formatter.format(values[period]) + "，" + comparison + (trend[period] ? (upward ? "上升" : "下降") + change : "持平")}
            onClick={open} />
          <StatCard title={title} layout="usage" density="compact" width="full" value={values[period]} animateValue motion={preview ? "none" : "auto"}
            className="pointer-events-none group-hover/metric:shadow-sm motion-safe:transition-shadow motion-safe:duration-[160ms] [&_[data-usage-chart]]:pointer-events-auto"
            locale="en-US" numberFormat={options} trend={change} trendDirection={upward ? "up" : "down"} lowerIsBetter={i >= 2}
            subtitle={comparison} chartPosition={beside ? "beside" : "below"}
            chart={<UsagePlot key={period} title={title} points={points} samples={samples} bars={i === 1} preview={preview} beside={beside} onOpen={open} />} />
        </div>;
      })}
    </div>
    {!preview && <Modal open={!!detail} title={detail?.title ?? ""} onOpenChange={v => { if (!v) inspect(undefined); }}>
      <label className="mb-3 flex cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" checked={beside} onChange={event => setBeside(event.target.checked)} className="accent-foreground" />图表居右
      </label>
      <div className="max-h-[50vh] overflow-y-auto text-sm leading-7 tabular-nums">
        {detail?.values.map(value => <p key={value}>{value}</p>)}
      </div>
    </Modal>}
  </div>;
}

const reportAction = "flex min-h-7 cursor-pointer items-center gap-1.5 rounded-md bg-background pr-2.5 pl-1.5 text-left font-medium tracking-[0.04em] text-fg-black shadow-xs ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-grey-50 active:scale-[.97] active:bg-fg-grey-100 motion-safe:[transition:background-color_140ms,scale_160ms] [&_svg]:shrink-0 [&_svg]:text-foreground/50";
const draft = { title: "草稿已保存", description: "第三季度经营报告 · 更改已保留", status: "success", duration: 9000 } as const;
const uploaded = { title: "报告已上传", description: "已与财务部的 4 位同事共享", status: "success", duration: 9000 } as const;

function ReportActions({ preview }: { preview: boolean }) {
  const { toast, promise, dismiss, update } = useToast();
  const [deleted, setDeleted] = useState(false);
  const deletion = useRef<string | undefined>(undefined);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (preview || panel.current?.closest("[inert]")) return;
    let finish: number | undefined;
    const start = window.setTimeout(() => {
      toast(draft);
      toast({ title: "文件已移至回收站", description: "年度预算.xlsx", icon: <TrashBinMinimalisticLinear size={16} />, duration: 9000,
        action: { label: "撤销", onClick: () => toast({ title: "文件已恢复", description: "年度预算.xlsx", status: "success" }) } });
      const upload = toast({ title: "正在上传…", description: "第三季度经营报告.pdf · 4.2 MB", status: "loading", duration: 0 });
      finish = window.setTimeout(() => update(upload, uploaded), 1350);
    }, 100);
    return () => { window.clearTimeout(start); window.clearTimeout(finish); };
  }, [preview, toast, update]);
  function run(sync: boolean) {
    const work = new Promise<void>((resolve, reject) => setTimeout(() => {
      if (sync) reject(new Error("offline"));
      else resolve();
    }, 2500));
    void promise(work, {
      loading: { title: sync ? "正在同步…" : "正在上传…", description: "第三季度经营报告.pdf · 4.2 MB" },
      success: uploaded,
      error: { title: "同步失败", description: "网络连接已断开，请稍后再试。", duration: 9000 },
    }).catch(() => { /* The error notification already explains the simulated failure. */ });
  }
  function restore() {
    setDeleted(false);
    toast({ title: "文件已恢复", description: "第三季度经营报告.pdf", status: "success" });
  }
  return <div ref={panel} inert={preview || undefined} className="relative z-10 text-[13px] leading-5 text-fg-black">
    <div className="rounded-[10px] bg-background p-3 shadow-xs ring-1 ring-inset ring-foreground/10">
      <div className="flex items-center gap-2.5 pb-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-md text-foreground/50 ring-1 ring-inset ring-foreground/10"><DocumentTextLinear size={16} /></span>
        <div>
          <div className="font-medium tracking-[0.04em]">第三季度经营报告</div>
          <p className="mt-0.5 text-xs leading-[18px] text-foreground/55">{deleted ? "已移至回收站" : "财务部 · 2 分钟前编辑"}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={deleted} className={reportAction} onClick={() => toast(draft)}><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" aria-hidden><path d="M2.5 3q0-.5.5-.5h7.5l3 3V13q0 .5-.5.5H3q-.5 0-.5-.5zM5 2.5v3h5v-3M5 13.5v-4h6v4" /></svg>保存草稿</button>
        {deleted ? <button type="button" className={reportAction} onClick={() => {
          if (deletion.current) dismiss(deletion.current);
          restore();
        }}><RefreshLinear size={15} />恢复文件</button> :
          <button type="button" className={reportAction} onClick={() => {
            setDeleted(true);
            deletion.current = toast({ title: "文件已移至回收站", description: "第三季度经营报告.pdf", icon: <TrashBinMinimalisticLinear size={16} />, duration: 9000,
              action: { label: "撤销", onClick: restore } });
          }}><TrashBinMinimalisticLinear size={15} />删除文件</button>}
        <button type="button" disabled={deleted} className={reportAction} onClick={() => run(false)}><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M8 10V2.5M5 5.5l3-3 3 3M3 10v2q0 1 1 1h8q1 0 1-1v-2" /></svg>上传报告</button>
        <button type="button" disabled={deleted} className={reportAction} onClick={() => run(true)}><RefreshLinear size={15} />同步</button>
      </div>
    </div>
    <p className="pt-2.5 text-center text-xs leading-[18px] text-foreground/55">按 <kbd className="rounded bg-foreground/5 px-1 font-mono text-[11px] text-foreground/75">F8</kbd> 跳转到通知</p>
  </div>;
}

export function ToastProviderDemo({ preview = false }: { preview?: boolean } = {}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (preview) return;
    function focusNotification(event: KeyboardEvent) {
      const container = root.current;
      if (event.key !== "F8" || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        !container || container.closest("[inert]") || !container.getClientRects().length) return;
      const active = container.querySelector<HTMLElement>("[data-toast-id]:not([inert],[data-ending-style])");
      if (!active) return;
      event.preventDefault();
      active.focus();
    }
    window.addEventListener("keydown", focusNotification);
    return () => window.removeEventListener("keydown", focusNotification);
  }, [preview]);
  return <div ref={root} data-preview={preview} className="flex w-full min-w-0 max-w-[324px] origin-top flex-col sm:data-[preview=false]:scale-110 gap-3 data-[preview=true]:[&_.forge-toast-list]:hidden [[inert]_&_.forge-toast-list]:hidden [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-50">
    <ToastProvider stacked inline><ReportActions preview={preview} /></ToastProvider>
    {preview && <div aria-hidden className="relative h-[84px]">
      {[2, 1, 0].map(index => <div key={index} className="absolute inset-x-0 top-0 flex h-16 origin-bottom gap-2 rounded-[10px] bg-background p-3 text-[13px] leading-5 shadow-md ring-1 ring-inset ring-foreground/10"
        style={{ transform: `translateY(${index * 10}px) scale(${1 - .05 * index})` }}>
        {index === 0 && <><CheckCircleLinear size={16} className="mt-0.5 text-fg-green-700" />
          <div><p className="font-medium tracking-[0.04em]">{uploaded.title}</p><p className="mt-0.5 text-xs leading-[18px] text-foreground/65">{uploaded.description}</p></div></>}
      </div>)}
    </div>}
  </div>;
}
