"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { useInheritedDisabled } from "../internal/disabled-scope";

export type AgentControlValue = string | string[] | boolean | number | number[];

export type AgentControlOption = { value: string; label: string; disabled?: boolean };

/**
 * How a field's value is read and set:
 * - one choice from `options`: select, radio, cascader (value is the option value)
 * - several choices from `options`: multiselect, checkboxes, transfer (string[])
 * - on/off: switch, checkbox (boolean)
 * - a number within `min`/`max`: number, slider, rating (number); range (two numbers)
 * - a date or time as text in `format`: date (e.g. "2026-11-30" for "YYYY-MM-DD"); daterange ([start, end])
 * - free strings: tags (string[])
 */
export type AgentFieldKind =
  | "select" | "radio" | "cascader"
  | "multiselect" | "checkboxes" | "transfer"
  | "switch" | "checkbox"
  | "number" | "slider" | "rating" | "range"
  | "date" | "daterange"
  | "tags";

/** Formats a date-kind field reports and accepts. */
export type AgentDateFormat = "YYYY-MM-DD" | "YYYY-MM-DD HH:mm" | "YYYY-MM-DD HH:mm:ss" | "HH:mm" | "HH:mm:ss" | "YYYY-MM" | "YYYY-Qn" | "YYYY";

/**
 * What a form component tells an in-page agent about itself: its kind, current value, the choices or
 * bounds it accepts, and how to set a value through the component's own change path (no simulated clicks).
 */
export type AgentFieldControl = {
  kind: AgentFieldKind;
  /** The field's name when the registered element has no accessible name of its own (aria-label, label). */
  label?: string;
  value: AgentControlValue | null;
  options?: AgentControlOption[];
  disabled?: boolean;
  /** Bounds: numbers for number kinds, values in `format` for dates. */
  min?: number | string;
  max?: number | string;
  step?: number;
  /** Date kinds: the text format of `value` and of what `set` receives. */
  format?: AgentDateFormat;
  /** Tags: how many values it holds at most. */
  maxCount?: number;
  /** False when the field cannot be emptied; empty values are then refused. */
  clearable?: boolean;
  /**
   * What `set(value)` would end up storing, when the component rewrites it: a tree folding a full
   * branch into its parent, tags trimmed or deduplicated. The agent compares its readback against this.
   */
  normalize?: (value: AgentControlValue) => AgentControlValue | null;
  set: (value: AgentControlValue) => void;
};

export type AgentTableColumn = { key: string; label: string; sortable?: boolean };

/**
 * A data table: its columns, selection, sort and page, and the actions that change them. The rows
 * themselves are read from the rendered body (`tr[data-row-key]`, `td[data-col-key]`), so the agent
 * sees what the user sees. Row keys are the table's stable keys as strings.
 */
export type AgentTableControl = {
  kind: "table";
  columns: AgentTableColumn[];
  /** Rows the table holds right now (all of them, including ones a virtualized body has not rendered). */
  rowCount: number;
  /** Selected row keys; omitted when rows cannot be selected. */
  selected?: string[];
  sort?: { column: string; direction?: "asc" | "desc" };
  page?: { current: number; total: number };
  loading?: boolean;
  /** Replaces the selection with these row keys (rows on the current page). */
  select?: (keys: string[]) => void;
  /**
   * Keys of every row on the current page that can be selected, rendered or not (a virtualized body
   * mounts only some; index-based selection skips child rows). "Select all" means these.
   */
  selectable?: string[];
  /** Same as pressing the column's sort button once. */
  sortBy?: (column: string) => void;
  goToPage?: (page: number) => void;
};

export type AgentControl = AgentFieldControl | AgentTableControl;

export type AgentControlEntry = { element: HTMLElement; control: AgentControl };

// Bumped while an agent's `set` runs, so change handlers can tell an agent's edit from the user's.
let agentChanges = 0;

/**
 * True inside a change handler that an agent triggered through `set` (synchronously). Use it to record
 * who made the change or to treat agent edits differently; it is attribution, not authorization.
 */
export function isAgentChange() {
  return agentChanges > 0;
}

type Registry = Map<object, () => AgentControlEntry | undefined>;

// Shared through globalThis so the agent package finds controls even when it bundles its own copy of core.
const REGISTRY_KEY = Symbol.for("forge-ui.agent-controls");

function registry(): Registry {
  const store = globalThis as { [REGISTRY_KEY]?: Registry };
  return (store[REGISTRY_KEY] ??= new Map());
}

/** Controls currently mounted on the page, with the element each one is rooted at. */
export function agentControls(): AgentControlEntry[] {
  return [...registry().values()].map(read => read()).filter((entry): entry is AgentControlEntry => Boolean(entry?.element.isConnected));
}

// Disabled fields and options are out of reach for the agent as they are for the user: a disabled
// option keeps its state, whatever the requested value says.
function guardedSet(control: AgentFieldControl, value: AgentControlValue) {
  if (control.disabled) return;
  const off = new Set((control.options ?? []).filter(option => option.disabled).map(option => option.value));
  if (off.size && Array.isArray(value)) {
    const now = Array.isArray(control.value) ? control.value.map(String) : [];
    // Asking for a disabled option that is not already chosen is refused as a whole.
    if (value.some(item => off.has(String(item)) && !now.includes(String(item)))) return;
    value = [...new Set([...value.map(String), ...now.filter(item => off.has(item))])];
  } else if (off.has(String(value))) return;
  control.set(value);
}

/** Registers a component with the page's agent bridge while it is mounted. */
export function useAgentControl(ref: RefObject<HTMLElement | null>, control: AgentControl, enabled = true) {
  // A surrounding `Fieldset` / `FormField` `disabled` closes the field to the agent as it does to the user.
  const scopeDisabled = useInheritedDisabled();
  const effective: AgentControl = scopeDisabled && control.kind !== "table" ? { ...control, disabled: true } : control;
  const latest = useRef(effective);
  useLayoutEffect(() => {
    latest.current = effective;
  });
  useLayoutEffect(() => {
    if (!enabled) return;
    const key = {};
    const controls = registry();
    // An agent may hold on to a control it read earlier. Once this registration is gone (unmounted,
    // remounted under a new key, bridge turned off) or its element left the page, its actions do nothing.
    const live = (element: HTMLElement) => controls.get(key) === entry && ref.current === element && element.isConnected;
    // Every action runs inside the attribution window, so change handlers can call isAgentChange().
    const attributed = <A extends unknown[]>(element: HTMLElement, action: (...args: A) => void) => (...args: A) => {
      if (!live(element)) return;
      agentChanges++;
      try {
        action(...args);
      } finally {
        agentChanges--;
      }
    };
    const read = (element: HTMLElement): AgentControl => {
      const control = latest.current;
      if (control.kind !== "table") return { ...control, set: attributed(element, (value: AgentControlValue) => { if (latest.current.kind !== "table") guardedSet(latest.current, value); }) };
      const current = () => latest.current as AgentTableControl;
      return {
        ...control,
        select: control.select && attributed(element, (keys: string[]) => current().select?.(keys)),
        sortBy: control.sortBy && attributed(element, (column: string) => current().sortBy?.(column)),
        goToPage: control.goToPage && attributed(element, (page: number) => current().goToPage?.(page)),
      };
    };
    const entry = (): AgentControlEntry | undefined => (ref.current ? { element: ref.current, control: read(ref.current) } : undefined);
    controls.set(key, entry);
    return () => {
      controls.delete(key);
    };
  }, [ref, enabled]);
}

const pad = (value: number) => String(value).padStart(2, "0");

/** A date in an agent date format, e.g. 2026-11-30 14:05 for "YYYY-MM-DD HH:mm". */
export function formatAgentDate(date: Date | null | undefined, format: AgentDateFormat): string | null {
  if (!date || Number.isNaN(date.getTime())) return null;
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  switch (format) {
    case "YYYY-MM-DD": return day;
    case "YYYY-MM-DD HH:mm": return `${day} ${time}`;
    case "YYYY-MM-DD HH:mm:ss": return `${day} ${time}:${pad(date.getSeconds())}`;
    case "HH:mm": return time;
    case "HH:mm:ss": return `${time}:${pad(date.getSeconds())}`;
    case "YYYY-MM": return day.slice(0, 7);
    case "YYYY-Qn": return `${date.getFullYear()}-Q${Math.floor(date.getMonth() / 3) + 1}`;
    case "YYYY": return String(date.getFullYear());
  }
}

/** Reads text in an agent date format back into a local date; null when it does not fit. */
export function parseAgentDate(text: string, format: AgentDateFormat): Date | null {
  const value = text.trim();
  const numbers = (pattern: RegExp) => value.match(pattern)?.slice(1).map(Number);
  let parts: number[] | undefined;
  switch (format) {
    case "YYYY-MM-DD": parts = numbers(/^(\d{4})-(\d{2})-(\d{2})$/); break;
    case "YYYY-MM-DD HH:mm": parts = numbers(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/); break;
    case "YYYY-MM-DD HH:mm:ss": parts = numbers(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/); break;
    case "HH:mm": { const time = numbers(/^(\d{2}):(\d{2})$/); parts = time && [2000, 1, 1, ...time]; break; }
    case "HH:mm:ss": { const time = numbers(/^(\d{2}):(\d{2}):(\d{2})$/); parts = time && [2000, 1, 1, ...time]; break; }
    case "YYYY-MM": parts = numbers(/^(\d{4})-(\d{2})$/); break;
    case "YYYY-Qn": { const quarter = numbers(/^(\d{4})-Q([1-4])$/); parts = quarter && [quarter[0], (quarter[1] - 1) * 3 + 1]; break; }
    case "YYYY": parts = numbers(/^(\d{4})$/); break;
  }
  if (!parts) return null;
  const [year, month = 1, day = 1, hours = 0, minutes = 0, seconds = 0] = parts;
  const date = new Date(year, month - 1, day, hours, minutes, seconds);
  // Rejects 2026-02-31 and 25:00 instead of rolling them over.
  const exact = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day && date.getHours() === hours && date.getMinutes() === minutes && date.getSeconds() === seconds;
  return exact ? date : null;
}
