"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { ProtaskActivityDraft } from "../_shared/protask-actions";

export const ACTIVITY_PAGE_CONTEXT = "activity";

export type LocalActivity = ProtaskActivityDraft & {
  id: string;
  contextKey: string;
  subject?: string;
  createdAt: string;
};

// In-memory only: survives client navigation inside the CRM demo, cleared on reload.
let entries: LocalActivity[] = [];
let sequence = 0;
const listeners = new Set<() => void>();
const emptyEntries: LocalActivity[] = [];

export const activityContextKey = (kind: "leads" | "customers", id: string) => `${kind}:${id}`;

const formatCreatedAt = (date: Date) =>
  `${date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, ${date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false })}`;

export function addLocalActivity(contextKey: string, draft: ProtaskActivityDraft, subject?: string) {
  sequence += 1;
  entries = [{ ...draft, id: `local-activity-${sequence}`, contextKey, subject, createdAt: formatCreatedAt(new Date()) }, ...entries];
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Without a context key every local entry is returned (the global Activity feed). */
export function useLocalActivities(contextKey?: string) {
  const all = useSyncExternalStore(subscribe, () => entries, () => emptyEntries);
  return useMemo(() => (contextKey ? all.filter((entry) => entry.contextKey === contextKey) : all), [all, contextKey]);
}

export function localActivityMeta(entry: ProtaskActivityDraft) {
  return [
    { label: "Date", value: entry.date },
    { label: "Purpose", value: entry.purpose },
    { label: "Reminder", value: entry.reminder },
    { label: "Result", value: entry.result },
  ].filter((item): item is { label: string; value: string } => !!item.value);
}

export function localActivityActor(entry: LocalActivity, author: string) {
  const kind = entry.kind === "call" ? "Call" : entry.kind === "meet" ? "Meet" : "Notes";
  const action = entry.mode === "notes" ? "created" : entry.mode === "log" ? "log added" : "schedule created";
  return `${kind} ${action} by ${author}`;
}
