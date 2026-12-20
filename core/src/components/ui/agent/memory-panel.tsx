"use client";

import { useState } from "react";
import { MagniferLinear, PauseLinear, PenLinear, PlayCircleBold, TrashBinMinimalisticLinear } from "../../../icons";
import { Toggle } from "../forms/selection-control";
import { accentButton, iconAction, rowAction, SoftBadge } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type MemoryItem = { id: string; text: string; category: string; source: string; paused?: boolean };
export type MemoryPanelProps = {
  items: MemoryItem[];
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  onChange: (items: MemoryItem[]) => void;
  onAdd?: (text: string, category: string) => void;
  locale?: AgentLocale;
  className?: string;
};

export function MemoryPanel({ items, enabled, onEnabledChange, onChange, onAdd, locale = "zh", className }: MemoryPanelProps) {
  const [filter, setFilter] = useState<string>();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState(false);
  const [draft, setDraft] = useState<{ id?: string; text: string; category: string }>();
  const [removed, setRemoved] = useState<{ item: MemoryItem; index: number }>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const categories = [...new Set(items.map(item => item.category))];
  const selected = categories.find(name => name === filter);
  const matches = items.filter(item => [item.text, item.source, item.category].some(value => value.toLowerCase().includes(query.trim().toLowerCase())));
  const shown = matches.filter(item => selected == null || selected === item.category);
  const paused = items.filter(item => item.paused).length;
  const title = t("使用记忆", "Use memory");
  const input = "min-w-0 w-full rounded-lg border border-fg-grey-300 bg-background px-2 py-2 text-sm";
  const editor = draft && <form className="space-y-2" onSubmit={e => {
    e.preventDefault();
    const text = draft.text.trim();
    const category = draft.category.trim();
    if (!text || !category) return;
    if (draft.id == null) onAdd?.(text, category);
    else onChange(items.map(item => item.id === draft.id ? { ...item, text, category } : item));
    setFilter(category);
    setQuery("");
    setDraft(undefined);
  }}>
    <input aria-label={t("分类", "Category")} className={input} value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })} />
    <textarea autoFocus aria-label={t("记忆内容", "Memory text")} className={input} rows={2} value={draft.text} onChange={e => setDraft({ ...draft, text: e.target.value })} />
    <div className="flex items-center gap-2">
      <button className={accentButton} disabled={!draft.text.trim() || !draft.category.trim()}>{t("保存", "Save")}</button>
      <button type="button" className={rowAction} onClick={() => setDraft(undefined)}>{t("取消", "Cancel")}</button>
    </div>
  </form>;

  return <section className={cn("forge-surface-card w-full min-w-0 space-y-3 rounded-2xl border border-fg-grey-200 bg-background p-4 text-xs text-fg-black [overflow-wrap:anywhere]", className)}>
    <header className="flex flex-wrap items-center gap-2">
      <h3 className="mr-auto text-sm font-medium">{t("记忆", "Memory")} · {items.length}</h3>
      <span>{title}</span><Toggle size="sm" checked={enabled} onChange={onEnabledChange} ariaLabel={title} />
    </header>
    {!enabled && <p role="status" className="rounded-lg bg-fg-grey-50 p-2">{t("已停止使用全部记忆，仍可管理条目。", "Memory is off. You can still manage entries.")}</p>}
    <div className="flex flex-wrap gap-1">
      {[undefined, ...categories].map(category => <button type="button" key={JSON.stringify([category])} aria-pressed={selected === category}
        className={cn("rounded-lg px-2 py-1.5", selected === category ? "bg-fg-grey-100 font-medium" : "text-fg-grey-700 hover:bg-fg-grey-50")}
        onClick={() => { setFilter(category); setDraft(undefined); }}>
        {category ?? t("全部", "All")} {category == null ? matches.length : matches.filter(item => item.category === category).length}
      </button>)}
      <button type="button" aria-label={t("搜索记忆", "Search memory")} aria-expanded={search} className={cn(iconAction, "ml-auto")}
        onClick={() => { setSearch(!search); setQuery(""); }}><MagniferLinear size={15} /></button>
    </div>
    {search && <input type="search" autoFocus className={input} value={query} aria-label={t("关键词", "Keyword")} placeholder={t("按内容或来源搜索", "Search by text or source")} onChange={e => { setQuery(e.target.value); setDraft(undefined); }} />}
    <div className="max-h-96 space-y-4 overflow-y-auto pr-1">
      {!shown.length && <p className="py-4 text-center">{t("暂无匹配的记忆", "No matching memories")}</p>}
      {categories.map(category => {
        const group = shown.filter(item => item.category === category);
        return group.length > 0 && <section key={category}>
          <h4 className="mb-1 text-fg-grey-700">{category}</h4>
          <ul className="divide-y divide-fg-grey-100">
            {group.map(item => <li key={item.id} className="py-2">
              {draft?.id === item.id ? editor : <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-0 flex-[1_1_10rem] space-y-1">
                  <p className={cn("text-sm", (!enabled || item.paused) && "text-fg-grey-700")}>{item.text}</p>
                  <div className="flex flex-wrap items-center gap-2 text-fg-grey-700">{item.source}{item.paused && <SoftBadge tone="yellow">{t("已暂停", "Paused")}</SoftBadge>}</div>
                </div>
                <div className="flex gap-1">
                  <button type="button" className={iconAction} aria-label={t("编辑 ", "Edit ") + item.text} onClick={() => setDraft(item)}><PenLinear size={14} /></button>
                  <button type="button" className={iconAction} aria-label={(item.paused ? t("恢复 ", "Resume ") : t("暂停 ", "Pause ")) + item.text}
                    onClick={() => onChange(items.map(row => row.id === item.id ? { ...row, paused: !row.paused } : row))}>
                    {item.paused ? <PlayCircleBold size={15} /> : <PauseLinear size={15} />}
                  </button>
                  <button type="button" className={iconAction} aria-label={t("忘记 ", "Forget ") + item.text} onClick={() => {
                    setRemoved({ item, index: items.indexOf(item) });
                    onChange(items.filter(row => row.id !== item.id));
                  }}><TrashBinMinimalisticLinear size={15} /></button>
                </div>
              </div>}
            </li>)}
          </ul>
        </section>;
      })}
    </div>
    {onAdd && (draft && draft.id == null ? editor : <button type="button" className={rowAction} onClick={() => setDraft({ category: selected ?? categories[0] ?? t("偏好", "Preferences"), text: "" })}>{t("新增记忆", "New memory")}</button>)}
    <footer className="flex flex-wrap items-center gap-2 border-t border-fg-grey-200 pt-3 text-fg-grey-700">
      <span role="status" className="mr-auto">{t(items.length + " 条记忆 · " + paused + " 条暂停", items.length + " memories · " + paused + " paused")}</span>
      {removed && !items.some(item => item.id === removed.item.id) && <button type="button" className={rowAction} onClick={() => {
        const restored = items.slice();
        restored.splice(removed.index, 0, removed.item);
        onChange(restored);
        setRemoved(undefined);
        setFilter(undefined);
        setQuery("");
      }}>{t("撤销忘记", "Undo forget")}</button>}
    </footer>
  </section>;
}
