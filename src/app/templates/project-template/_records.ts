"use client";

import { useSyncExternalStore } from "react";
import { clients, projects as seedProjects, tasks as seedTasks } from "./_data";
import type { Priority, Project, ProjectStatus, Task } from "./_data";

type Records = { projects: Project[]; tasks: Task[] };
type StoredRecords = Records & { nextSequence: number };
type ProjectPatch = Partial<Pick<Project, "name" | "status" | "dueDate" | "budget" | "description">>;
type TaskPatch = Partial<Pick<Task, "name" | "priority" | "dueDate" | "status">>;
type Result = string | void;

const storageKey = "project-template:records:v1";
const projectStatuses: ProjectStatus[] = ["In Progress", "Draft", "Blocked", "Completed"];
const priorities: Priority[] = ["Low", "Medium", "High"];
const taskStatuses: Task["status"][] = ["Not Started", "In Progress", "Finished"];
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const maxNameLength = 80;
const maxDescriptionLength = 500;

const seedState: StoredRecords = {
  projects: seedProjects.map((project) => ({ ...project })),
  tasks: seedTasks.map((task) => ({ ...task })),
  nextSequence: 1,
};

let state: StoredRecords | null = null;
const listeners = new Set<() => void>();

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function hasStrings(value: Record<string, unknown>, keys: string[]) {
  return keys.every((key) => typeof value[key] === "string");
}

function isStringArray(value: unknown) {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isStoredState(value: unknown): value is StoredRecords {
  if (!isObject(value) || value.version !== 1) return false;
  const { projects, tasks, nextSequence } = value;
  if (!Array.isArray(projects) || !Array.isArray(tasks) || !Number.isSafeInteger(nextSequence) || (nextSequence as number) < 1) return false;
  const projectIds = new Set<string>();
  for (const project of projects) {
    if (!isObject(project) || !hasStrings(project, ["id", "name", "client", "dueDate", "budget", "spent", "logo", "description"])) return false;
    if (!projectStatuses.includes(project.status as ProjectStatus) || !isStringArray(project.members) || (project.memberIds !== undefined && !isStringArray(project.memberIds)) || typeof project.progress !== "number") return false;
    if (projectIds.has(project.id as string)) return false;
    projectIds.add(project.id as string);
  }
  const taskIds = new Set<string>();
  for (const task of tasks) {
    if (!isObject(task) || !hasStrings(task, ["id", "projectId", "name", "project", "client", "dueDate", "logo"])) return false;
    if (!priorities.includes(task.priority as Priority) || !taskStatuses.includes(task.status as Task["status"]) || !isStringArray(task.members) || (task.memberIds !== undefined && !isStringArray(task.memberIds)) || typeof task.progress !== "number") return false;
    const parent = projects.find((project) => isObject(project) && project.id === task.projectId) as Record<string, unknown> | undefined;
    if (taskIds.has(task.id as string) || !parent || parent.logo !== task.logo || parent.client !== task.client) return false;
    taskIds.add(task.id as string);
  }
  return true;
}

function loadState(): StoredRecords {
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isStoredState(parsed)) return { projects: parsed.projects, tasks: parsed.tasks, nextSequence: parsed.nextSequence };
    }
  } catch {
    // Storage unavailable or malformed: fall back to the in-memory seed.
  }
  return seedState;
}

function getSnapshot(): StoredRecords {
  state ??= loadState();
  return state;
}

function getServerSnapshot(): StoredRecords {
  return seedState;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function commit(next: StoredRecords) {
  state = next;
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify({ version: 1, ...next }));
  } catch {
    // Persistence is best effort; the in-memory state stays authoritative for this tab.
  }
  listeners.forEach((listener) => listener());
}

export function useProjectRecords(): Records {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function validateName(value: unknown, label: string) {
  if (typeof value !== "string" || !value.trim()) return `${label} is required.`;
  if (value.trim().length > maxNameLength) return `${label} must be ${maxNameLength} characters or fewer.`;
}

function validateDate(value: unknown) {
  const match = typeof value === "string" ? /^(\d{2}) ([A-Z][a-z]{2}) (\d{4})$/.exec(value) : null;
  const month = match ? monthNames.indexOf(match[2]) : -1;
  if (!match || month < 0) return "Due date must use the format DD Mon YYYY, e.g. 24 Feb 2024.";
  const day = Number(match[1]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  if (year < 1900 || date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return "Due date is not a valid calendar date.";
}

function normalizeBudget(value: unknown): { budget: string } | { error: string } {
  const text = typeof value === "string" ? value.trim() : "";
  if (!/^\$?(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(text)) return { error: "Budget must be a positive amount, e.g. $40,000.00." };
  const amount = Number(text.replace(/[$,]/g, ""));
  if (!(amount > 0) || amount >= 1e12) return { error: "Budget must be a positive amount, e.g. $40,000.00." };
  return { budget: `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` };
}

function validateDescription(value: unknown) {
  if (typeof value !== "string") return "Description must be text.";
  if (value.trim().length > maxDescriptionLength) return `Description must be ${maxDescriptionLength} characters or fewer.`;
}

function validateOption<T extends string>(value: unknown, options: readonly T[], label: string) {
  if (!options.includes(value as T)) return `${label} must be one of: ${options.join(", ")}.`;
}

function allocateId(prefix: string, current: StoredRecords) {
  const used = new Set([...current.projects, ...current.tasks, ...seedProjects, ...seedTasks].map((item) => item.id));
  let sequence = current.nextSequence;
  while (used.has(`${prefix}-${sequence}`)) sequence += 1;
  return { id: `${prefix}-${sequence}`, nextSequence: sequence + 1 };
}

function pick<T extends object, K extends keyof T>(patch: T, keys: readonly K[]) {
  const picked: Partial<Pick<T, K>> = {};
  for (const key of keys) if (patch[key] !== undefined) picked[key] = patch[key];
  return picked;
}

export function editProject(id: string, patch: ProjectPatch): Result {
  const current = getSnapshot();
  const target = current.projects.find((project) => project.id === id);
  if (!target) return "This project no longer exists.";
  const changes = pick(patch, ["name", "status", "dueDate", "budget", "description"] as const);
  const error =
    (changes.name !== undefined && validateName(changes.name, "Project name")) ||
    (changes.status !== undefined && validateOption(changes.status, projectStatuses, "Status")) ||
    (changes.dueDate !== undefined && validateDate(changes.dueDate)) ||
    (changes.description !== undefined && validateDescription(changes.description));
  if (error) return error;
  if (changes.name !== undefined) changes.name = changes.name.trim();
  if (changes.description !== undefined) changes.description = changes.description.trim();
  if (changes.budget !== undefined) {
    const result = normalizeBudget(changes.budget);
    if ("error" in result) return result.error;
    changes.budget = result.budget;
  }
  commit({ ...current, projects: current.projects.map((project) => (project.id === id ? { ...project, ...changes } : project)) });
}

export function addProject(values: { name: string; client: string; dueDate: string; budget: string; description: string }): Result {
  const current = getSnapshot();
  const error = validateName(values.name, "Project name") || validateDate(values.dueDate) || validateDescription(values.description);
  if (error) return error;
  const owners = clients.filter((client) => client.company === values.client);
  if (owners.length !== 1) return "Choose a client with a unique company.";
  const budget = normalizeBudget(values.budget);
  if ("error" in budget) return budget.error;
  const { id, nextSequence } = allocateId("project", current);
  const project: Project = {
    id,
    name: values.name.trim(),
    client: owners[0].company,
    dueDate: values.dueDate,
    members: [],
    budget: budget.budget,
    spent: "$0",
    progress: 0,
    status: "Draft",
    logo: owners[0].logo,
    description: values.description.trim(),
    memberIds: [],
  };
  commit({ ...current, projects: [project, ...current.projects], nextSequence });
}

export function deleteProject(id: string): Result {
  const current = getSnapshot();
  if (!current.projects.some((project) => project.id === id)) return "This project no longer exists.";
  commit({ ...current, projects: current.projects.filter((project) => project.id !== id), tasks: current.tasks.filter((task) => task.projectId !== id) });
}

export function editTask(id: string, patch: TaskPatch): Result {
  const current = getSnapshot();
  const target = current.tasks.find((task) => task.id === id);
  if (!target) return "This task no longer exists.";
  const changes = pick(patch, ["name", "priority", "dueDate", "status"] as const);
  const error =
    (changes.name !== undefined && validateName(changes.name, "Task name")) ||
    (changes.priority !== undefined && validateOption(changes.priority, priorities, "Priority")) ||
    (changes.dueDate !== undefined && validateDate(changes.dueDate)) ||
    (changes.status !== undefined && validateOption(changes.status, taskStatuses, "Status"));
  if (error) return error;
  if (changes.name !== undefined) changes.name = changes.name.trim();
  const progress = changes.status === undefined || changes.status === target.status ? target.progress : changes.status === "Finished" ? 100 : changes.status === "Not Started" ? 0 : target.progress > 0 && target.progress < 100 ? target.progress : 50;
  commit({ ...current, tasks: current.tasks.map((task) => (task.id === id ? { ...task, ...changes, progress } : task)) });
}

export function addTask(projectId: string, values: { name: string; priority: Priority; dueDate: string; status?: Task["status"] }): Result {
  const current = getSnapshot();
  const parent = current.projects.find((project) => project.id === projectId);
  if (!parent) return "The parent project no longer exists.";
  const status = values.status ?? "Not Started";
  const error = validateName(values.name, "Task name") || validateOption(values.priority, priorities, "Priority") || validateDate(values.dueDate) || validateOption(status, taskStatuses, "Status");
  if (error) return error;
  const { id, nextSequence } = allocateId("task", current);
  const task: Task = {
    id,
    projectId: parent.id,
    name: values.name.trim(),
    project: parent.client,
    client: parent.client,
    dueDate: values.dueDate,
    progress: status === "Finished" ? 100 : 0,
    members: [],
    priority: values.priority,
    status,
    logo: parent.logo,
    memberIds: [],
  };
  commit({ ...current, tasks: [task, ...current.tasks], nextSequence });
}

export function deleteTask(id: string): Result {
  const current = getSnapshot();
  if (!current.tasks.some((task) => task.id === id)) return "This task no longer exists.";
  commit({ ...current, tasks: current.tasks.filter((task) => task.id !== id) });
}
