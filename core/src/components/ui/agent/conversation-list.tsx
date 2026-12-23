"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { AnimatePresence, motion as animated } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { ChatRoundLineLinear, ClockCircleLinear, CloseCircleLinear, MagniferLinear, PenLinear, PenNewSquareLinear, PinLinear, TrashBinMinimalisticLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ConversationItem = {
  id: string;
  title: string;
  /** Last activity; groups the list into today, yesterday, this week and earlier. */
  updatedAt?: number | Date;
  /** First line of the last message, shown under the title. */
  preview?: string;
  pinned?: boolean;
  /** The agent is still working in this conversation. */
  running?: boolean;
  /** Has a reply the user has not read. */
  unread?: boolean;
};

export type ConversationListProps = {
  items: ConversationItem[];
  currentId?: string;
  onSelect: (id: string) => void;
  onNew?: () => void;
  onRename?: (id: string, title: string) => void;
  onDelete?: (id: string) => void;
  onPin?: (id: string, pinned: boolean) => void;
  /** Shows a search field once there are more items than this. */
  searchAfter?: number;
  /** Show the history heading, selected conversation and date-group timeline outside a panel. */
  standalone?: boolean;
  /** Reference time for the groups; pass it when rendering on the server. */
  now?: number;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const iconAction = "grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-fg-grey-700 hover:bg-fg-black/[.07] focus-visible:outline-2";

function groupOf(item: ConversationItem, now: number): "pinned" | "today" | "yesterday" | "week" | "earlier" | "none" {
  if (item.pinned) return "pinned";
  if (item.updatedAt === undefined) return "none";
  const time = item.updatedAt instanceof Date ? item.updatedAt.getTime() : item.updatedAt;
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const start = today.getTime();
  if (time >= start) return "today";
  if (time >= today.setDate(today.getDate() - 1)) return "yesterday";
  if (time >= today.setDate(today.getDate() - 5)) return "week";
  return "earlier";
}

const GROUPS = [
  { key: "pinned", zh: "置顶", en: "Pinned" },
  { key: "today", zh: "今天", en: "Today" },
  { key: "yesterday", zh: "昨天", en: "Yesterday" },
  { key: "week", zh: "7 天内", en: "Previous 7 days" },
  { key: "earlier", zh: "更早", en: "Earlier" },
  { key: "none", zh: "", en: "" },
] as const;

/**
 * Earlier conversations: grouped by when they were last active, searchable, with pin, rename and
 * delete on each row, and a dot or spinner for unread replies and conversations still running.
 */
export function ConversationList({ items, currentId, onSelect, onNew, onRename, onDelete, onPin, searchAfter = 8, standalone = false, now: fixedNow, locale = "zh", motion = "auto", className }: ConversationListProps) {
  const reduced = useReducedMotion(motion);
  const [now] = useState(() => fixedNow ?? Date.now());
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<string>();
  const [draft, setDraft] = useState("");
  const [deleting, setDeleting] = useState<string>();
  const needle = query.trim().toLowerCase();
  const shown = needle ? items.filter(item => `${item.title} ${item.preview ?? ""}`.toLowerCase().includes(needle)) : items;
  const reference = fixedNow ?? now;
  const scroll = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const create = useRef<HTMLButtonElement>(null);
  const restore = useRef<string | null>(null);
  const heading = pick(locale, "历史对话", "Conversations");
  const selected = items.find(item => item.id === currentId);
  const groups = GROUPS.map(group => ({ ...group, rows: shown.filter(item => groupOf(item, reference) === group.key) }));
  const ordered = groups.flatMap(group => group.rows);
  useLayoutEffect(() => {
    const id = restore.current;
    if (id === null) return;
    restore.current = null;
    const rows = scroll.current?.querySelectorAll<HTMLButtonElement>("button[data-conversation]");
    const item = ordered.find(entry => entry.id === id);
    const row = item && Array.from(rows ?? []).find(button =>
      button.dataset.conversation === id && button.dataset.group === groupOf(item, reference));
    (row ?? search.current ?? create.current ?? scroll.current)?.focus();
  });
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const canSearch = items.length > searchAfter || query.length > 0;
  const actions = onPin || onRename || onDelete;
  const field = "h-7 min-w-0 flex-1 rounded-[7px] bg-fg-black/[.045] text-[13px] leading-5 text-fg-black placeholder:text-fg-grey-700 focus-visible:outline-2 focus-visible:outline-foreground";
  function cancel(id: string) {
    setDeleting(undefined);
    setEditing(undefined);
    restore.current = id;
  }
  function filter(value: string) {
    setQuery(value);
    setEditing(undefined);
    setDeleting(undefined);
    if (scroll.current) scroll.current.scrollTop = 0;
  }
  function rename(item: ConversationItem) {
    setDeleting(undefined);
    setEditing(item.id);
    setDraft(item.title);
  }
  const appear = reduced ? undefined : "transition-[opacity,filter] duration-200 ease-[cubic-bezier(.32,.72,.24,1)] starting:opacity-0 starting:blur-[4px]";

  return (
    <nav aria-label={heading} className={cn("@container flex min-w-0 flex-col text-[13px] leading-5 text-fg-black",
      standalone && "forge-surface-card w-full max-w-[580px] rounded-xl bg-background shadow-xs ring-1 ring-fg-grey-200", className)}>
      {standalone && <header className="flex min-h-[38px] shrink-0 items-center gap-2 pt-3 pr-4 pb-1.5 pl-3.5">
        <ClockCircleLinear size={16} aria-hidden className="shrink-0 text-fg-grey-700" />
        <h3 className={cn("shrink-0 font-medium", labelTracking(heading))}>{heading}</h3>
        <span title={selected?.title} className="min-w-0 flex-1 truncate text-fg-grey-700">{selected?.title}</span>
        <span role="status" className="ml-auto shrink-0 text-xs leading-4 text-fg-grey-700 tabular-nums">
          {shown.length}{needle && " / " + items.length} {text("条对话", shown.length === 1 ? "chat" : "chats")}
        </span>
      </header>}
      {(canSearch || onNew) && <div className={cn("flex shrink-0 flex-wrap items-center gap-2",
        standalone ? "px-3.5 pt-1 pb-1.5" : "border-b border-fg-grey-200 p-2.5")}>
        {canSearch && <div className="relative flex min-w-0 flex-1 basis-28 items-center">
          <MagniferLinear aria-hidden size={16} className="pointer-events-none absolute left-2 text-fg-grey-700" />
          <input ref={search} type="search" value={query} onChange={event => filter(event.target.value)}
            onKeyDown={event => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === "Escape" && query) { event.stopPropagation(); event.preventDefault(); filter(""); }
              if (event.key === "ArrowDown" && ordered.length) {
                event.preventDefault();
                const rows = scroll.current?.querySelectorAll<HTMLButtonElement>("button[data-conversation]");
                Array.from(rows ?? []).find(button => button.dataset.conversation === ordered[0].id)?.focus();
              }
            }}
            placeholder={text("搜索对话", "Search")} aria-label={text("搜索对话", "Search conversations")} className={cn(field, "px-8 [&::-webkit-search-cancel-button]:hidden")} />
          {query && <button type="button" aria-label={text("清空搜索", "Clear search")} className={cn(iconAction, "absolute right-0")}
            onClick={() => { filter(""); search.current?.focus(); }}><CloseCircleLinear size={14} aria-hidden /></button>}
        </div>}
        {onNew && <button ref={create} type="button" onClick={() => {
          setQuery("");
          setDeleting(undefined);
          setEditing(undefined);
          if (scroll.current) scroll.current.scrollTop = 0;
          onNew();
        }} className={cn("ml-auto inline-flex min-h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md bg-foreground px-2.5 font-medium text-background hover:opacity-90 focus-visible:outline-2", labelTracking(text("新对话", "New chat")), !reduced && "transition-opacity duration-150")}>
          <PenNewSquareLinear aria-hidden size={16} />{text("新对话", "New chat")}
        </button>}
      </div>}
      <div ref={scroll} tabIndex={-1} className={cn("min-h-0 overflow-y-auto overscroll-contain pb-2.5 focus-visible:outline-2 focus-visible:-outline-offset-2", standalone ? "px-3.5" : "px-2")}>
        {groups.map(group => {
          const rows = group.rows;
          if (!rows.length) return null;
          return (
            <section key={group.key}>
              {group.zh && <h4 className={cn("flex min-h-[26px] items-center gap-1.5 text-xs leading-[18px] text-fg-grey-700", !standalone && "px-2")}>
                <span className={labelTracking(text(group.zh, group.en))}>{text(group.zh, group.en)}</span>
                <span className="text-fg-grey-600 tabular-nums">{rows.length}</span>
              </h4>}
              <ul>
                <AnimatePresence initial={false}>
                  {rows.map((item, index) => {
                    const current = item.id === currentId;
                    const pinLabel = item.pinned ? text("取消置顶", "Unpin") : text("置顶", "Pin");
                    return (
                      <animated.li key={item.id} layout={reduced ? false : "position"}
                        initial={reduced ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: reduced ? 0 : .22, ease: [.32, .72, .24, 1], layout: { duration: reduced ? 0 : .24 } }}
                        exit={{ opacity: 0, transition: { duration: reduced ? 0 : .12 } }}
                        className={cn("group relative flex min-w-0 items-center rounded-[7px]", !reduced && "transition-colors duration-150", current ? "bg-fg-black/[.05]" : "hover:bg-fg-black/[.035]")}>
                        {standalone && <span aria-hidden className="pointer-events-none relative w-6 shrink-0 self-stretch">
                          {rows.length > 1 && <span className={cn("absolute left-2 w-px origin-top bg-fg-grey-300", !reduced && "motion-safe:animate-[forge-checkpoint-line_260ms_cubic-bezier(.32,.72,.24,1)]",
                            index === 0 ? "top-1/2" : "top-0", index === rows.length - 1 ? "bottom-1/2" : "bottom-0")} />}
                          <span className={cn("absolute top-1/2 left-2 size-2 -translate-1/2 rounded-full ring-2 ring-background", current ? "bg-foreground" : "scale-75 bg-fg-grey-500",
                            !reduced && "transition-[scale,opacity,background-color] duration-[200ms,200ms,240ms] ease-[cubic-bezier(.32,.72,.24,1)] starting:scale-[.4] starting:opacity-0")} />
                        </span>}
                        {editing === item.id ? (
                          <form className={cn("flex min-h-[30px] min-w-0 flex-1 items-center gap-1 py-px pr-1", appear)}
                            onSubmit={event => {
                              event.preventDefault();
                              if (!draft.trim()) return;
                              onRename?.(item.id, draft.trim());
                              cancel(item.id);
                            }} onKeyDown={event => { if (!event.nativeEvent.isComposing && event.key === "Escape") { event.stopPropagation(); cancel(item.id); } }}>
                            <input autoFocus value={draft} onChange={event => setDraft(event.target.value)}
                              aria-label={text("对话名称", "Conversation name")} className={cn(field, "px-2")} />
                            <button type="button" onClick={() => cancel(item.id)} className="cursor-pointer rounded-md px-2 py-1 hover:bg-fg-grey-200">{text("取消", "Cancel")}</button>
                            <button type="submit" disabled={!draft.trim()} className={cn("cursor-pointer rounded-md bg-foreground px-2 py-1 text-background disabled:opacity-50", !reduced && "transition-opacity duration-150")}>{text("保存", "Save")}</button>
                          </form>
                        ) : deleting === item.id ? (
                          <div role="alertdialog" aria-label={text("删除对话", "Delete conversation")} onKeyDown={event => { if (!event.nativeEvent.isComposing && event.key === "Escape") { event.stopPropagation(); cancel(item.id); } }}
                            className="flex min-w-0 flex-1 flex-wrap items-center gap-1 p-2">
                            <span className="min-w-0 flex-1 basis-24 [overflow-wrap:anywhere]">{text("删除「" + item.title + "」？", 'Delete "' + item.title + '"?')}</span>
                            <button autoFocus type="button" onClick={() => cancel(item.id)} className="cursor-pointer rounded-md px-2 py-1 hover:bg-fg-grey-200">{text("取消", "Cancel")}</button>
                            <button type="button" onClick={() => {
                              const position = ordered.findIndex(row => row.id === item.id);
                              restore.current = (ordered[position + 1] ?? ordered[position - 1])?.id ?? "";
                              onDelete?.(item.id);
                              setDeleting(undefined);
                            }} className="cursor-pointer rounded-md bg-fg-red px-2.5 py-1 font-medium text-white">{text("删除", "Delete")}</button>
                          </div>
                        ) : (
                          <>
                            <button type="button" data-conversation={item.id} data-group={group.key} aria-current={current || undefined}
                              onClick={() => { setEditing(undefined); setDeleting(undefined); onSelect(item.id); }}
                              title={item.title}
                              onKeyDown={event => {
                                if (event.nativeEvent.isComposing) return;
                                if (event.key === "F2" && onRename) { event.preventDefault(); rename(item); return; }
                                const position = ordered.findIndex(row => row.id === item.id);
                                const target = event.key === "ArrowDown" ? position + 1 : event.key === "ArrowUp" ? position - 1 :
                                  event.key === "Home" ? 0 : event.key === "End" ? ordered.length - 1 : null;
                                if (target === null) return;
                                event.preventDefault();
                                if (target < 0) { search.current?.focus(); return; }
                                const buttons = Array.from(scroll.current?.querySelectorAll<HTMLButtonElement>("button[data-conversation]") ?? []);
                                buttons.find(button => button.dataset.conversation === ordered[target]?.id && button.dataset.group === groupOf(ordered[target], reference))?.focus();
                              }}
                              className={cn("flex min-h-[30px] min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-[7px] pr-2 py-1 text-left focus-visible:outline-2 focus-visible:-outline-offset-2",
                                standalone ? "@min-[470px]:py-0.5" : "pl-2")}>
                              {item.running ? <span role="img" aria-label={text("运行中", "Running")} className={cn("size-4 shrink-0 rounded-full border-2 border-fg-grey-300 border-t-foreground", !reduced && "motion-safe:animate-spin")} /> :
                                item.pinned ? <PinLinear size={16} aria-hidden className="shrink-0 text-fg-grey-700" /> :
                                <ChatRoundLineLinear size={16} aria-hidden className="shrink-0 text-fg-grey-700" />}
                              <span className={cn("flex min-w-0 flex-1 flex-col gap-0.5", standalone && "@min-[470px]:flex-row @min-[470px]:items-center @min-[470px]:gap-2")}>
                                <span className={cn("truncate", labelTracking(item.title), (current || item.unread) && "font-medium",
                                  standalone && item.preview && "@min-[470px]:max-w-[48%] @min-[470px]:shrink-0")}>{item.title}</span>
                                {item.preview && <span title={item.preview} className={cn("truncate text-xs leading-[18px] text-fg-grey-700",
                                  standalone && !reduced && "transition-[opacity,filter] duration-[320ms] ease-[cubic-bezier(.32,.72,.24,1)] starting:opacity-0 starting:blur-[4px]",
                                  standalone && "@min-[470px]:ml-auto @min-[470px]:rounded-md @min-[470px]:bg-fg-black/[.04] @min-[470px]:px-1.5 @min-[470px]:py-0.5")}>{item.preview}</span>}
                              </span>
                              {item.unread && <span role="img" aria-label={text("有新回复", "Unread")} className="size-1.5 shrink-0 rounded-full bg-foreground" />}
                            </button>
                            {actions && <span role="group" aria-label={item.title} className={cn("mr-1 flex shrink-0 items-center focus-within:opacity-100 group-hover:opacity-100", !current && "pointer-fine:opacity-0", !reduced && "transition-opacity duration-150")}>
                              {onPin && <TogglePrimitive title={pinLabel} aria-label={pinLabel} pressed={Boolean(item.pinned)} onPressedChange={next => { restore.current = item.id; onPin(item.id, next); }}
                                className={cn(iconAction, "aria-pressed:text-fg-black")}><PinLinear aria-hidden size={15} /></TogglePrimitive>}
                              {onRename && <button type="button" title={text("重命名", "Rename")} aria-label={text("重命名", "Rename")}
                                onClick={() => rename(item)} className={iconAction}><PenLinear aria-hidden size={15} /></button>}
                              {onDelete && <button type="button" title={text("删除", "Delete")} aria-label={text("删除", "Delete")}
                                onClick={() => { setEditing(undefined); setDeleting(item.id); }} className={cn(iconAction, "hover:text-fg-red")}><TrashBinMinimalisticLinear aria-hidden size={15} /></button>}
                            </span>}
                          </>
                        )}
                      </animated.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
            </section>
          );
        })}
        {!shown.length && <p role="status" className="px-3 py-6 text-center text-fg-grey-700">{needle ? text("没有找到相关对话", "No matches") : text("还没有对话", "No conversations yet")}</p>}
      </div>
    </nav>
  );
}
