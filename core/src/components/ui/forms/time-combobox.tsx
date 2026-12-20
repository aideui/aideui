"use client";

import { Autocomplete as Auto } from "@base-ui/react/autocomplete";
import { useCallback, useId, useMemo, useRef, useState } from "react";
import { AltArrowDownLinear, ClockCircleLinear, CloseCircleLinear } from "../../../icons";
import { useFormControlBridge } from "../../../internal/form-bridge";
import { useMovingIndicator } from "../../../internal/motion";
import { useAgentControl } from "../../../lib/agent-control";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { FieldFrame } from "./field-utils";
import { floatingFieldClass, floatingIconButtonClass, floatingInputClass, floatingListPopupClass } from "./floating-field";

export interface TimeComboboxProps {
  label: string;
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string | null) => void;
  /** Earliest and latest allowed time, inclusive. */
  min?: string;
  max?: string;
  /** Minutes between suggestions. Typed times can use any minute in range. */
  step?: number;
  locale?: "zh" | "en";
  hour12?: boolean;
  placeholder?: string;
  name?: string;
  disabled?: boolean;
  motion?: MotionPreference;
  className?: string;
}

function parseTime(text: string) {
  const match = /^(\d{1,2})(?:[:.]?(\d{2}))?\s*(am|pm)?$/i.exec(text.trim());
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  const suffix = match[3]?.toLowerCase();
  if (minutes > 59 || hours > 23 || (suffix && (hours < 1 || hours > 12))) return null;
  if (suffix) hours = hours % 12 + (suffix === "pm" ? 12 : 0);
  return hours * 60 + minutes;
}

const pad = (value: number) => String(value).padStart(2, "0");
function display(minutes: number, twelve = false) {
  const hours = Math.floor(minutes / 60);
  return (twelve ? hours % 12 || 12 : pad(hours)) + ":" + pad(minutes % 60) + (twelve ? hours >= 12 ? " PM" : " AM" : "");
}

function TimeOptions({ selected, highlight, motion }: { selected: string; highlight?: string; motion: MotionPreference }) {
  const root = useRef<HTMLDivElement>(null);
  const marker = useMovingIndicator(root, "[data-active-time]", highlight ?? selected);
  // Collection items can mount after the portalled list's first layout.
  const reveal = useCallback((option: HTMLDivElement | null) => {
    if (!option) return;
    const list = option.closest<HTMLElement>('[role="listbox"]');
    if (!list) return;
    const center = () => {
      list.scrollTop = option.offsetTop - (list.clientHeight - option.offsetHeight) / 2;
    };
    center();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => {
      if (!list.clientHeight) return;
      center();
      observer?.disconnect();
    });
    observer?.observe(list);
    return () => observer?.disconnect();
  }, []);
  return <Auto.List ref={root} data-motion={motion} className="relative isolate max-h-56 overflow-y-auto overscroll-contain">
    <span aria-hidden ref={marker} className="forge-moving-indicator rounded-lg bg-fg-grey-100" />
    <Auto.Collection>
      {(item: string) => <Auto.Item key={item} ref={item === selected ? reveal : undefined} value={item} data-active-time={item === (highlight ?? selected) || undefined}
        className="relative z-[1] flex h-9 cursor-pointer items-center justify-between px-4 text-sm text-fg-black tabular-nums outline-none">
        {item}{item === selected && <span aria-hidden>✓</span>}
      </Auto.Item>}
    </Auto.Collection>
  </Auto.List>;
}

export function TimeCombobox({ label, value, defaultValue, onChange, min = "00:00", max = "23:59", step = 15,
  locale = "zh", hour12 = locale === "en", placeholder, disabled = false, name, motion = "auto", className }: TimeComboboxProps) {
  const id = useId();
  const errorId = useId();
  const anchor = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState(defaultValue ?? null);
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState<string>();
  const en = locale === "en";
  const start = parseTime(min) ?? 0;
  const end = parseTime(max) ?? 1439;
  const interval = Number.isFinite(step) && step >= 1 ? Math.floor(step) : 15;
  const current = parseTime((value === undefined ? inner : value) ?? "");
  const selected = current === null ? "" : display(current, hour12);
  const form = useFormControlBridge({ name, disabled, codec: "text", triggerId: id, entries: [current === null ? "" : display(current)] });
  if (form.disabled && open) setOpen(false);
  const state = form.disabled ? "disabled" : error || form.invalid ? "error" : "idle";
  const items = useMemo(() => Array.from({ length: Math.max(0, Math.floor((end - start) / interval) + 1) },
    (_, i) => display(start + i * interval, hour12)), [start, end, interval, hour12]);
  function commit(text: string) {
    if (form.disabled) return;
    const time = parseTime(text);
    if (text.trim() && (time === null || time < start || time > end)) {
      setError(time === null ? en ? "Enter a valid time" : "请输入有效时间" : (en ? "Allowed time " : "可选时间 ") + display(start, hour12) + " – " + display(end, hour12));
      return;
    }
    const next = time === null ? null : display(time);
    setDraft(null);
    setError("");
    if (value === undefined) setInner(next);
    if (time !== current) onChange?.(next);
  }
  useAgentControl(anchor, { kind: "date", format: "HH:mm", label, value: current === null ? null : display(current),
    step: 1, disabled: form.disabled, clearable: true, set: next => commit(String(next ?? "")) });
  return <FieldFrame label={label} inputId={id} errorId={errorId} errorMessage={error} showError={!!error} className={className}>
    <Auto.Root items={items} filter={null} open={open && !form.disabled} disabled={form.disabled} openOnInputClick
      value={draft ?? selected} onItemHighlighted={item => setHighlight(item)}
      onOpenChange={(next, details) => {
        setOpen(next);
        if (!next) setHighlight(undefined);
        if (details.reason === "escape-key") { setDraft(null); setError(""); }
      }}
      onValueChange={(text, details) => {
        if (details.reason === "item-press" || details.reason === "clear-press") commit(text);
        else if (details.reason === "input-change") { setDraft(text); setError(""); }
      }}>
      <Auto.InputGroup ref={anchor} className={cn(floatingFieldClass({ state, shape: "rounded", color: "blue" }), "h-11 pr-2")}>
        <ClockCircleLinear size={18} className="shrink-0 text-fg-grey-800" />
        <Auto.Input id={id} className={floatingInputClass(state)} placeholder={placeholder ?? (en ? "Any time" : "不限时间")}
          aria-invalid={state === "error" || undefined} aria-describedby={error ? errorId : form.describedBy}
          onBlur={() => { if (draft !== null) commit(draft); form.onLeave(); }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Escape") { setDraft(null); setError(""); }
            if (event.key === "Enter" && !event.currentTarget.getAttribute("aria-activedescendant")) {
              event.preventDefault();
              if (draft !== null) commit(draft);
              setOpen(false);
            }
          }} />
        <Auto.Clear aria-label={en ? "Clear time" : "清空时间"} className={floatingIconButtonClass}><CloseCircleLinear size={16} /></Auto.Clear>
        <Auto.Trigger aria-label={en ? "Choose time" : "选择时间"} className={floatingIconButtonClass}><AltArrowDownLinear size={16} /></Auto.Trigger>
      </Auto.InputGroup>
      <Auto.Portal>
        <Auto.Positioner anchor={anchor} sideOffset={4} align="start" collisionPadding={8} className="z-50">
          <Auto.Popup data-motion={motion} className={floatingListPopupClass}>
            <TimeOptions selected={selected} highlight={highlight} motion={motion} />
          </Auto.Popup>
        </Auto.Positioner>
      </Auto.Portal>
    </Auto.Root>
    {form.inputs}
  </FieldFrame>;
}
