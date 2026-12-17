// Pure draft <-> record conversion and validation for the CRM add/edit forms.
// No React here so the rules stay reusable and easy to unit test.
import {
  avatar,
  logo,
  type Customer,
  CUSTOMER_STATUSES,
  type Lead,
  LEAD_STATUSES,
  type Sale,
  SALE_STATUSES,
  SALE_PIPELINE,
} from "./_data";

/* ------------------------------------------------------------------ options */

export type Option = { value: string; label: string };
const toOptions = (values: readonly string[]): Option[] => values.map((value) => ({ value, label: value }));

// Every source used by the mock leads, plus the original form choices.
export const LEAD_SOURCES = ["Email", "Flyer", "Facebook", "Instagram", "Direct Message", "Website", "LinkedIn", "Referral", "Campaign"] as const;
// "Paypall" mirrors the mock data spelling so list/detail values round-trip.
export const SALE_PAYMENTS = ["Mastercard", "Visa", "Transfer", "Paypall"] as const;
export const SALE_STAGES = [...SALE_PIPELINE, "Lost"] as const;

export const customerStatusOptions = toOptions(CUSTOMER_STATUSES);
export const leadStatusOptions = toOptions(LEAD_STATUSES);
export const saleStatusOptions = toOptions(SALE_STATUSES);
export const leadSourceOptions = toOptions(LEAD_SOURCES);
export const salePaymentOptions = toOptions(SALE_PAYMENTS);
export const saleStageOptions = toOptions(SALE_STAGES);

/** Keeps a stored value selectable even when it is not one of the preset options. */
export function optionsWithValue(options: Option[], value: string): Option[] {
  if (!value || options.some((option) => option.value === value)) return options;
  return [...options, { value, label: value }];
}

const isOneOf = <T extends string>(values: readonly T[], value: string): value is T => (values as readonly string[]).includes(value);

/* -------------------------------------------------------------- field rules */

export type FieldRule = (value: string) => string | null;

export const collapseSpaces = (value: string) => value.trim().replace(/\s+/g, " ");

const NAME_PATTERN = /^\p{L}[\p{L}\p{M}'’.\- ]*$/u;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
const PHONE_PATTERN = /^\+?[\d\s().-]+$/;
const AMOUNT_PATTERN = /^\$?((?:[1-9]\d{0,2}(?:,\d{3})+)|(?:0|[1-9]\d*))(?:\.(\d{1,2}))?$/;
const DATE_PATTERN = /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const MAX_AMOUNT_CENTS = 100_000_000_000; // $1,000,000,000.00 (exclusive)
const TEXT_MAX = 80;
const NOTES_MAX = 1000;

export const requiredText = (label: string, max = TEXT_MAX): FieldRule => (value) => {
  const text = collapseSpaces(value);
  if (!text) return `${label} is required.`;
  if (text.length > max) return `${label} must be ${max} characters or fewer.`;
  return null;
};

export const personName = (label: string): FieldRule => (value) => {
  const name = collapseSpaces(value);
  if (!name) return value.length > 0 ? `${label} cannot be only spaces.` : `${label} is required.`;
  if (name.length > TEXT_MAX) return `${label} must be ${TEXT_MAX} characters or fewer.`;
  if (!NAME_PATTERN.test(name)) return `${label} can only contain letters, spaces, apostrophes, hyphens and periods.`;
  return null;
};

export const emailRule: FieldRule = (value) => {
  const email = value.trim();
  if (!email) return "Email is required.";
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) return "Enter a valid email address, e.g. name@mail.com.";
  return null;
};

export const phoneRule: FieldRule = (value) => {
  const phone = collapseSpaces(value);
  if (!phone) return "Phone is required.";
  const digits = phone.replace(/\D/g, "").length;
  if (!PHONE_PATTERN.test(phone) || digits < 6 || digits > 15) return "Enter a valid phone number with 6 to 15 digits.";
  return null;
};

export const notesRule: FieldRule = (value) =>
  value.trim().length > NOTES_MAX ? `Notes must be ${NOTES_MAX} characters or fewer.` : null;

export const choiceRule = (label: string, allowed?: readonly string[]): FieldRule => (value) => {
  if (!value) return `Select a ${label.toLowerCase()}.`;
  if (allowed && !allowed.includes(value)) return `Select a valid ${label.toLowerCase()}.`;
  return null;
};

/** Parses "$12,500.00", "12500" or "12,500.5" into integer cents; null when malformed. */
export function parseAmountCents(value: string): number | null {
  const match = AMOUNT_PATTERN.exec(value.trim());
  if (!match) return null;
  const whole = match[1].replace(/,/g, "");
  if (whole.length > 12) return null;
  return Number(whole) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

export function formatAmount(cents: number): string {
  const whole = Math.floor(cents / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `$${whole}.${String(cents % 100).padStart(2, "0")}`;
}

export const amountRule: FieldRule = (value) => {
  if (!value.trim()) return "Amount is required.";
  const cents = parseAmountCents(value);
  if (cents === null) return "Enter an amount like $12,500.00.";
  if (cents <= 0) return "Amount must be greater than $0.00.";
  if (cents >= MAX_AMOUNT_CENTS) return "Amount must be less than $1,000,000,000.00.";
  return null;
};

/** Normalises "24 jan 2025" to "24 Jan 2025"; null when not a real calendar date. */
export function normalizeDisplayDate(value: string): string | null {
  const match = DATE_PATTERN.exec(value.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const monthIndex = MONTHS.findIndex((month) => month.toLowerCase() === match[2].toLowerCase());
  const year = Number(match[3]);
  if (monthIndex < 0 || year < 1900 || year > 2100) return null;
  const date = new Date(Date.UTC(year, monthIndex, day));
  if (date.getUTCDate() !== day || date.getUTCMonth() !== monthIndex) return null;
  return `${day} ${MONTHS[monthIndex]} ${year}`;
}

export const formatDisplayDate = (date: Date) => `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;

export const closeDateRule: FieldRule = (value) => {
  if (!value.trim()) return "Close date is required.";
  return normalizeDisplayDate(value) ? null : "Use a valid date like 24 Jan 2025.";
};

export type DraftRules<T> = { [K in keyof T]: FieldRule };

export function validateDraft<T extends Record<string, string>>(draft: T, rules: DraftRules<T>): Partial<Record<keyof T, string>> {
  const errors: Partial<Record<keyof T, string>> = {};
  for (const key of Object.keys(rules) as Array<keyof T>) {
    const error = rules[key](draft[key]);
    if (error) errors[key] = error;
  }
  return errors;
}

const isValid = <T extends Record<string, string>>(draft: T, rules: DraftRules<T>) => Object.keys(validateDraft(draft, rules)).length === 0;

/* ------------------------------------------------------------------ helpers */

/** Random, non user-derived id; safe to feed into third-party avatar placeholders. */
export function createRecordId(prefix: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  for (;;) {
    const bytes = new Uint8Array(5);
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") crypto.getRandomValues(bytes);
    else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
    const id = `${prefix}-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
    if (!used.has(id)) return id;
  }
}

// Fixed placeholder text: user-entered company names are never sent to the logo service.
const PLACEHOLDER_COMPANY_LOGO = logo("Co");

/** Sets optional text keys, removing them when blank so cleared notes do not linger. */
function withOptionalText<T extends Record<string, unknown>>(record: T, patch: Record<string, string>): T {
  const next: Record<string, unknown> = { ...record };
  for (const [key, value] of Object.entries(patch)) {
    if (value) next[key] = value;
    else delete next[key];
  }
  return next as T;
}

/* ---------------------------------------------------------------- customers */

export type CustomerDraft = { name: string; email: string; phone: string; company: string; location: string; status: string; notes: string };

export const emptyCustomerDraft: CustomerDraft = { name: "", email: "", phone: "", company: "", location: "", status: "", notes: "" };
export const previewCustomerDraft: CustomerDraft = {
  name: "John Bushmill",
  email: "johnb@mail.com",
  phone: "078 5054 8877",
  company: "Oksy.co",
  location: "CA, USA",
  status: "Paid",
  notes: "High-value customer with renewal opportunity next quarter.",
};

export const customerRules: DraftRules<CustomerDraft> = {
  name: personName("Full name"),
  email: emailRule,
  phone: phoneRule,
  company: requiredText("Company"),
  location: requiredText("Location"),
  status: choiceRule("Status", CUSTOMER_STATUSES),
  notes: notesRule,
};

export const customerToDraft = (record: Customer): CustomerDraft => ({
  name: record.name,
  email: record.email,
  phone: record.phone,
  company: record.company,
  location: record.location,
  status: record.status,
  notes: record.notes ?? "",
});

/** Returns null when the draft is invalid. Edits keep every field the form does not own. */
export function buildCustomer(draft: CustomerDraft, base: Customer | undefined, newId: string): Customer | null {
  if (!isValid(draft, customerRules) || !isOneOf(CUSTOMER_STATUSES, draft.status)) return null;
  const company = collapseSpaces(draft.company);
  const seed: Customer = base ?? {
    id: newId,
    name: "",
    email: "",
    avatar: avatar(newId),
    phone: "",
    company: "",
    companyLogo: PLACEHOLDER_COMPANY_LOGO,
    location: "",
    spent: formatAmount(0),
    status: draft.status,
  };
  return withOptionalText(
    {
      ...seed,
      name: collapseSpaces(draft.name),
      email: draft.email.trim(),
      phone: collapseSpaces(draft.phone),
      company,
      companyLogo: base && base.company === company ? base.companyLogo : PLACEHOLDER_COMPANY_LOGO,
      location: collapseSpaces(draft.location),
      status: draft.status,
    },
    { notes: draft.notes.trim() },
  );
}

/* -------------------------------------------------------------------- leads */

export type LeadDraft = { name: string; email: string; phone: string; company: string; source: string; status: string; notes: string };

export const emptyLeadDraft: LeadDraft = { name: "", email: "", phone: "", company: "", source: "", status: "", notes: "" };
export const previewLeadDraft: LeadDraft = {
  name: "Lisa Greg",
  email: "lisagreg@mail.com",
  phone: "+1 987 555 909",
  company: "Shieldfy",
  source: "Website",
  status: "New",
  notes: "Requested a CRM walkthrough and asked for pricing by team size.",
};

export const leadRules: DraftRules<LeadDraft> = {
  name: personName("Full name"),
  email: emailRule,
  phone: phoneRule,
  company: requiredText("Company"),
  source: choiceRule("Source"),
  status: choiceRule("Status", LEAD_STATUSES),
  notes: notesRule,
};

export const leadToDraft = (record: Lead): LeadDraft => ({
  name: record.name,
  email: record.email,
  phone: record.phone,
  company: record.company,
  source: record.source,
  status: record.status,
  notes: record.notes ?? "",
});

export function buildLead(draft: LeadDraft, base: Lead | undefined, newId: string, today = new Date()): Lead | null {
  if (!isValid(draft, leadRules) || !isOneOf(LEAD_STATUSES, draft.status)) return null;
  const seed: Lead = base ?? {
    id: newId,
    name: "",
    email: "",
    avatar: avatar(newId),
    phone: "",
    company: "",
    source: "",
    added: formatDisplayDate(today),
    status: draft.status,
  };
  return withOptionalText(
    {
      ...seed,
      name: collapseSpaces(draft.name),
      email: draft.email.trim(),
      phone: collapseSpaces(draft.phone),
      company: collapseSpaces(draft.company),
      source: draft.source,
      status: draft.status,
    },
    { notes: draft.notes.trim() },
  );
}

/* -------------------------------------------------------------------- sales */

export type SaleDraft = {
  customer: string;
  product: string;
  amount: string;
  closeDate: string;
  owner: string;
  payment: string;
  stage: string;
  status: string;
  notes: string;
};

export const emptySaleDraft: SaleDraft = { customer: "", product: "", amount: "", closeDate: "", owner: "", payment: "", stage: "", status: "", notes: "" };
export const previewSaleDraft: SaleDraft = {
  customer: "John Bushmill",
  product: "AideUI Enterprise",
  amount: "$12,500.00",
  closeDate: "24 Jan 2025",
  owner: "Jay Parker",
  payment: "Transfer",
  stage: "Negotiation",
  status: "Pending",
  notes: "Enterprise rollout with CRM and finance modules. Procurement review is the next blocker.",
};

export const saleRules: DraftRules<SaleDraft> = {
  customer: personName("Customer"),
  product: requiredText("Product"),
  amount: amountRule,
  closeDate: closeDateRule,
  owner: personName("Owner"),
  payment: choiceRule("Payment"),
  stage: () => null, // optional; independent from status
  status: choiceRule("Status", SALE_STATUSES),
  notes: notesRule,
};

export const saleToDraft = (record: Sale): SaleDraft => ({
  customer: record.customer || record.client,
  product: record.product || record.transaction,
  amount: record.amount || record.total,
  closeDate: record.closeDate,
  owner: record.owner,
  payment: record.payment,
  stage: record.stage ?? "",
  status: record.status,
  notes: record.notes ?? "",
});

/** Keeps list (client/transaction/total) and detail (customer/product/amount) fields in sync. */
export function buildSale(draft: SaleDraft, base: Sale | undefined, newId: string): Sale | null {
  const cents = parseAmountCents(draft.amount);
  const closeDate = normalizeDisplayDate(draft.closeDate);
  if (!isValid(draft, saleRules) || !isOneOf(SALE_STATUSES, draft.status) || cents === null || !closeDate) return null;
  const customer = collapseSpaces(draft.customer);
  const product = collapseSpaces(draft.product);
  const amount = formatAmount(cents);
  const seed: Sale = base ?? {
    id: newId,
    transaction: "",
    invoiceId: `INV-${newId.split("-").pop()?.toUpperCase()}`,
    total: "",
    client: "",
    clientCompany: "Company",
    clientAvatar: avatar(newId),
    payment: "",
    customer: "",
    product: "",
    amount: "",
    closeDate: "",
    owner: "",
    status: draft.status,
  };
  return withOptionalText(
    {
      ...seed,
      client: customer,
      customer,
      transaction: product,
      product,
      total: amount,
      amount,
      closeDate,
      owner: collapseSpaces(draft.owner),
      payment: draft.payment,
      status: draft.status,
    },
    { stage: draft.stage, notes: draft.notes.trim() },
  );
}
