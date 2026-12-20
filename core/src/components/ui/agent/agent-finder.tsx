"use client";

import { useState } from "react";
import { AltArrowLeftLinear, AltArrowRightLinear, DocumentTextBoldDuotone, FolderWithFilesBoldDuotone, ListCheckLinear, WidgetLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { ContextMenu } from "../dropdown-menu";
import { Modal } from "../modal";
import { pick, type AgentLocale } from "./agent-utils";

export type FinderEntry = {
  id: string;
  name: string;
  tokens: number;
  status: "done" | "running" | "failed" | "paused";
} & ({ kind: "agent"; children: FinderEntry[] } | { kind: "call"; input: string; output: string });

export type AgentFinderProps = {
  title: string;
  entries: FinderEntry[];
  onAction?: (entry: FinderEntry, action: "pause" | "restart" | "retry" | "remove") => void;
  description?: string;
  locale?: AgentLocale;
  className?: string;
};

function flatten(entries: FinderEntry[]): FinderEntry[] {
  return entries.flatMap(entry => entry.kind === "agent" ? [entry, ...flatten(entry.children)] : [entry]);
}

const tool = "rounded-md p-2 aria-pressed:bg-fg-grey-200 enabled:hover:bg-fg-grey-100 disabled:opacity-40";

export function AgentFinder({ title, entries, onAction, description, locale = "zh", className }: AgentFinderProps) {
  const [history, setHistory] = useState({ paths: [[]] as string[][], index: 0 });
  const [query, search] = useState("");
  const [list, toggle] = useState(false);
  const [positions, move] = useState<Record<string, [number, number]>>({});
  const [notice, report] = useState("");
  const [look, preview] = useState<string>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const path = history.paths[history.index];
  const crumbs: FinderEntry[] = [];
  let items = entries;
  for (const id of path) {
    const folder = items.find(entry => entry.id === id);
    if (folder?.kind !== "agent") break;
    crumbs.push(folder);
    items = folder.children;
  }
  const all = flatten(items);
  const calls = all.filter(entry => entry.kind === "call");
  const current = crumbs.at(-1);
  const term = query.trim().toLocaleLowerCase();
  const visible = items.filter(item => item.name.toLocaleLowerCase().includes(term));
  const file = items.find(entry => entry.id === look);
  const status = (e: FinderEntry) => e.status === "paused" ? t("已暂停", "Paused") : e.status === "running" ? t("运行中", "Running") : e.status === "failed" ? t("失败", "Failed") : t("完成", "Done");
  function visit(next: string[] | number) {
    search("");
    preview(undefined);
    if (typeof next === "number") setHistory({ ...history, index: next });
    else setHistory({ paths: [...history.paths.slice(0, history.index + 1), next], index: history.index + 1 });
  }
  const summary = [
    [t("助手", "Agents"), all.length - calls.length],
    [t("工具调用", "Tool calls"), calls.length],
    [t("失败调用", "Failed calls"), calls.filter(c => c.status === "failed").length],
    ["Tokens", all.reduce((sum, e) => sum + e.tokens, current?.tokens ?? 0)],
  ] as const;
  return <section className={cn("forge-surface-card @container w-full min-w-0 rounded-xl border border-fg-grey-200 text-sm text-fg-black", className)}>
    <header className="flex flex-wrap items-center gap-1 border-b border-fg-grey-200 p-2">
      <button type="button" className={tool} disabled={!history.index} aria-label={t("后退", "Back")} onClick={() => visit(history.index - 1)}><AltArrowLeftLinear size={16} /></button>
      <button type="button" className={tool} disabled={history.index === history.paths.length - 1} aria-label={t("前进", "Forward")} onClick={() => visit(history.index + 1)}><AltArrowRightLinear size={16} /></button>
      <div className="mr-auto min-w-0 px-1">
        <h4 className="truncate font-medium">{current?.name ?? title}</h4>
        <p className="text-xs text-fg-grey-800">{current ? status(current) : description}</p>
      </div>
      <button type="button" className={tool} aria-pressed={!list} aria-label={t("图标视图", "Icons")} onClick={() => toggle(false)}><WidgetLinear size={16} /></button>
      <button type="button" className={tool} aria-pressed={list} aria-label={t("列表视图", "List")} onClick={() => toggle(true)}><ListCheckLinear size={16} /></button>
      <input type="search" className="min-w-0 grow rounded-lg bg-fg-grey-100 px-3 py-1.5 @min-[36rem]:max-w-40"
        aria-label={t("搜索当前目录", "Search folder")} placeholder={t("搜索当前目录", "Search folder")} value={query} onChange={e => search(e.target.value)} />
    </header>
    <div className="grid @min-[36rem]:grid-cols-[minmax(0,1fr)_11rem]">
      <div className={cn("grid max-h-96 min-h-40 content-start gap-1 overflow-auto p-3", list ? "grid-cols-1" : "grid-cols-[repeat(auto-fill,minmax(6rem,1fr))]")}>
        {!visible.length && <p className="col-span-full p-4 text-fg-grey-800">{t("没有匹配项", "No matches")}</p>}
        {visible.map(entry => {
          const folder = entry.kind === "agent";
          const Icon = folder ? FolderWithFilesBoldDuotone : DocumentTextBoldDuotone;
          const open = () => folder ? visit([...crumbs.map(c => c.id), entry.id]) : preview(entry.id);
          const key = JSON.stringify([...path, entry.id]);
          const [x, y] = positions[key] ?? [0, 0];
          return <ContextMenu key={entry.id} areaClassName="min-w-0" areaLabel={entry.name} items={[
            { label: t("打开", "Open"), onSelect: open },
            { label: t("信息", "Info"), onSelect: () => preview(entry.id) },
            ...(folder ? [] : [{ label: t("复制请求", "Copy request"), onSelect: async () => {
              try { await navigator.clipboard.writeText(entry.input); report(t("已复制请求", "Request copied")); }
              catch { report(t("无法复制，请从信息卡手动复制", "Copy from the info card")); }
            } }]),
            ...(onAction ? [
              { label: t("暂停", "Pause"), disabled: entry.status !== "running", onSelect: () => onAction(entry, "pause") },
              { label: t("重启", "Restart"), onSelect: () => onAction(entry, "restart") },
              { label: t("重试", "Retry"), disabled: entry.status !== "failed", onSelect: () => onAction(entry, "retry") },
              { label: t("移除", "Remove"), onSelect: () => onAction(entry, "remove") },
            ] : []),
          ]}>
          <button type="button" title={entry.name} draggable={!list}
            style={{ width: "100%", transform: list ? undefined : `translate(${x}px,${y}px)` }}
            onDragStart={e => {
              const el = e.currentTarget;
              const area = el.parentElement?.parentElement;
              if (!area) return;
              const startX = e.clientX, startY = e.clientY;
              const rect = el.getBoundingClientRect(), bounds = area.getBoundingClientRect();
              el.ondragend = event => {
                el.ondragend = null;
                if (!event.clientX && !event.clientY) return;
                const dx = Math.min(bounds.right - rect.right, Math.max(bounds.left - rect.left, event.clientX - startX));
                const dy = Math.min(bounds.bottom - rect.bottom, Math.max(bounds.top - rect.top, event.clientY - startY));
                move(prev => ({ ...prev, [key]: [x + dx, y + dy] }));
              };
            }}
            onKeyDown={e => {
              if (e.key === " ") { e.preventDefault(); preview(entry.id); }
            }}
            onClick={open}
            className={cn("flex min-w-0 items-center gap-1 rounded-lg p-2 hover:bg-fg-grey-100", !list && "flex-col")}>
            <Icon className="shrink-0" color={folder ? "var(--fg-blue-500)" : "var(--fg-grey-800)"} size={list ? 22 : 46} />
            <span className="max-w-full truncate">{entry.name}</span>
            <span className={cn("shrink-0 text-xs text-fg-grey-800", list && "ml-auto", entry.status === "failed" && "text-fg-red")}>{status(entry)}</span>
          </button></ContextMenu>;
        })}
      </div>
      <aside className="space-y-3 border-t border-fg-grey-200 p-4 @min-[36rem]:border-t-0 @min-[36rem]:border-l">
        <div className="text-center"><FolderWithFilesBoldDuotone size={56} color="var(--fg-blue-500)" /></div>
        <p className="truncate text-center font-medium">{current?.name ?? title}</p>
        <dl className="space-y-2 text-xs text-fg-grey-800">
          {summary.map(([label, count]) => <div key={label} className="flex justify-between"><dt>{label}</dt><dd className="tabular-nums">{count}</dd></div>)}
        </dl>
      </aside>
    </div>
    <footer className="flex flex-wrap items-center gap-2 border-t border-fg-grey-200 p-3 text-xs">
      {[title, ...crumbs.map(c => c.name)].map((label, i) => <button key={i} type="button" disabled={i === crumbs.length}
        onClick={() => visit(path.slice(0, i))} className="wrap-anywhere enabled:hover:underline">{i > 0 && " / "}{label}</button>)}
      <span role="status">{notice}</span>
      {!!Object.keys(positions).length && <button type="button" onClick={() => move({})}>{t("整理图标", "Arrange icons")}</button>}
      <span className="ml-auto">{visible.length} {t("项", "items")}</span>
    </footer>
    <Modal open={!!file} onOpenChange={open => { if (!open) preview(undefined); }} title={file?.name ?? t("快速查看", "Quick Look")} locale={locale}>
      {file && <div className="space-y-3 text-sm text-fg-black">
        <p>{status(file)} · {file.tokens} tokens</p>
        {file.kind === "agent" ? file.children.map(child => <p key={child.id}>{child.name} · {status(child)}</p>) : [[t("请求", "Input"), file.input], [t("返回", "Output"), file.output]].map(([label, content]) =>
          <div key={label}><h5 className="mb-2 font-medium">{label}</h5>
            <pre className="max-h-48 overflow-auto rounded-lg bg-fg-grey-50 p-3 text-xs whitespace-pre-wrap wrap-anywhere">{content}</pre></div>)}
      </div>}
    </Modal>
  </section>;
}
