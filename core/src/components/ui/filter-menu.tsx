"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { AltArrowRightLinear } from "../../icons";
import { useInheritedDisabled } from "../../internal/disabled-scope";
import { cn } from "../../lib/utils";
import { Checkbox } from "./checkbox";
import { Kbd, Tag } from "./data-display";

export type FilterMenuGroup = {
  id: string;
  label: string;
  /** Option values must be unique across all groups. */
  options: readonly { value: string; label: string; chipLabel?: string; disabled?: boolean }[];
};

export type FilterMenuProps = {
  groups: readonly FilterMenuGroup[];
  value: readonly string[];
  onChange: (selected: string[]) => void;
  defaultExpanded?: readonly string[];
  disabled?: boolean;
  locale?: "zh" | "en";
  className?: string;
};

export function FilterMenu({ groups, value, onChange, defaultExpanded, disabled, locale = "zh", className }: FilterMenuProps) {
  const prefix = useId();
  const root = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(() => new Set(defaultExpanded ?? groups.slice(0, 1).map(group => group.id)));
  const locked = useInheritedDisabled(disabled);
  const en = locale === "en";
  const selected = new Set(value);
  const active = groups.flatMap(group => group.options.filter(option => selected.has(option.value)));
  function toggle(id: string) {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpanded(next);
  }
  function change(key: string, checked: boolean) {
    if (!locked) onChange(checked ? [...value, key] : value.filter(item => item !== key));
  }
  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (locked || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
    const current = (event.target as HTMLElement).closest("button");
    if (!current) return;
    const controls = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled):not([hidden] *):not([inert] *)")];
    const index = controls.indexOf(current);
    if (index < 0) return;
    let next: HTMLButtonElement | undefined;
    switch (event.key) {
      case "ArrowDown": next = controls[index + 1] ?? controls[0]; break;
      case "ArrowUp": next = controls[index - 1] ?? controls.at(-1); break;
      case "Home": next = controls[0]; break;
      case "End": next = controls.at(-1); break;
      case "ArrowLeft":
        if (current.getAttribute("aria-expanded") === "true") current.click();
        else next = current.closest("section")?.querySelector<HTMLButtonElement>("button[aria-expanded]") ?? undefined;
        break;
      case "ArrowRight":
        if (!current.hasAttribute("aria-expanded")) return;
        if (current.getAttribute("aria-expanded") === "false") current.click();
        else next = controls[index + 1];
        break;
      case "Enter":
        if (current.getAttribute("role") !== "checkbox") return;
        current.click();
        break;
      default: return;
    }
    event.preventDefault();
    next?.focus();
  }
  const focusFirst = () => root.current?.querySelector<HTMLButtonElement>("button[aria-expanded]")?.focus();
  return <div ref={root} role="group" aria-label={en ? "Filters" : "筛选"} onKeyDown={navigate}
    className={cn("w-full rounded-2xl border border-fg-grey-200 bg-background p-4 text-sm text-fg-black", className)}>
    <div className="flex items-center justify-between gap-2">
      <strong>{en ? "Filters" : "筛选条件"}</strong>
      <button type="button" disabled={locked || !active.some(item => !item.disabled)}
        className="cursor-pointer text-xs text-fg-grey-800 hover:underline disabled:cursor-default disabled:opacity-50"
        onClick={() => {
          const removable = new Set(active.filter(item => !item.disabled).map(item => item.value));
          onChange(value.filter(key => !removable.has(key)));
          focusFirst();
        }}>{en ? "Clear all" : "全部清除"}</button>
    </div>
    {active.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">
      {active.map(option => <span key={option.value} className="inline-flex min-w-0 forge-checklist-pop"><Tag size="sm" removeLabel={(en ? "Remove " : "移除 ") + (option.chipLabel ?? option.label)}
        onRemove={locked || option.disabled ? undefined : () => { change(option.value, false); focusFirst(); }}>
        {option.chipLabel ?? option.label}
      </Tag></span>)}
    </div>}
    <div className="mt-3 border-t border-fg-grey-200 py-1">
      {groups.map((group, i) => {
        const open = expanded.has(group.id);
        const count = group.options.filter(option => selected.has(option.value)).length;
        const id = prefix + "-" + i;
        return <section key={group.id}>
          <button type="button" aria-expanded={open} aria-controls={id} disabled={locked} onClick={() => toggle(group.id)}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-1 py-2 text-left font-medium hover:bg-fg-grey-50">
            <AltArrowRightLinear size={16} className={cn("motion-safe:transition-transform", open && "rotate-90")} /><span className="min-w-0 truncate">{group.label}</span>
            <span className="text-xs text-fg-grey-700">{group.options.length}</span>
            {count > 0 && <span className="ml-auto shrink-0 text-xs text-fg-grey-800">{en ? count + " selected" : "已选 " + count}</span>}
          </button>
          <div id={id} inert={!open} aria-hidden={!open}
            className={cn("grid motion-safe:transition-[grid-template-rows] motion-safe:duration-200", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
            <div className="min-h-0 overflow-hidden">
            {group.options.map((option, j) => {
              const inputId = id + "-" + j;
              return <div key={option.value} className="flex items-center gap-2 rounded-lg pl-7 hover:bg-fg-grey-50">
                <Checkbox id={inputId} aria-label={option.label} disabled={locked || option.disabled}
                  checked={selected.has(option.value)} onChange={checked => change(option.value, checked)} />
                <label htmlFor={inputId} className="min-w-0 flex-1 cursor-pointer truncate py-2">{option.label}</label>
              </div>;
            })}
            </div>
          </div>
        </section>;
      })}
    </div>
    <div className="flex flex-wrap justify-between gap-2 border-t border-fg-grey-200 pt-3 text-xs text-fg-grey-800">
      <span><Kbd keys={["↑", "↓"]} /> {en ? "Navigate" : "移动"}</span>
      <span><Kbd keys={["↵"]} /> {en ? "Select" : "选择"}</span>
    </div>
  </div>;
}
