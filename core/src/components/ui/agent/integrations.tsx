"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AltArrowLeftLinear, AltArrowRightLinear, ClockCircleLinear, MagniferLinear, PenLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { useMovingIndicator, useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";

import { Toggle } from "../forms/selection-control";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type IntegrationService = {
  id: string;
  name: string;
  category: string;
  domain?: string;
  icon?: ReactNode;
  connected: boolean;
  description: string;
  features: string[];
};

export type IntegrationPickerProps = {
  services: IntegrationService[];
  onToggle: (id: string, connected: boolean) => void;
  onExplore?: (id: string) => void;
  /** Called when navigating or clearing selection, independently of toggles. */
  onNavigate?: () => void;
  host?: string;
  hostIcon?: ReactNode;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

const surface = "forge-surface-card @container w-full min-w-0 overflow-hidden rounded-xl bg-background text-sm text-fg-black ring-1 ring-inset ring-fg-grey-200 [&_.forge-toggle[aria-checked=true]]:bg-foreground";
const tile = "inline-flex shrink-0 items-center justify-center font-semibold ring-1 ring-fg-grey-200";

/** Search services, inspect capabilities and toggle the selected connection. */
export function IntegrationPicker({ services, onToggle, onExplore, onNavigate, host = "AideUI", hostIcon, motion, locale = "zh", className }: IntegrationPickerProps) {
  const list = useId();
  const search = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(motion);
  const ripple = useRef<HTMLSpanElement>(null);
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState<string>();
  const matches = services.filter(item => (item.name + " " + item.category + " " + (item.domain ?? "")).toLowerCase().includes(query.trim().toLowerCase()));
  const attached = matches.filter(item => item.connected);
  const detached = matches.filter(item => !item.connected);
  const rows = [...attached, ...detached];
  const current = rows.find(item => item.id === selection) ?? rows[0];
  useEffect(() => {
    if (!current?.connected || reduced) return;
    const animation = ripple.current?.animate?.([{ opacity:.5, transform:"scale(.9)" },{ opacity:0, transform:"scale(2.6)" }],
      { duration:2800, easing:"cubic-bezier(.22,1,.36,1)", iterations:Infinity });
    return () => animation?.cancel();
  },[current?.id,current?.connected,reduced]);
  const selected = rows.indexOf(current);
  const optionId = (id: string) => list + "-" + encodeURIComponent(id);
  const option = current ? optionId(current.id) : undefined;
  const indicator = useMovingIndicator(menu, '[role="option"][aria-selected="true"]', [option, selected, query, current?.connected, attached.length].join(":"));
  useEffect(() => {
    const viewport = menu.current;
    const row = option && document.getElementById(option);
    if (!viewport || !row) return;
    const top = row.offsetTop, bottom = top + row.offsetHeight;
    const target = selected === 0 ? 0 : top < viewport.scrollTop ? top : bottom > viewport.scrollTop + viewport.clientHeight ? bottom - viewport.clientHeight : null;
    if (target != null) viewport.scrollTo?.({top:target,behavior:reduced ? "instant" : "smooth"});
  }, [option, query, selected, current?.connected, attached.length, reduced]);
  const label = pick(locale, "搜索集成", "Search integrations");
  const connected = pick(locale, "已连接", "Connected");
  const available = pick(locale, "可连接", "Available");
  const crumb = pick(locale, "集成", "Integrations");
  const explore = pick(locale, "查看集成", "Explore integration");
  const groups = [{ name: connected, items: attached }, { name: available, items: detached }];
  const keycap = "inline-grid h-5 min-w-5 place-items-center rounded-[5px] px-1 font-sans text-[11px] text-fg-grey-700 ring-1 ring-inset ring-fg-grey-200";
  const reset = () => {
    onNavigate?.();
    setQuery("");
    setSelection(undefined);
    if (menu.current) menu.current.scrollTop = 0;
    search.current?.focus({ preventScroll: true });
  };
  return (
    <section data-integration-picker={current?.id ?? ""} data-motion={motion} className={cn(surface,"max-w-[660px] rounded-[10px] text-[13px] leading-5 shadow-sm",className)} onKeyDown={event=>{
      if (event.nativeEvent.isComposing || event.keyCode === 229) return;
      if (event.key === "Escape" && query) {
        event.stopPropagation();
        event.preventDefault();
        reset();
      }
      if ((event.metaKey || event.ctrlKey) && event.key === "/") {
        event.preventDefault();
        search.current?.focus();
      }
    }}>
      <header className="flex h-12 items-center gap-2 border-b border-fg-grey-200 pr-3 pl-2.5">
        <button type="button" data-back onClick={reset} aria-label={pick(locale,"返回列表顶部","Back to start")} className="mr-[-2px] grid size-7 shrink-0 place-items-center rounded-md text-fg-grey-700 hover:bg-fg-grey-100 hover:text-foreground focus-visible:outline-accent motion-safe:transition-colors motion-safe:duration-[140ms]"><AltArrowLeftLinear size={16}/></button>
        <span className={cn("shrink-0 rounded-[5px] bg-fg-grey-100 px-1.5 text-xs leading-5 font-medium text-fg-grey-800", labelTracking(crumb))}>{crumb}</span>
        <input ref={search} type="text" className="h-8 min-w-0 grow bg-transparent placeholder:text-fg-grey-600 outline-none focus-visible:border-b focus-visible:border-foreground" role="combobox" aria-keyshortcuts="Meta+/ Control+/" aria-label={label} placeholder={label} aria-expanded="true" aria-controls={list} aria-describedby={list + "-keys"}
        autoComplete="off" aria-autocomplete="list" aria-activedescendant={option} value={query}
        onChange={event => { onNavigate?.(); setQuery(event.target.value); setSelection(undefined); }}
        onKeyDownCapture={event => {
          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (current && event.key === "Enter") {
            event.preventDefault();
            if (!event.repeat) { setSelection(current.id); onToggle(current.id, !current.connected); }
          } else if (current && !query && (event.key === "Home" || event.key === "End")) {
            event.preventDefault();
            onNavigate?.();
            setSelection(rows[event.key === "Home" ? 0 : rows.length - 1].id);
          } else if (current && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
            event.preventDefault();
            const index = (selected + (event.key === "ArrowUp" ? -1 : 1) + rows.length) % rows.length;
            onNavigate?.();
            setSelection(rows[index].id);
          }
        }} />
        {query ? <button type="button" className="shrink-0 rounded px-1.5 text-[13px] hover:bg-fg-grey-100" onClick={reset}>{pick(locale, "清空", "Clear")}</button> :
          <kbd className={keycap}>⌘/</kbd>}
      </header>
      <div className="grid @min-[540px]:grid-cols-[42.5%_minmax(0,1fr)]">
        <div ref={menu} id={list} role="listbox" aria-label={label} className="relative isolate max-h-44 overflow-y-auto overscroll-contain border-b border-fg-grey-200 px-1 @min-[540px]:h-[356px] @min-[540px]:max-h-none @min-[540px]:border-r @min-[540px]:border-b-0">
          <span aria-hidden="true" ref={indicator} className="forge-moving-indicator rounded-md bg-fg-grey-100 motion-safe:transition-[translate,width] motion-safe:duration-[90ms]"/>
          {groups.map(group => group.items.length > 0 && (
            <div key={group.name} role="group" aria-label={group.name}>
              <div aria-hidden="true" className={cn("h-[30px] px-2 pt-2.5 pb-1 text-[11px] leading-4 font-medium text-fg-grey-700 uppercase", labelTracking(group.name) ?? "tracking-wide")}>{group.name}</div>
              {group.items.map(item => (
                <button type="button" role="option" data-service={item.id} tabIndex={-1} key={item.id} id={optionId(item.id)} aria-selected={item === current}
                  className="relative flex h-11 w-full items-center gap-2.5 rounded-md px-2 text-left aria-[selected=false]:hover:bg-fg-grey-50 motion-safe:transition-colors motion-safe:duration-[140ms]"
                  onClick={() => { onNavigate?.(); setSelection(item.id); search.current?.focus({ preventScroll:true }); }}>
                  <span aria-hidden="true" className={cn(tile, "size-6 rounded-md bg-background text-sm")}>{item.icon ?? item.name[0]}</span>
                  <span className="min-w-0 space-y-0.5">
                    <span className={cn("block truncate leading-4", labelTracking(item.name))} title={item.name}>{item.name}</span>
                    <span className={cn("block truncate text-xs leading-[18px] text-fg-grey-700", labelTracking(item.category))} title={item.category}>{item.category}</span>
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
        {current ? <div className="flex min-w-0 flex-col overflow-y-auto @min-[540px]:h-[356px]">
          <div aria-hidden="true" className="relative isolate mx-2 mt-2 flex h-[104px] shrink-0 items-center justify-center gap-4 overflow-hidden rounded-lg border border-fg-grey-200 bg-fg-grey-50">
            {[90,146,202].map(size=><span key={size} style={{width:size,height:size}} className="absolute -z-10 rounded-full border border-fg-grey-200"/>)}
            <span ref={ripple} className="absolute -z-10 size-[90px] rounded-full border border-fg-grey-400 opacity-0"/>
            <span className={cn(tile,"size-11 rounded-[10px] bg-black text-lg text-white shadow-md")}>{hostIcon ?? host[0]}</span>
            <span className={cn("grid size-7 place-items-center motion-safe:transition-[opacity,transform] motion-safe:duration-[300ms,500ms]",!current.connected && "opacity-40")}>
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2.5 6h10.5M10.5 3.5 13 6l-2.5 2.5M13.5 10H3M5.5 7.5 3 10l2.5 2.5"/>
              </svg>
            </span>
            <span key={current.id} className={cn(tile,"size-11 rounded-[10px] bg-background text-lg shadow-md")}>{current.icon ?? current.name[0]}</span>
          </div>
          <div className="flex grow flex-col items-start gap-2 px-4 pt-3 pb-4">
            <div className="flex w-full items-start justify-between gap-3">
              <div className="min-w-0"><h3 className="mb-0.5 truncate text-[15px] font-medium leading-5" title={host + " + " + current.name}>{host} + {current.name}</h3>
                <div className="flex flex-wrap items-center gap-1.5 text-xs leading-[18px] text-fg-grey-700 [overflow-wrap:anywhere]">{current.domain}
                  {current.connected && <span className={cn("rounded-[5px] bg-fg-green-100 px-[5px] text-[11px] leading-4 font-medium text-fg-green-700 motion-safe:animate-[forge-change-in_260ms_cubic-bezier(.22,1,.36,1)]", labelTracking(connected))}>{connected}</span>}
                </div>
              </div>
              <button type="button" role="switch" aria-checked={current.connected}
                aria-label={pick(locale,current.connected ? "断开连接 " : "连接 ",current.connected ? "Disconnect " : "Connect ")+current.name}
                className="relative mt-[3px] flex h-[18px] w-8 shrink-0 items-center rounded-md bg-fg-grey-300 p-0.5 after:absolute after:-inset-y-1 after:inset-x-0 focus-visible:outline-accent aria-checked:bg-foreground motion-safe:transition-colors motion-safe:duration-[220ms]"
                onClick={() => { setSelection(current.id); onToggle(current.id,!current.connected); }}>
                <span aria-hidden="true" className={cn("size-3.5 rounded-[4px] bg-background shadow-sm motion-safe:transition-transform motion-safe:duration-[220ms]",current.connected && "translate-x-3.5")}/>
              </button>
            </div>
            <div key={current.id} className="space-y-2.5 text-fg-grey-800 wrap-anywhere motion-safe:animate-[forge-comment-in_180ms_ease-out]">
              <p className="text-xs leading-[18px]">{current.description}</p>
              <ul className="space-y-0.5">{current.features.map(feature => <li key={feature} className="flex items-start gap-2 leading-5">
                <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 text-fg-grey-700" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><path d="m3.5 8.5 3 3 6-7"/></svg>{feature}
              </li>)}</ul>
            </div>
            {onExplore && <button type="button" data-explore className={cn("mt-auto inline-flex min-h-7 items-center gap-1 rounded-md pr-1.5 pl-2.5 font-medium shadow-sm ring-1 ring-fg-grey-200 hover:bg-fg-grey-50 focus-visible:outline-accent motion-safe:transition-colors motion-safe:duration-[140ms]", labelTracking(explore))} onClick={() => onExplore(current.id)}>{explore}<AltArrowRightLinear size={13} className="text-fg-grey-700"/></button>}
          </div>
        </div> : <p role="status" className="p-4 text-fg-grey-700">{pick(locale, "没有匹配的集成", "No integrations found")}</p>}
      </div>
      <footer className="flex min-h-10 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-fg-grey-200 px-3 py-1 text-xs text-fg-grey-700">
        <span role="status" className="flex items-center gap-2"><span className="size-1.5 rounded-[2px] bg-fg-green-500"/><span><span className={labelTracking(connected)}>{connected}</span> {services.filter(item => item.connected).length}/{services.length}</span></span>
        <span id={list + "-keys"} className="flex items-center gap-0.5">
          <kbd className={keycap}>↑</kbd><kbd className={keycap}>↓</kbd><span className={cn("mr-2 ml-1", labelTracking(connected))}>{pick(locale, "选择", "to move")}</span>
          <kbd className={keycap}>↵</kbd><span className={cn("ml-1", labelTracking(connected))}>{pick(locale, "切换", "to switch")}</span>
        </span>
      </footer>
    </section>
  );
}

export type IntegrationConfig = { enabled: boolean; site: string; timezone: string };
export type IntegrationSettingsProps = {
  name: string;
  icon?: ReactNode;
  connectedAt: string;
  count?: number;
  saved: IntegrationConfig;
  timezones: string[];
  timezoneLabels?: Record<string, string>;
  onSave: (config: IntegrationConfig, replacementKey?: string) => void;
  onGenerate?: () => string;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

function validSite(value: string) {
  return /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(value);
}

function TimezoneField({ value, zones, names, label, locale, onChange }: {
  value:string;
  zones:string[];
  names?:Record<string,string>;
  label:string;
  locale:AgentLocale;
  onChange:(zone:string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, focus] = useState(value);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const uid = useId();
  const display = (zone:string) => names?.[zone] ?? zone.replaceAll("_"," ");
  const normalize = (text:string) => text.toLowerCase().replaceAll("−","-").replace(/[\s_:：]/g,"");
  const options = zones.filter(zone => normalize(display(zone)+" "+zone).includes(normalize(query)));
  const selected = Math.max(0,options.indexOf(active));
  const hint = pick(locale,"搜索城市或时差","Search city or offset");
  const control = "h-9 w-full cursor-pointer rounded-[9px] bg-background pr-10 pl-[11px] text-left font-normal shadow-sm ring-1 ring-fg-grey-200 focus-visible:outline-accent disabled:cursor-default motion-safe:transition-[background-color,box-shadow] motion-safe:duration-[160ms]";
  useEffect(() => {
    const panel = list.current;
    const row = panel?.querySelectorAll("button")[selected];
    if (!panel || !row) return;
    if (row.offsetTop < panel.scrollTop) panel.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > panel.scrollTop + panel.clientHeight)
      panel.scrollTop = row.offsetTop + row.offsetHeight - panel.clientHeight;
  },[open,selected,query]);
  function close(zone?:string) {
    if (zone) onChange(zone);
    setOpen(false);
    trigger.current?.focus({preventScroll:true});
  }
  function show() {
    setQuery("");
    focus(value);
    setOpen(true);
  }
  return <div className="relative" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <button ref={trigger} data-timezone type="button" disabled={!zones.length} aria-haspopup="listbox" aria-expanded={open}
      aria-controls={open ? uid : undefined} aria-label={label+" · "+display(value)} onClick={() => open ? close() : show()}
      onKeyDown={event => {
        if (event.key==="ArrowUp" || event.key==="ArrowDown") { event.preventDefault(); show(); }
      }} className={cn(control,"truncate hover:bg-fg-grey-50 pointer-coarse:hidden",open && "ring-foreground")}>{display(value)}</button>
    <select aria-label={label} disabled={!zones.length} className={cn(control,"hidden appearance-none pointer-coarse:block")} value={value} onChange={event => onChange(event.target.value)}>
      {zones.map(zone => <option key={zone} value={zone}>{display(zone)}</option>)}
    </select>
    <ClockCircleLinear size={18} className="pointer-events-none absolute top-[9px] right-[10px] text-fg-grey-600"/>
    {open && <div className="absolute inset-x-0 bottom-full z-10 mb-1.5 rounded-[10px] bg-background p-1 text-[13px] font-normal shadow-lg ring-1 ring-fg-grey-200 motion-safe:animate-[forge-surface-in_200ms_cubic-bezier(.22,1,.36,1)]">
      <div className="mb-1 flex items-center gap-2 border-b border-fg-grey-200 px-2">
        <MagniferLinear size={15} className="text-fg-grey-700"/>
        <input autoFocus role="combobox" aria-expanded="true" aria-controls={uid} aria-autocomplete="list" autoComplete="off"
          aria-activedescendant={options.length ? uid+"-"+selected : undefined} aria-label={hint} placeholder={hint}
          className="h-9 min-w-0 grow bg-transparent outline-none" value={query} onChange={e => { setQuery(e.target.value); focus(""); }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing || event.keyCode===229) return;
            if (event.key==="Escape") { event.preventDefault(); event.stopPropagation(); close(); return; }
            if (event.key==="Enter") { event.preventDefault(); if (!event.repeat && options.length) close(options[selected]); return; }
            if (!options.length || !["ArrowUp","ArrowDown","Home","End"].includes(event.key)) return;
            event.preventDefault();
            const next = event.key==="Home" ? 0 : event.key==="End" ? options.length-1 :
              (selected+(event.key==="ArrowUp" ? -1 : 1)+options.length)%options.length;
            focus(options[next]);
          }}/>
      </div>
      <div ref={list} role="listbox" aria-label={label} id={uid} className="relative max-h-[min(224px,36dvh)] overflow-y-auto overscroll-contain [scrollbar-width:thin]">
        {options.map((zone,i) => <button type="button" key={zone} role="option" id={uid+"-"+i} data-zone={zone} aria-selected={zone===value} tabIndex={-1}
          onMouseMove={() => { if (i !== selected) focus(zone); }}
          className={cn("flex min-h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1 text-left wrap-anywhere aria-selected:font-medium motion-safe:transition-colors motion-safe:duration-[140ms]",i===selected && "bg-fg-grey-100")}
          onMouseDown={e => e.preventDefault()} onClick={() => close(zone)}>
          {display(zone)}{zone===value && <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0 motion-safe:animate-[forge-rule-result_260ms_ease-out]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m3 8 3.5 3.5L13 4.5"/></svg>}
        </button>)}
      </div>
      {!options.length && <p role="status" className="p-2 text-fg-grey-700">{pick(locale,"没有匹配的时区","No matching time zones")}</p>}
    </div>}
  </div>;
}

/** Edit an HTTPS hostname and connection preferences. Remount when changing services. */
export function IntegrationSettings({ name, icon, connectedAt, count, saved, timezones, timezoneLabels, onSave, onGenerate, motion, locale = "zh", className }: IntegrationSettingsProps) {
  const t = (zh:string,en:string) => pick(locale,zh,en);
  const [changes, setChanges] = useState<Partial<IntegrationConfig>>({});
  const [key, setKey] = useState("");
  const [manual, edit] = useState(false);
  const replacement = useRef<HTMLInputElement>(null);
  const manualButton = useRef<HTMLButtonElement>(null);
  const restoreManual = useRef(false);
  const showInput = manual || !!key || !onGenerate;
  useEffect(() => {
    if (manual) replacement.current?.focus();
    else if (restoreManual.current) {
      restoreManual.current = false;
      manualButton.current?.focus({preventScroll:true});
    }
  }, [manual]);
  const config = { ...saved, ...changes };
  const dirty = !!key || config.site !== saved.site || config.enabled !== saved.enabled || config.timezone !== saved.timezone;
  const valid = validSite(config.site);
  const field = "flex flex-col gap-[7px] border-t border-fg-grey-100 px-[18px] pt-[15px] pb-[18px] text-[14.5px] font-medium leading-[22px]";
  const control = "flex h-9 w-full items-center gap-0.5 rounded-[9px] px-[11px] font-normal ring-1 ring-fg-grey-200 focus-within:ring-foreground motion-safe:transition-[background-color,box-shadow] motion-safe:duration-[160ms]";
  const button = "h-8 cursor-pointer rounded-[7px] px-[11px] font-medium shadow-sm ring-1 ring-fg-grey-200 hover:bg-fg-grey-100 focus-visible:outline-accent disabled:cursor-not-allowed motion-safe:transition-[background-color,box-shadow] motion-safe:duration-[140ms]";
  const error = useId();
  const keyId = useId();
  const header = useRef<HTMLElement>(null);
  const reset = () => {
    setChanges({});
    edit(false);
    setKey("");
    header.current?.querySelector<HTMLElement>('[role="switch"]')?.focus({preventScroll:true});
  };
  const generate = t("生成密钥","Generate key");
  const zone = t("时区","Time zone");
  const siteLabel = t("站点地址","Site address");
  const invalidKey = !!key && !key.trim();
  return (
    <section aria-label={name} data-integration-settings={config.enabled ? "enabled" : "paused"} data-motion={motion ?? "auto"} className={cn(surface,"max-w-[560px] rounded-[10px] shadow-sm",className)}>
      <header ref={header} className="flex min-h-[81px] items-center gap-[13px] px-[18px] py-4 [&_.forge-toggle]:shrink-0 [&_.forge-toggle]:py-[3px] [&_.forge-toggle]:[--forge-motion-layout-duration:220ms]">
        {icon && <span aria-hidden="true" className={cn(tile,"size-[45px] rounded-[10px] bg-background shadow-sm")}>{icon}</span>}
        <div className="min-w-0 grow">
          <h3 className="flex items-center gap-[9px] text-[17px] font-medium leading-6"><span title={name} className={cn("truncate",labelTracking(name))}>{name}</span>{count!=null && <span className="shrink-0 rounded-[5px] bg-fg-grey-100 px-1.5 text-xs leading-[18px] text-fg-grey-700 tabular-nums">{count}</span>}</h3>
          <p key={String(config.enabled)} role="status" className="mt-0.5 text-[13px] leading-[18px] text-fg-grey-600 wrap-anywhere motion-safe:animate-[forge-change-in_220ms_ease-out]">{config.enabled ? connectedAt : t("同步已暂停，不会同步数据","Paused – no data is synced")}</p>
        </div>
        <Toggle size="sm" motion={motion} ariaLabel={t("启用同步","Enable sync")} checked={config.enabled} onChange={enabled => setChanges({ ...changes, enabled })} />
      </header>
      <div inert={!config.enabled} className={cn("grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-[420ms,260ms] motion-safe:ease-[cubic-bezier(.22,1,.36,1)]",config.enabled ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
        <div className="min-h-0 overflow-hidden">
          <div className={cn(field,"group/key")}>
            <div className="flex items-center gap-2">
              <label htmlFor={keyId}>{t("API 密钥","API key")}</label>
              {!showInput && <button ref={manualButton} type="button" aria-label={t("手动输入密钥","Enter key manually")} title={t("手动输入密钥","Enter key manually")} className="grid size-[22px] cursor-pointer place-items-center rounded text-fg-grey-700 hover:bg-fg-grey-100 focus-visible:outline-accent pointer-fine:opacity-0 group-hover/key:opacity-100! group-focus-within/key:opacity-100! focus-visible:opacity-100! motion-safe:transition-opacity motion-safe:duration-[160ms]" onClick={() => edit(true)}><PenLinear size={13}/></button>}
            </div>
            <div className={cn(control,"gap-2 bg-foreground/[0.035] ring-fg-grey-100", !showInput && "hover:bg-foreground/[0.06]", invalidKey && "ring-fg-red focus-within:ring-fg-red")}>
              <input ref={replacement} hidden={!showInput} aria-invalid={invalidKey || undefined} aria-describedby={invalidKey ? keyId+"-error" : undefined}
                onKeyDown={event => {
                  if (event.key !== "Escape" || event.nativeEvent.isComposing || !manual || key) return;
                  event.stopPropagation();
                  restoreManual.current = true;
                  edit(false);
                }} id={keyId} type="password" autoComplete="new-password" placeholder={t("留空保留原密钥","Leave blank to keep current key")} className="min-w-0 grow bg-transparent outline-none" value={key} onChange={event => setKey(event.target.value)} />
              {onGenerate && <button type="button" className={cn("group/generate flex h-full shrink-0 cursor-pointer items-center justify-between gap-1.5 rounded text-fg-grey-700 hover:text-foreground focus-visible:outline-accent motion-safe:transition-colors motion-safe:duration-[160ms]",!showInput && "-mx-[11px] grow px-[11px]")}
                aria-label={generate} onClick={() => setKey(onGenerate())}>
                {!showInput && t("生成新的 API 密钥","Generate a new API key")}
                <svg aria-hidden="true" viewBox="0 0 20 20" className="size-[18px] shrink-0 text-fg-grey-600 group-hover/generate:text-foreground motion-safe:transition-colors motion-safe:duration-[160ms]" fill="currentColor">
                  <path fillRule="evenodd" d="M12.5 2a5.5 5.5 0 0 0-5 7.8L2 15.3V18h3v-2h2v-2h2l1.5-1.5a5.5 5.5 0 1 0 2-10.5Zm1.5 2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"/>
                </svg>
              </button>}
            </div>
            {invalidKey && <p id={keyId+"-error"} role="alert" className="text-[13px] leading-[18px] font-normal text-fg-red">{t("密钥不能只包含空格","A key cannot be only whitespace")}</p>}
          </div>
          <div className={cn(field,"min-h-[124px]")}>
            <label htmlFor={error+"-site"} className={labelTracking(siteLabel)}>{siteLabel}</label>
            <div className={cn(control,"shadow-sm hover:bg-fg-grey-50 focus-within:bg-background",!valid && "ring-fg-red focus-within:ring-fg-red")}>
              <span aria-hidden="true" className="text-fg-grey-600">https://</span>
              <input id={error+"-site"} type="text" inputMode="url" spellCheck={false} autoCapitalize="none" aria-invalid={!valid} aria-describedby={error}
                className="min-w-0 grow bg-transparent outline-none" value={config.site} onChange={event => setChanges({ ...changes, site: event.target.value })} />
              {valid && <svg aria-hidden="true" viewBox="0 0 16 16" className="size-[18px] shrink-0 text-fg-green-600 motion-safe:animate-[forge-delegate-in_240ms_cubic-bezier(.22,1,.36,1)]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m3 8 3.5 3.5L13 4.5"/></svg>}
            </div>
            <p id={error} role={valid ? undefined : "alert"} className={cn("text-[13px] leading-[18px] font-normal",valid ? "text-fg-grey-600":"text-fg-red")}>
              {valid ? t("填写店铺设置中「域名」下的主域名","Your store’s primary domain from Settings › Domains") : t("请填写完整域名，不含协议或路径","Enter a domain without a protocol or path")}
            </p>
          </div>
          <div className={field}>
            <span className={labelTracking(zone)}>{zone}</span>
            <TimezoneField locale={locale} label={zone} value={config.timezone} zones={timezones} names={timezoneLabels} onChange={timezone => setChanges({ ...changes, timezone })}/>
          </div>
        </div>
      </div>
      {dirty && <footer className="grid motion-safe:animate-[forge-ledger-in_360ms_cubic-bezier(.22,1,.36,1)]">
        <div className="min-h-0 overflow-hidden">
        <div className="flex flex-wrap items-center justify-end gap-[7px] border-t border-fg-grey-100 px-[18px] py-[13px]">
        <span className="mr-auto text-[13px] text-fg-grey-700">{!config.enabled && (!valid || invalidKey) ? t("请先展开并修正输入","Reopen to fix the invalid field") : t("未保存","Unsaved changes")}</span>
        <button type="button" className={cn(button,labelTracking(t("放弃修改","Discard")))} onClick={reset}>{t("放弃修改","Discard")}</button>
        <button type="button" className={cn(button,labelTracking(t("保存","Save")),"bg-foreground text-background ring-0 hover:bg-foreground/85 disabled:opacity-50")} disabled={!valid || invalidKey} onClick={() => { onSave(config, key || undefined); reset(); }}>{t("保存","Save")}</button>
        </div>
        </div>
      </footer>}
    </section>
  );
}
