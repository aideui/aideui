"use client";

import { useRef, useState } from "react";
import { Button } from "@aideui/core";

export interface ClientRecord {
  id: string;
  author: string;
  time: string;
  text: string;
  kind: "笔记" | "报告" | "文件";
  files?: File[];
}
export interface ContextClient {
  id: string;
  name: string;
  industry: string;
  updated: string;
  metrics: { name: string; value: string; series: number[] }[];
  records: ClientRecord[];
}
export interface ClientContextProps {
  clients?: ContextClient[];
  onAdd?: (clientId: string, entry: ClientRecord) => void;
  onClientChange?: (id: string) => void;
}

const sample: ContextClient[] = ["远航物流", "松林科技"].map((name, i) => ({
  id: "company-" + i,
  name,
  industry: i ? "企业软件" : "供应链服务",
  updated: i ? "12 分钟前" : "2 分钟前",
  metrics: ["月经常性收入", "现金余额", "毛利率", "月净支出"].map((label, j) => ({
    name: label,
    value: (i ? ["¥32.1 万", "¥420 万", "71.2%", "¥19 万"] : ["¥48.2 万", "¥612 万", "64.1%", "¥36 万"])[j],
    series: Array.from({ length: 15 }, (_, k) => 12 + (j % 2 ? 14 - k : k) + ((k * 7 + j + i) % 5)),
  })),
  records: [
    {
      id: "note",
      author: "林安",
      time: "今天",
      kind: "笔记",
      text: i ? "下次沟通确认产品续费计划。" : "财务负责人希望按区域拆分 @月度损益表。",
    },
    { id: "report", author: "周钰", time: "昨天", kind: "报告", text: i ? "续费分析" : "月度损益表" },
    { id: "file", author: "周钰", time: "周一", kind: "文件", text: i ? "客户访谈.pdf" : "年度预算.xlsx" },
    { id: "cash", author: "林安", time: "上周", kind: "报告", text: "现金流预测" },
  ] as ClientRecord[],
}));

export function ClientContext({ clients = sample, onAdd, onClientChange }: ClientContextProps) {
  const [id, choose] = useState(clients[0]?.id);
  const [entries, save] = useState<Record<string, ClientRecord[]>>({});
  const [drafts, edit] = useState<Record<string, string>>({});
  const [uploads, attach] = useState<Record<string, File[]>>({});
  const [q, search] = useState(""),
    [kind, filter] = useState("全部"),
    [tab, go] = useState("动态");
  const [metric, select] = useState<string>();
  const sequence = useRef(0),
    area = useRef<HTMLTextAreaElement>(null);
  const client = clients.find((c) => c.id === id) ?? clients[0];
  if (!client) return <p>暂无客户</p>;
  const key = client.id,
    draft = drafts[key] ?? "",
    files = uploads[key] ?? [];
  const records = [...(entries[key] ?? []), ...client.records];
  const mention = draft.match(/@([^@\s]*)$/);
  const reports = records.filter((r) => r.kind === "报告" && mention && r.text.includes(mention[1]));
  function setDraft(value: string) {
    edit({ ...drafts, [key]: value });
  }
  function submit() {
    if (!draft.trim() && !files.length) return;
    const entry: ClientRecord = {
      id: "local-" + ++sequence.current,
      author: "我",
      time: "刚刚",
      kind: files.length ? "文件" : "笔记",
      text: draft.trim(),
      files,
    };
    onAdd?.(key, entry);
    save({ ...entries, [key]: [entry, ...(entries[key] ?? [])] });
    setDraft("");
    attach({ ...uploads, [key]: [] });
    search("");
    filter("全部");
    go("动态");
  }
  const visible = records.filter(
    (r) =>
      (tab === "动态" || r.kind === tab) &&
      (kind === "全部" || kind === r.kind) &&
      [r.author, r.text, ...(r.files ?? []).map((f) => f.name)]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <section
      aria-label="客户协作记录"
      className="mx-auto max-w-5xl space-y-5 rounded-xl bg-background p-4 text-sm sm:p-6"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{client.name}</h2>
          <p className="text-xs text-fg-grey-600">
            {client.industry} · 更新于{client.updated}
          </p>
        </div>
        <select
          aria-label="切换客户"
          className="rounded-lg border border-fg-grey-200 bg-background p-2"
          value={key}
          onChange={(e) => {
            choose(e.target.value);
            onClientChange?.(e.target.value);
            search("");
            filter("全部");
            go("动态");
            select(undefined);
          }}
        >
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </header>
      <div key={key} className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {client.metrics.map(({ name, value, series }, i) => {
          const min = Math.min(...series),
            span = Math.max(1, Math.max(...series) - min);
          return (
            <button
              type="button"
              key={name}
              aria-pressed={metric === name}
              onClick={() => select(metric === name ? undefined : name)}
              className="min-w-0 cursor-pointer rounded-lg border border-fg-grey-200 p-3 text-left motion-safe:animate-[forge-fade-up_360ms_ease-out_backwards] aria-pressed:border-fg-blue"
              style={{ animationDelay: i * 80 + "ms", opacity: metric && metric !== name ? 0.38 : 1 }}
            >
              <span className="text-xs text-fg-grey-600">{name}</span>
              <div className="flex flex-wrap items-center justify-between gap-1">
                <strong className="text-base">{value}</strong>
                <svg viewBox="0 0 80 32" className="w-16 text-fg-blue" aria-hidden>
                  <polyline
                    pathLength="1"
                    strokeDasharray="1"
                    stroke="currentColor"
                    strokeWidth="2"
                    fill="none"
                    className="motion-safe:starting:[stroke-dashoffset:1] motion-safe:transition-all motion-safe:duration-700"
                    points={series
                      .map((v, j) =>
                        [(j * 80) / Math.max(1, series.length - 1), 29 - ((v - min) * 26) / span].join(","),
                      )
                      .join(" ")}
                  />
                </svg>
              </div>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {["动态", "报告", "文件"].map((t) => (
          <button
            type="button"
            key={t}
            className="cursor-pointer rounded-lg px-3 py-2 aria-pressed:bg-fg-grey-100"
            aria-pressed={tab === t}
            onClick={() => {
              go(t);
              filter("全部");
            }}
          >
            {t}
          </button>
        ))}
        <input
          type="search"
          className="min-w-0 flex-1 basis-36 rounded-lg border border-fg-grey-200 p-2"
          aria-label="搜索记录"
          placeholder="搜索记录"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        {tab === "动态" && (
          <select
            aria-label="记录类型"
            className="rounded-lg border border-fg-grey-200 bg-background p-2"
            value={kind}
            onChange={(e) => filter(e.target.value)}
          >
            {["全部", "笔记", "文件", "报告"].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        )}
      </div>
      {tab === "动态" && (
        <div className="rounded-xl border border-fg-grey-200 p-3">
          <textarea
            ref={area}
            aria-label="共享笔记"
            className="w-full resize-none p-1"
            placeholder="记录进展，输入 @ 引用报告"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (!e.nativeEvent.isComposing && (e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                submit();
              }
            }}
          />
          {reports.map((r) => (
            <button
              type="button"
              key={r.id}
              className="mr-2 mb-2 cursor-pointer rounded bg-fg-grey-50 p-2 text-fg-blue"
              onClick={() => {
                setDraft(draft.slice(0, mention?.index) + "@" + r.text + " ");
                area.current?.focus();
              }}
            >
              @{r.text}
            </button>
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <label className="cursor-pointer rounded p-1 text-fg-blue focus-within:outline">
              添加文件
              <input
                type="file"
                multiple
                className="sr-only"
                onChange={(e) => {
                  attach({ ...uploads, [key]: files.concat(Array.from(e.target.files ?? [])) });
                  e.target.value = "";
                }}
              />
            </label>
            {files.map((f, i) => (
              <button
                type="button"
                key={i}
                className="cursor-pointer break-all"
                aria-label={"移除" + f.name}
                onClick={() => attach({ ...uploads, [key]: files.filter((_, j) => i !== j) })}
              >
                {f.name} ×
              </button>
            ))}
            <span className="ml-auto text-xs text-fg-grey-600">⌘ Enter</span>
            <Button color="blue" disabled={!draft.trim() && !files.length} onClick={submit}>
              添加记录
            </Button>
          </div>
        </div>
      )}
      <ol aria-live="polite">
        {visible.map((r) => (
          <li
            key={key + r.id}
            className="border-b border-fg-grey-200 py-3 motion-safe:animate-[forge-fade-up_300ms_ease-out]"
          >
            <strong>{r.author}</strong>{" "}
            <span className="text-xs text-fg-grey-600">
              {r.kind} · {r.time}
            </span>
            <p className="mt-1 whitespace-pre-wrap break-all">{r.text}</p>
            {r.files?.map((f, i) => (
              <span className="mr-2 break-all text-fg-blue" key={i}>
                {f.name}
              </span>
            ))}
          </li>
        ))}
      </ol>
      {!visible.length && <p role="status">没有匹配的记录</p>}
    </section>
  );
}
