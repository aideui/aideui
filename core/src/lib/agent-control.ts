"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

export type AgentControlValue = string | string[] | boolean;

export type AgentControlOption = { value: string; label: string; disabled?: boolean };

/**
 * What a component tells an in-page agent about itself: its kind, current value, the choices it
 * offers, and how to set a value through the component's own change path (no simulated clicks).
 */
export type AgentControl = {
  kind: "select" | "multiselect" | "radio" | "checkboxes" | "switch";
  value: AgentControlValue | null;
  options?: AgentControlOption[];
  disabled?: boolean;
  set: (value: AgentControlValue) => void;
};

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
export function useAgentControl(ref: RefObject<HTMLElement | null>, control: AgentControl) {
  const latest = useRef(control);
  useLayoutEffect(() => {
    latest.current = control;
  });
  useLayoutEffect(() => {
    const key = {};
    const controls = registry();
    const set = (value: AgentControlValue) => {
      agentChanges++;
      try {
        latest.current.set(value);
      } finally {
        agentChanges--;
      }
    };
    controls.set(key, () => (ref.current ? { element: ref.current, control: { ...latest.current, set } } : undefined));
    return () => {
      controls.delete(key);
    };
  }, [ref]);
}
