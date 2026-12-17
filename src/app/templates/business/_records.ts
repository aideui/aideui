"use client";

import { useSyncExternalStore } from "react";
import { ACTIVITIES, CONTRACTS, CUSTOMERS, SALES, TICKETS, type Contract, type Customer, type Ticket } from "./_data";

/** The demo's fixed "today", matching the dates in the seed data. */
export const DEMO_TODAY = "2026-11-25";
const CONTRACT_ID_PREFIX = "HT-2611-";
const MAX_CUSTOMER_NAME = 60;
const MAX_CONTRACT_TITLE = 80;
/** ¥9,999,999,999 — ten digits, comfortably inside Number.MAX_SAFE_INTEGER. */
export const MAX_AMOUNT_DIGITS = 10;

// Fields a newly created customer does not have yet are null rather than borrowed from another customer.
export type CustomerRecord = Omit<Customer, "industry" | "region" | "contact" | "plan" | "annualFee" | "health" | "renewalDate"> & {
  industry: string | null;
  region: string | null;
  contact: { name: string | null; title: string | null; phone: string | null; email: string | null; avatar: string | null };
  plan: string | null;
  annualFee: number | null;
  health: number | null;
  renewalDate: string | null;
};

export type ContractMilestone = { title: string; date: string | null; amount: number; done: boolean };
export type ContractFile = { name: string; size: string; time: string };
export type ContractRecord = Omit<Contract, "product" | "milestones"> & {
  product: string | null;
  milestones: ContractMilestone[];
  files: ContractFile[];
};

export type ActivityRecord = (typeof ACTIVITIES)[number];

const SEED_FILES: ContractFile[] = [
  { name: "合同正本（双方盖章）.pdf", size: "2.4 MB", time: "11-24 18:20" },
  { name: "技术服务附件.docx", size: "860 KB", time: "11-22 10:05" },
  { name: "报价单 v3.xlsx", size: "128 KB", time: "11-18 15:41" },
];

export type TicketRecord = Ticket & { replies?: string[] };

type Snapshot = { tickets: TicketRecord[]; customers: CustomerRecord[]; contracts: ContractRecord[]; activities: ActivityRecord[] };

// Demo session = the lifetime of this client module: survives Next client navigations, resets on full reload.
let state: Snapshot = {
  tickets: TICKETS,
  customers: CUSTOMERS.map((customer) => ({ ...customer, owner: { ...customer.owner }, contact: { ...customer.contact } })),
  contracts: CONTRACTS.map((contract) => ({
    ...contract,
    lines: contract.lines.map((line) => ({ ...line })),
    milestones: contract.milestones.map((milestone) => ({ ...milestone })),
    files: SEED_FILES.map((file) => ({ ...file })),
  })),
  activities: ACTIVITIES.map((activity) => ({ ...activity })),
};
const serverSnapshot = state;
const listeners = new Set<() => void>();

function commit(next: Partial<Snapshot>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCustomerRecords(): CustomerRecord[] {
  return useSyncExternalStore(subscribe, () => state.customers, () => serverSnapshot.customers);
}

export function useCustomerRecord(id: string | null | undefined): CustomerRecord | undefined {
  const customers = useCustomerRecords();
  return id ? customers.find((customer) => customer.id === id) : undefined;
}

export function useContractRecords(): ContractRecord[] {
  return useSyncExternalStore(subscribe, () => state.contracts, () => serverSnapshot.contracts);
}

export function useContractRecord(id: string | null | undefined): ContractRecord | undefined {
  const contracts = useContractRecords();
  return id ? contracts.find((contract) => contract.id === id) : undefined;
}

export function useCustomerActivities(customerId: string): ActivityRecord[] {
  const activities = useSyncExternalStore(subscribe, () => state.activities, () => serverSnapshot.activities);
  return activities.filter((activity) => activity.customerId === customerId);
}

export const findCustomer = (customers: readonly CustomerRecord[], id: string) => customers.find((customer) => customer.id === id);

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const normalizeName = (value: string) => value.trim().replace(/\s+/g, " ");

export function customerNameError(name: string): string | null {
  const normalized = normalizeName(name);
  if (!normalized) return "请输入客户名称";
  if (normalized.length > MAX_CUSTOMER_NAME) return `客户名称不超过 ${MAX_CUSTOMER_NAME} 个字`;
  if (state.customers.some((customer) => customer.name === normalized)) return "已有同名客户";
  return null;
}

export function phoneError(phone: string): string | null {
  const trimmed = phone.trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/\D/g, "");
  return /^\+?[\d\s-]+$/.test(trimmed) && digits.length >= 7 && digits.length <= 15 ? null : "请输入有效的电话号码";
}

function uniqueId(base: string, taken: (id: string) => boolean) {
  let id = base;
  for (let suffix = 2; taken(id); suffix += 1) id = `${base}-${suffix}`;
  return id;
}

export function createCustomer(draft: { name: string; contact: string; phone: string }): Result<CustomerRecord> {
  const error = customerNameError(draft.name) ?? phoneError(draft.phone);
  if (error) return { ok: false, error };
  const customer: CustomerRecord = {
    id: uniqueId(`c-${Date.now().toString(36)}`, (id) =>
      state.customers.some(item => item.id === id) || state.contracts.some(item => item.customerId === id) ||
      state.activities.some(item => item.customerId === id) || state.tickets.some(item => item.customerId === id)),
    name: normalizeName(draft.name),
    industry: null,
    region: null,
    owner: { ...SALES.lin },
    contact: { name: normalizeName(draft.contact) || null, title: null, phone: draft.phone.trim() || null, email: null, avatar: null },
    plan: null,
    annualFee: null,
    health: null,
    stage: "试用",
    since: DEMO_TODAY,
    renewalDate: null,
  };
  commit({ customers: [customer, ...state.customers] });
  return { ok: true, value: customer };
}

/** Contracts keep their customerId so they can say the customer was deleted instead of pointing elsewhere. */
export function deleteCustomer(id: string): boolean {
  if (!state.customers.some((customer) => customer.id === id)) return false;
  commit({ customers: state.customers.filter((customer) => customer.id !== id) });
  return true;
}

// Validate the original text. Dropping punctuation would turn -5 or 1.25 into a different amount.
export function parseAmount(value: string): number | null {
  if (!/^[1-9]\d*$/.test(value) || value.length > MAX_AMOUNT_DIGITS) return null;
  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

export function nextContractId(): string {
  const highest = state.contracts.reduce((max, contract) => {
    if (!contract.id.startsWith(CONTRACT_ID_PREFIX)) return max;
    const sequence = Number(contract.id.slice(CONTRACT_ID_PREFIX.length));
    return Number.isSafeInteger(sequence) ? Math.max(max, sequence) : max;
  }, 0);
  return uniqueId(`${CONTRACT_ID_PREFIX}${String(highest + 1).padStart(3, "0")}`, (id) => state.contracts.some((item) => item.id === id));
}

export function createContract(draft: { customerId: string | null; title: string; amount: string }): Result<ContractRecord> {
  const title = normalizeName(draft.title);
  const amount = parseAmount(draft.amount);
  if (!draft.customerId || !findCustomer(state.customers, draft.customerId)) return { ok: false, error: "请从列表中选择客户" };
  if (!title) return { ok: false, error: "请输入合同名称" };
  if (title.length > MAX_CONTRACT_TITLE) return { ok: false, error: `合同名称不超过 ${MAX_CONTRACT_TITLE} 个字` };
  if (amount === null) return { ok: false, error: "合同金额需为大于 0 的整数" };
  const contract: ContractRecord = {
    id: nextContractId(),
    customerId: draft.customerId,
    title,
    product: null,
    amount,
    received: 0,
    signedAt: DEMO_TODAY,
    status: "审批中",
    owner: { ...SALES.lin },
    lines: [{ name: title, spec: "—", quantity: 1, price: amount }],
    milestones: [{ title: "全款", date: null, amount, done: false }],
    files: [],
  };
  commit({ contracts: [contract, ...state.contracts] });
  return { ok: true, value: contract };
}

export function confirmMilestone(contractId: string, index: number): boolean {
  const contract = state.contracts.find((item) => item.id === contractId);
  if (!contract || contract.status === "已退回" || !contract.milestones[index] || contract.milestones[index].done) return false;
  const milestones = contract.milestones.map((milestone, position) => (position === index ? { ...milestone, done: true, date: DEMO_TODAY } : milestone));
  const received = milestones.filter((milestone) => milestone.done).reduce((sum, milestone) => sum + milestone.amount, 0);
  commit({ contracts: state.contracts.map((item) => (item.id === contractId ? { ...item, milestones, received } : item)) });
  return true;
}

export function addActivity(customerId: string, detail: string): boolean {
  const text = detail.trim();
  if (!text || !findCustomer(state.customers, customerId)) return false;
  const activity: ActivityRecord = {
    id: uniqueId(`n-${Date.now().toString(36)}`, (id) => state.activities.some((item) => item.id === id)),
    customerId,
    who: SALES.lin,
    title: "添加跟进记录",
    detail: text,
    time: "刚刚",
    kind: "call",
  };
  commit({ activities: [activity, ...state.activities] });
  return true;
}

export function useTicketRecords() {
  return useSyncExternalStore(subscribe, () => state.tickets, () => serverSnapshot.tickets);
}

export function addTicket(ticket: Ticket) {
  if (!findCustomer(state.customers, ticket.customerId) || state.tickets.some(row => row.id === ticket.id)) return false;
  commit({ tickets: [ticket, ...state.tickets] });
  return true;
}

export function updateTicket(id: string, status: Ticket["status"], reply?: string) {
  const current = state.tickets.find(item => item.id === id);
  if (!current || (reply !== undefined && (!reply.trim() || !findCustomer(state.customers, current.customerId)))) return false;
  const next: TicketRecord = {
    ...current, status, overdue: status === "已关闭" ? false : current.overdue,
    replies: reply ? [...(current.replies ?? []), reply.trim()] : current.replies,
  };
  commit({ tickets: state.tickets.map(item => item.id === id ? next : item) });
  return true;
}
