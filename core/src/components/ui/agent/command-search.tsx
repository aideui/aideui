"use client";

/**
 * Interaction pattern adapted from Beautiful UI (MIT, Shane Levine).
 * AideUI implementation with Solar icons and shared component tokens.
 */

import { useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CheckCircleLinear, CloseCircleLinear, MagniferLinear, StarsLinear } from "../../../icons";
import { useMovingIndicator, useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { accentColors, type AccentColor } from "../accent-utils";
import { SurfaceCard } from "../surface-card";
import { labelTracking } from "./agent-utils";

export type CommandSearchItem = {
  id: string;
  label: string;
  hint?: string;
  group?: string;
  keywords?: string[];
  /** Optional leading icon, typically from the Solar icon collection. */
  icon?: ReactNode;
  /** Display only; the consumer owns shortcut registration. */
  shortcut?: string;
};

const keyStyle = "inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border border-fg-grey-200 px-1 font-sans text-[11px] leading-4 font-medium text-fg-grey-700";

export function CommandSearch({
  items,
  placeholder,
  emptyLabel,
  query: controlledQuery,
  onQueryChange,
  onSelect,
  menuShortcuts = false,
  onAsk,
  showOpenShortcut,
  onDismiss,
  groupLabel,
  locale = "zh",
  color = "black",
  motion = "auto",
  autoFocus = false,
  className = "",
}: {
  items: CommandSearchItem[];
  placeholder?: string;
  emptyLabel?: string;
  query?: string;
  onQueryChange?: (query: string) => void;
  /** While focused, Tab moves between groups and Cmd/Ctrl+1…5 runs a first-group suggestion. */
  menuShortcuts?: boolean;
  /** Offer the typed question above matches in shortcut menus, otherwise only when no command matches. */
  onAsk?: (query: string) => void;
  /** Show the shortcut when the host registers Cmd/Ctrl+K. */
  showOpenShortcut?: boolean;
  /** Escape clears the query first, then requests dismissal. */
  onDismiss?: () => void;
  onSelect?: (item: CommandSearchItem) => void;
  /** Heading for items without an explicit group. */
  groupLabel?: string;
  locale?: "zh" | "en";
  color?: AccentColor;
  motion?: MotionPreference;
  autoFocus?: boolean;
  className?: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [uncontrolled, setUncontrolled] = useState("");
  const query = controlledQuery ?? uncontrolled;
  const [cursor, setCursor] = useState<{ id: string; query: string } | null>(null);
  const reduced = useReducedMotion(motion);
  const accent = accentColors[color];
  const zh = locale === "zh";
  const searchLabel = placeholder ?? (zh ? "搜索命令…" : "Search commands…");
  const defaultGroup = groupLabel ?? (zh ? "命令" : "Commands");
  const [ran, setRan] = useState("");
  const fallback = useMemo<CommandSearchItem>(() => ({
    id: id + "-ask",
    label: menuShortcuts ? (zh ? `询问助手「${query.trim()}」` : `Ask assistant about “${query.trim()}”`) : (zh ? "询问助手" : "Ask assistant"),
    hint: menuShortcuts ? undefined : query.trim(),
    group: menuShortcuts ? id + "-ask" : (zh ? "助手" : "Assistant"),
    icon: menuShortcuts ? <StarsLinear size={16} /> : undefined,
  }), [id, query, zh, menuShortcuts]);
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) =>
      [item.label, item.hint, item.group, ...(item.keywords ?? [])]
        .some((value) => value?.toLowerCase().includes(needle)),
    );
  }, [items, query]);
  const matched = useMemo(() => !query.trim() || !onAsk || (!menuShortcuts && matches.length) ? matches : [fallback, ...matches], [matches, query, onAsk, fallback, menuShortcuts]);
  const highlight = (text: string) => {
    const term = query.trim();
    if (!menuShortcuts || !term) return text;
    const start = text.toLowerCase().indexOf(term.toLowerCase());
    if (start < 0) return text;
    const end = start + term.length;
    return <>{text.slice(0, start)}<mark className="rounded-sm bg-fg-black/10 text-inherit">{text.slice(start, end)}</mark>{text.slice(end)}</>;
  };
  const run = (item: CommandSearchItem) => {
    if (item === fallback) onAsk?.(query.trim());
    else if (onSelect) onSelect(item);
    else return;
    setRan(item.label);
  };
  const groups = useMemo(() => {
    const result = new Map<string, CommandSearchItem[]>();
    for (const item of matched) {
      const key = item.group ?? defaultGroup;
      result.set(key, [...(result.get(key) ?? []), item]);
    }
    return [...result];
  }, [matched, defaultGroup]);
  // Keyboard order follows the rendered groups, including interleaved input items.
  const ordered = groups.flatMap(([, rows]) => rows);
  const active = (cursor?.query === query && ordered.find(item => item.id === cursor.id)) || ordered[0];
  const activeIndex = ordered.findIndex(item => item.id === active?.id);
  const indicator = useMovingIndicator(list, '[role="option"][aria-selected="true"]', `${active?.id}:${activeIndex}:${query}:${ordered.map(item => item.id).join("|")}`);

  // Measure the content, not the animated scroll viewport. This also handles
  // custom icons, font changes and short filtered groups.
  useLayoutEffect(() => {
    const box = viewport.current;
    const content = list.current;
    if (!menuShortcuts || !box || !content) return;
    const resize = () => {
      const height = content.offsetHeight;
      box.style.height = height ? Math.min(360, height) + "px" : "";
    };
    if (typeof ResizeObserver === "undefined") return;
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(content);
    return () => {
      observer.disconnect();
      box.style.height = "";
    };
  }, [menuShortcuts]);

  useLayoutEffect(() => {
    const scroll = viewport.current;
    const row = list.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!scroll || !row) return;
    const top = row.getBoundingClientRect().top - scroll.getBoundingClientRect().top + scroll.scrollTop;
    const bottom = top + row.offsetHeight;
    const target = menuShortcuts && activeIndex === 0 && scroll.scrollTop > 0 ? 0 : top < scroll.scrollTop ? top : bottom > scroll.scrollTop + scroll.clientHeight ? bottom - scroll.clientHeight : null;
    if (target !== null) scroll.scrollTo?.({ top: Math.max(0, target), behavior: reduced ? "auto" : "smooth" });
  }, [active?.id, activeIndex, query, reduced, menuShortcuts]);

  useLayoutEffect(() => {
    if (reduced || !list.current?.animate) return;
    const animation = list.current.animate([{ opacity: .35, transform: "translateY(5px)" }, { opacity: 1, transform: "translateY(0)" }], {
      duration: 220, easing: "cubic-bezier(.2,.8,.2,1)",
    });
    return () => animation.cancel();
  }, [query, reduced]);

  const updateQuery = (next: string) => {
    if (controlledQuery === undefined) setUncontrolled(next);
    onQueryChange?.(next);
    setCursor(null);
    setRan("");
  };
  const dismiss = () => {
    if (query) {
      updateQuery("");
      input.current?.focus();
    } else onDismiss?.();
  };
  const suggestions = menuShortcuts ? groups.find(([name]) => name === (items[0]?.group ?? defaultGroup))?.[1].slice(0, 5) ?? [] : [];

  return (
    <SurfaceCard className={cn("@container w-full min-w-0", menuShortcuts && "max-w-[600px] rounded-xl shadow-lg outline-fg-grey-100", className)} padding="none">
      <div className={cn("flex items-center h-12 gap-3 border-b border-fg-grey-100 px-3.5", menuShortcuts && "pr-3")}>
        <MagniferLinear className="shrink-0" size={16} color="var(--fg-grey-600)" aria-hidden />
        <input
          ref={input}
          role="combobox"
          dir="auto"
          aria-label={searchLabel}
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-activedescendant={active ? `${id}-option-${activeIndex}` : undefined}
          autoComplete="off"
          autoFocus={autoFocus}
          value={query}
          onChange={event => updateQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
            if (event.key === "Escape" && (onDismiss || (menuShortcuts && query))) {
              event.preventDefault();
              event.stopPropagation();
              dismiss();
              return;
            }
            if (!ordered.length) return;
            if (!event.altKey && !event.shiftKey && (event.metaKey || event.ctrlKey) && /^[1-5]$/.test(event.key)) {
              const suggestion = suggestions[Number(event.key) - 1];
              if (suggestion && onSelect) {
                event.preventDefault();
                if (!event.repeat) run(suggestion);
              }
              return;
            }
            if (menuShortcuts && event.key === "Tab" && !event.altKey && !event.ctrlKey && !event.metaKey) {
              const index = groups.findIndex(([, rows]) => rows.includes(active));
              const target = groups[index + (event.shiftKey ? -1 : 1)];
              if (target) {
                event.preventDefault();
                setCursor({ id: target[1][0].id, query });
              }
              return;
            }
            let next: number;
            switch (event.key) {
              case "ArrowDown": next = (activeIndex + 1) % ordered.length; break;
              case "ArrowUp": next = (activeIndex - 1 + ordered.length) % ordered.length; break;
              case "Home": next = 0; break;
              case "End": next = ordered.length - 1; break;
              case "Enter": event.preventDefault(); if (active && !event.repeat) run(active); return;
              default: return;
            }
            event.preventDefault();
            setCursor({ id: ordered[next].id, query });
          }}
          placeholder={searchLabel}
          className="min-w-0 w-full bg-transparent text-[13px] leading-5 text-fg-black placeholder:text-fg-grey-600 focus:outline-none"
        />
        {menuShortcuts && active && (onSelect || active === fallback) && (
          <button type="button" aria-label={zh ? "执行所选命令" : "Run selected command"}
            onClick={() => { input.current?.focus(); run(active); }}
            className={cn(keyStyle, "w-[22px] shrink-0 cursor-pointer hover:bg-fg-grey-100 hover:text-fg-black focus-visible:outline-2", !reduced && "transition-colors duration-[140ms]")}>
            <svg aria-hidden width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M13 4v3q0 2-2 2H3m3-3-3 3 3 3" /></svg>
          </button>
        )}
        {(onDismiss || (menuShortcuts && query)) && <button type="button" onClick={dismiss}
          aria-label={query ? (zh ? "清空搜索" : "Clear search") : (zh ? "关闭命令菜单" : "Close command menu")}
          className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-fg-grey-700 hover:bg-fg-grey-100 focus-visible:outline-2">
          <CloseCircleLinear size={16} aria-hidden />
        </button>}
      </div>
      <div ref={viewport} className={cn("overflow-y-auto overscroll-contain", menuShortcuts ? "max-h-[360px] px-1 [scrollbar-width:none] forced-colors:[scrollbar-width:auto]" : "max-h-72 p-1", menuShortcuts && !reduced && "transition-[height] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]")}>
        <div ref={list} id={`${id}-list`} role="listbox" aria-label={defaultGroup} className={cn("relative isolate", menuShortcuts && ordered[0] === fallback && "py-1")} data-motion={reduced ? "none" : motion}>
          <span ref={indicator} aria-hidden className={cn("forge-moving-indicator rounded-lg", menuShortcuts && "rounded-md", menuShortcuts && color === "black" ? "bg-fg-black/[.06]" : accent.bgTint)}
            style={{ transition: reduced ? "none" : menuShortcuts ? "translate 90ms ease-out, width 90ms ease-out, height 140ms ease-out" : "translate 150ms cubic-bezier(.2,.8,.2,1), width 200ms ease, height 200ms ease" }} />
          {groups.map(([group, rows], groupIndex) => (
            <div key={group} role="group" aria-labelledby={`${id}-group-${groupIndex}`}>
              <p id={`${id}-group-${groupIndex}`} className={menuShortcuts && rows[0] === fallback ? "sr-only" : cn("flex h-[30px] items-end truncate px-2 pb-1 text-[10px] leading-4 font-medium text-fg-grey-700 uppercase", labelTracking(group) ? "text-[11px] tracking-[0.04em]" : "tracking-wider")}>{menuShortcuts && rows[0] === fallback ? (zh ? "助手" : "Assistant") : group}</p>
              {rows.map((item) => {
                const index = ordered.indexOf(item);
                const digit = suggestions.indexOf(item) + 1;
                const shortcut = digit ? `⌘ ${digit}` : item.shortcut;
                return <button
                  key={item.id}
                  id={`${id}-option-${index}`}
                  role="option"
                  aria-keyshortcuts={digit ? `Meta+${digit} Control+${digit}` : undefined}
                  aria-selected={active?.id === item.id}
                  tabIndex={-1}
                  type="button"
                  onPointerMove={(event) => {
                    if (event.pointerType !== "touch" && active?.id !== item.id) setCursor({ id: item.id, query });
                  }}
                  onMouseDown={event => event.preventDefault()}
                  onClick={() => { input.current?.focus(); setCursor({ id: item.id, query }); run(item); }}
                  className={cn("relative flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-left text-[13px] leading-5 text-fg-black", menuShortcuts && "rounded-md", !reduced && "transition-transform duration-100 active:scale-[.99]")}
                >
                  {item.icon && <span aria-hidden className={cn("mr-0.5 grid size-5 shrink-0 place-items-center rounded-md", menuShortcuts ? (item.hint ? "rounded-[5px] bg-background ring-1 ring-fg-grey-100 dark:bg-fg-grey-100" : "text-fg-grey-700") : active?.id === item.id ? accent.text : "text-fg-grey-700")}>{item.icon}</span>}
                  <span className={cn("min-w-0 truncate", labelTracking(item.label))}>{highlight(item.label)}</span>
                  {item.hint && <span className={cn("min-w-0 flex-1 truncate text-fg-grey-700", labelTracking(item.hint), item !== fallback && "hidden @[420px]:block")}>{highlight(item.hint)}</span>}
                  {shortcut && (menuShortcuts ?
                    <span aria-hidden className="ml-auto hidden shrink-0 gap-0.5 @[420px]:flex">{shortcut.split(" ").map((key, i) =>
                      <kbd key={i} className={cn(keyStyle, active?.id === item.id && "border-fg-black/10 text-fg-black", !reduced && "transition-colors duration-[140ms]")}>{key}</kbd>)}</span> :
                    <kbd className="ml-auto shrink-0 rounded-md border border-fg-grey-200 px-1.5 font-sans text-xs">{shortcut}</kbd>)}
                </button>;
              })}
            </div>
          ))}
        </div>
        {matched.length === 0 && <p role="status" className="px-3 py-6 text-center text-sm text-fg-grey-500">{emptyLabel ?? (zh ? "没有匹配的命令" : "No matching commands")}</p>}
      </div>
      {menuShortcuts && <div className="flex h-10 items-center justify-between gap-2 border-t border-fg-grey-100 px-3 text-xs text-fg-grey-700">
        <span role="status" className="flex min-w-0 items-center gap-1.5">
          {ran ? <><CheckCircleLinear className="shrink-0 text-fg-green-700" size={15} /><span className="truncate">{zh ? "已选择" : "Selected"} · {ran}</span></> :
            <><kbd className={keyStyle}>Tab</kbd><span className={zh ? labelTracking("切换分组") : undefined}>{zh ? "切换分组" : "Jump between groups"}</span></>}
        </span>
        <span className="flex shrink-0 items-center gap-1.5">{showOpenShortcut ? <><span className="flex gap-0.5"><kbd className={keyStyle}>⌘</kbd><kbd className={keyStyle}>K</kbd></span> <span className={zh ? labelTracking("打开") : undefined}>{zh ? "打开" : "Open"}</span></> : (zh ? "↵ 执行" : "↵ Run")}</span>
      </div>}
    </SurfaceCard>
  );
}
