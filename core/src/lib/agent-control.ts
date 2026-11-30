"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

export type AgentControlValue = string | string[] | boolean;

export type AgentControlOption = { value: string; label: string; disabled?: boolean };

/**
 * What a form component tells an in-page agent about itself: its kind, current value, the choices it
 * offers, and how to set a value through the component's own change path (no simulated clicks).
 */
export type AgentFieldControl = {
  kind: "select" | "multiselect" | "radio" | "checkboxes" | "switch";
  value: AgentControlValue | null;
  options?: AgentControlOption[];
  disabled?: boolean;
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

/** Registers a component with the page's agent bridge while it is mounted. */
export function useAgentControl(ref: RefObject<HTMLElement | null>, control: AgentControl, enabled = true) {
  const latest = useRef(control);
  useLayoutEffect(() => {
    latest.current = control;
  });
  useLayoutEffect(() => {
    if (!enabled) return;
    const key = {};
    const controls = registry();
    // Every action runs inside the attribution window, so change handlers can call isAgentChange().
    const attributed = <A extends unknown[]>(action: (...args: A) => void) => (...args: A) => {
      agentChanges++;
      try {
        action(...args);
      } finally {
        agentChanges--;
      }
    };
    const read = (): AgentControl => {
      const control = latest.current;
      if (control.kind !== "table") return { ...control, set: attributed((value: AgentControlValue) => latest.current.kind !== "table" && latest.current.set(value)) };
      const current = () => latest.current as AgentTableControl;
      return {
        ...control,
        select: control.select && attributed((keys: string[]) => current().select?.(keys)),
        sortBy: control.sortBy && attributed((column: string) => current().sortBy?.(column)),
        goToPage: control.goToPage && attributed((page: number) => current().goToPage?.(page)),
      };
    };
    controls.set(key, () => (ref.current ? { element: ref.current, control: read() } : undefined));
    return () => {
      controls.delete(key);
    };
  }, [ref, enabled]);
}
