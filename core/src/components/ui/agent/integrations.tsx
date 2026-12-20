"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AgentCard, SoftBadge, fieldInput, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { Button } from "../button";
import { Toggle } from "../forms/selection-control";
import { pick, type AgentLocale } from "./agent-utils";

export type IntegrationService = {
  id: string;
  name: string;
  category: string;
  icon?: ReactNode;
  connected: boolean;
  description: string;
  features: string[];
};

export type IntegrationPickerProps = {
  services: IntegrationService[];
  onToggle: (id: string, connected: boolean) => void;
  onExplore?: (id: string) => void;
  host?: string;
  locale?: AgentLocale;
  className?: string;
};

const tile = "inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-background text-lg font-semibold shadow-sm ring-1 ring-fg-grey-200";

/** Search services, inspect capabilities and toggle the selected connection. */
export function IntegrationPicker({ services, onToggle, onExplore, host = "AideUI", locale = "zh", className }: IntegrationPickerProps) {
  const list = useId();
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState<string>();
  const matches = services.filter(item => (item.name + " " + item.category).toLowerCase().includes(query.trim().toLowerCase()));
  const rows = [...matches.filter(item => item.connected), ...matches.filter(item => !item.connected)];
  const current = rows.find(item => item.id === selection) ?? rows[0];
  const selected = rows.indexOf(current);
  const option = selected >= 0 ? list + selected : undefined;
  useEffect(() => {
    if (option && document.activeElement === search.current) {
      document.getElementById(option)?.scrollIntoView?.({ block: "nearest" });
    }
  }, [option, query, current?.connected]);
  const label = pick(locale, "搜索集成", "Search integrations");
  const connected = pick(locale, "已连接", "Connected");
  const available = pick(locale, "可连接", "Available");
  return (
    <AgentCard className={cn("@container", className)} footer={<div className="flex flex-wrap justify-between gap-1 text-xs text-fg-grey-700">
      <span role="status">{connected} {services.filter(item => item.connected).length}/{services.length}</span>
      <span>{pick(locale, "↑ ↓ 选择 · Enter 切换 · Esc 清空", "↑ ↓ Move · Enter Toggle · Esc Clear")}</span>
    </div>}>
      <div className="flex items-center gap-2">
      <input ref={search} type="text" className={fieldInput} role="combobox" aria-label={label} placeholder={label} aria-expanded="true" aria-controls={list}
        aria-activedescendant={option} value={query}
        onChange={event => { setQuery(event.target.value); setSelection(undefined); }}
        onKeyDownCapture={event => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Escape" && query) {
            event.stopPropagation();
            event.preventDefault();
            setQuery("");
          } else if (current && event.key === "Enter") {
            event.preventDefault();
            if (!event.repeat) { setSelection(current.id); onToggle(current.id, !current.connected); }
          } else if (current && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
            event.preventDefault();
            const index = (selected + (event.key === "ArrowUp" ? -1 : 1) + rows.length) % rows.length;
            setSelection(rows[index].id);
          }
        }} />
      {query && <button type="button" className={rowAction} onClick={() => { setQuery(""); search.current?.focus(); }}>{pick(locale, "清空", "Clear")}</button>}
      </div>
      <div className="mt-3 grid gap-4 @min-[480px]:grid-cols-[40%_1fr]">
        <div id={list} role="listbox" aria-label={label} className="max-h-44 overflow-y-auto pr-1 @min-[480px]:max-h-80">
          {rows.map((item, index) => (
            <div key={item.id} role="presentation">
              {rows[index - 1]?.connected !== item.connected && <div aria-hidden="true" className="px-2 py-1 text-xs text-fg-grey-500">{item.connected ? connected : available}</div>}
              <button type="button" role="option" tabIndex={-1} id={list + index} aria-selected={item === current}
                className={cn("flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-fg-grey-50", item === current && "bg-fg-grey-100")}
                onClick={() => { setSelection(item.id); search.current?.focus(); }}>
                <span aria-hidden="true" className={cn(tile, "size-7 rounded-lg text-sm")}>{item.icon ?? item.name[0]}</span>
                <span className="min-w-0"><span className="block truncate text-sm font-medium text-fg-black">{item.name}</span>
                  <span className="block truncate text-xs text-fg-grey-700">{item.category}</span></span>
              </button>
            </div>
          ))}
        </div>
        {current ? <div className="min-w-0 space-y-3 text-sm text-fg-grey-700">
          <div aria-hidden="true" className="flex items-center justify-center gap-4 rounded-xl bg-fg-grey-50 py-5">
            <span className={cn(tile, "bg-fg-black text-white")}>{host[0]}</span>
            {current.connected ? "↔" : "···"}
            <span className={tile}>{current.icon ?? current.name[0]}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0"><p className="truncate font-semibold text-fg-black">{host} + {current.name}</p>
              <SoftBadge tone={current.connected ? "green" : "grey"}>{current.connected ? connected : available}</SoftBadge></div>
            <Toggle ariaLabel={current.name} checked={current.connected} onChange={value => { setSelection(current.id); onToggle(current.id, value); }} />
          </div>
          <p>{current.description}</p>
          <ul className="space-y-1">{current.features.map(feature => <li key={feature}>✓ {feature}</li>)}</ul>
          {onExplore && <button type="button" className={rowAction} onClick={() => onExplore(current.id)}>{pick(locale, "查看集成", "Explore integration")} →</button>}
        </div> : <p role="status" className="text-sm text-fg-grey-700">{pick(locale, "没有匹配的集成", "No integrations found")}</p>}
      </div>
    </AgentCard>
  );
}

export type IntegrationConfig = { enabled: boolean; site: string; timezone: string };
export type IntegrationSettingsProps = {
  name: string;
  icon?: ReactNode;
  connectedAt: string;
  saved: IntegrationConfig;
  timezones: string[];
  onSave: (config: IntegrationConfig, replacementKey?: string) => void;
  onGenerate?: () => string;
  locale?: AgentLocale;
  className?: string;
};

function validSite(value: string) {
  return /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(value);
}

/** Edit an HTTPS hostname and connection preferences. Remount when changing services. */
export function IntegrationSettings({ name, icon, connectedAt, saved, timezones, onSave, onGenerate, locale = "zh", className }: IntegrationSettingsProps) {
  const [changes, setChanges] = useState<Partial<IntegrationConfig>>({});
  const [key, setKey] = useState("");
  const config = { ...saved, ...changes };
  const dirty = !!key || config.site !== saved.site || config.enabled !== saved.enabled || config.timezone !== saved.timezone;
  const valid = validSite(config.site);
  const field = "flex flex-col gap-1.5 text-sm font-medium text-fg-black";
  const reset = () => { setChanges({}); setKey(""); };
  const error = useId();
  return (
    <AgentCard className={className} title={<span className="flex items-center gap-2">{icon}{name}</span>}
      subtitle={config.enabled ? connectedAt : pick(locale, "同步已暂停", "Sync paused")}
      action={<Toggle ariaLabel={pick(locale, "启用同步", "Enable sync")} checked={config.enabled} onChange={enabled => setChanges({ ...changes, enabled })} />}>
      <div className="space-y-4">
        <div className="flex items-end gap-2">
          <label className={cn(field, "min-w-0 flex-1")}>API Key
            <input type="password" autoComplete="new-password" placeholder={pick(locale, "留空保留原密钥", "Leave blank to keep current key")} className={fieldInput} value={key} onChange={event => setKey(event.target.value)} />
          </label>
          {onGenerate && <Button variant="tertiary" size="sm" onClick={() => setKey(onGenerate())}>{pick(locale, "生成密钥", "Generate key")}</Button>}
        </div>
        <label className={field}>{pick(locale, "站点地址", "Site address")}
          <span className="flex items-center gap-1 text-xs font-normal text-fg-grey-700"><span aria-hidden="true">https://</span>
            <input aria-invalid={!valid} aria-describedby={valid ? undefined : error} className={fieldInput} value={config.site} onChange={event => setChanges({ ...changes, site: event.target.value })} />
            {valid && <span aria-hidden="true" className="text-fg-green-500">✓</span>}
          </span>
        </label>
        {!valid && <p role="alert" id={error} className="text-xs text-fg-red-500">{pick(locale, "请填写完整域名，不含协议或路径", "Enter a domain without a protocol or path")}</p>}
        <label className={field}>{pick(locale, "时区", "Time zone")}
          <select className={fieldInput} value={config.timezone} onChange={event => setChanges({ ...changes, timezone: event.target.value })}>
            {timezones.map(zone => <option key={zone}>{zone}</option>)}
          </select>
        </label>
        {dirty && <div className="flex justify-end gap-2 border-t border-fg-grey-200 pt-3">
          <Button variant="tertiary" color="grey" size="sm" onClick={reset}>{pick(locale, "放弃修改", "Discard")}</Button>
          <Button size="sm" disabled={!valid || !!key && !key.trim()} onClick={() => { onSave(config, key || undefined); reset(); }}>{pick(locale, "保存", "Save")}</Button>
        </div>}
      </div>
    </AgentCard>
  );
}
