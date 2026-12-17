export type FinanceStatus = "Paid" | "Pending" | "Overdue" | "Draft";
export type TransactionStatus = "Success" | "Pending" | "Canceled";

export const avatar = (key: string) => `https://i.pravatar.cc/150?u=finance-template-${key}`;
const protaskCrmAsset = (name: string) => `/images/protask/crm/${name}`;

export const mainProfile = {
  avatar: protaskCrmAsset("john-hoegan-avatar.png"),
  name: "John Doe Hoegan",
  role: "Manager",
};

export const teamMeta = {
  teamName: "Sugab's Team",
  teamAvatar: protaskCrmAsset("team-avatar.png"),
  teamMemberCount: 24,
};

export type Invoice = {
  id: string;
  invoiceNumber: string;
  billTo: string;
  email: string;
  avatar: string;
  amount: string;
  invoiceDate: string;
  dueDate: string;
  status: FinanceStatus;
};

export type Wallet = {
  id: string;
  name: string;
  date: string;
  balance: string;
  target: string;
  dueDate: string;
  created: string;
  progress: number;
  color: "purple" | "green" | "blue" | "yellow" | "red" | "cyan";
};

export type FinanceCard = {
  id: string;
  name: string;
  type: string;
  last4: string;
  balance: string;
  limit: string;
  status: "Active" | "Frozen";
  theme: "purple" | "blue" | "yellow" | "dark";
};

export type Transaction = {
  id: string;
  name: string;
  business: string;
  category: string;
  iconUrl: string;
  amount: string;
  date: string;
  time: string;
  status: TransactionStatus;
};

export type InvoiceCustomer = {
  id: string;
  name: string;
  email: string;
  avatar: string;
};

export type InvoiceLineItem = {
  id: string;
  description: string;
  unitPriceCents: number;
  quantity: number;
};

/** Canonical invoice record. Dates are ISO `YYYY-MM-DD`; money is integer cents; totals are always derived. */
export type InvoiceRecord = {
  id: string;
  invoiceNumber: string;
  customerId: string;
  invoiceDate: string;
  dueDate: string;
  status: FinanceStatus;
  taxRateBasisPoints: number;
  discountCents: number;
  lineItems: InvoiceLineItem[];
};

export type InvoiceTotals = {
  subtotalCents: number;
  taxCents: number;
  discountCents: number;
  totalCents: number;
};

export const invoiceCustomers: InvoiceCustomer[] = [
  { id: "lisa", name: "Lisa Greg", email: "lisagreg@mail.com", avatar: avatar("lisa") },
  { id: "karim", name: "Mohammad Karim", email: "moh_karim@mail.com", avatar: avatar("karim") },
  { id: "john", name: "John Bushmill", email: "joshbill@mail.com", avatar: avatar("john") },
  { id: "adam", name: "Josh Adam", email: "josh_adam@mail.com", avatar: avatar("adam") },
  { id: "linda", name: "Linda Blair", email: "linda_blair@mail.com", avatar: avatar("linda") },
  { id: "laura", name: "Laura Prichet", email: "laurap@mail.com", avatar: avatar("laura") },
  { id: "sin", name: "Sin Tae", email: "sintae@mail.com", avatar: avatar("sin") },
  { id: "david", name: "David Holland", email: "davidholland@mail.com", avatar: avatar("david") },
  { id: "bryan", name: "Bryan Adam", email: "bryanadam@mail.com", avatar: avatar("bryan") },
  { id: "tracy", name: "Tracy Williams", email: "tracyw@mail.com", avatar: avatar("tracy") },
];

const line = (id: string, description: string, unitPriceCents: number, quantity: number): InvoiceLineItem => ({ id, description, unitPriceCents, quantity });

export const seedInvoiceRecords: InvoiceRecord[] = [
  { id: "inv302012-lisa-greg", invoiceNumber: "INV302012", customerId: "lisa", invoiceDate: "2023-12-12", dueDate: "2023-12-14", status: "Draft", taxRateBasisPoints: 1000, discountCents: 1000, lineItems: [line("lisa-1", "Brand discovery workshop", 60000, 1), line("lisa-2", "Landing page design", 50000, 1)] },
  { id: "inv302012-mohammad-karim", invoiceNumber: "INV302012", customerId: "karim", invoiceDate: "2023-12-10", dueDate: "2023-12-12", status: "Pending", taxRateBasisPoints: 1000, discountCents: 100, lineItems: [line("karim-1", "Monthly bookkeeping", 8000, 1), line("karim-2", "Receipt digitization", 100, 30)] },
  { id: "inv302012-john-bushmill", invoiceNumber: "INV302012", customerId: "john", invoiceDate: "2023-12-05", dueDate: "2023-12-08", status: "Paid", taxRateBasisPoints: 0, discountCents: 0, lineItems: [line("john-1", "Annual audit preparation", 200000, 1), line("john-2", "Tax advisory session (hours)", 25000, 2)] },
  { id: "inv302012-josh-adam", invoiceNumber: "INV302012", customerId: "adam", invoiceDate: "2023-10-29", dueDate: "2023-10-31", status: "Pending", taxRateBasisPoints: 0, discountCents: 0, lineItems: [line("adam-1", "Logo revision round", 5000, 3)] },
  { id: "inv302012-linda-blair", invoiceNumber: "INV302012", customerId: "linda", invoiceDate: "2023-10-15", dueDate: "2023-10-17", status: "Overdue", taxRateBasisPoints: 1000, discountCents: 0, lineItems: [line("linda-1", "Licensed stock photo", 2000, 4)] },
  { id: "inv302012-laura-prichet", invoiceNumber: "INV302012", customerId: "laura", invoiceDate: "2023-09-30", dueDate: "2023-09-30", status: "Paid", taxRateBasisPoints: 1000, discountCents: 2000, lineItems: [line("laura-1", "UX research sprint", 120000, 1), line("laura-2", "Interactive prototype (hours)", 5000, 40)] },
  { id: "inv302012-sin-tae", invoiceNumber: "INV302012", customerId: "sin", invoiceDate: "2023-09-01", dueDate: "2023-09-03", status: "Draft", taxRateBasisPoints: 1000, discountCents: 7500, lineItems: [line("sin-1", "Platform development sprint", 1500000, 3), line("sin-2", "Cloud infrastructure setup", 75000, 1)] },
  { id: "inv302012-david-holland", invoiceNumber: "INV302012", customerId: "david", invoiceDate: "2023-08-24", dueDate: "2023-08-27", status: "Paid", taxRateBasisPoints: 1000, discountCents: 80000, lineItems: [line("david-1", "Mobile app milestone", 800000, 1), line("david-2", "QA testing (hours)", 5000, 40)] },
  { id: "inv302012-bryan-adam", invoiceNumber: "INV302012", customerId: "bryan", invoiceDate: "2023-08-02", dueDate: "2023-08-05", status: "Paid", taxRateBasisPoints: 0, discountCents: 0, lineItems: [line("bryan-1", "Domain renewal", 2000, 1), line("bryan-2", "Managed hosting (months)", 2000, 4)] },
  { id: "inv302012-tracy-williams", invoiceNumber: "INV302012", customerId: "tracy", invoiceDate: "2023-06-19", dueDate: "2023-06-21", status: "Paid", taxRateBasisPoints: 0, discountCents: 0, lineItems: [line("tracy-1", "Strategy consultation", 12500, 1), line("tracy-2", "Follow-up recommendations report", 5000, 1)] },
];

export function invoiceCustomerById(customerId: string): InvoiceCustomer | undefined {
  return invoiceCustomers.find((customer) => customer.id === customerId);
}

export function computeInvoiceTotals(record: Pick<InvoiceRecord, "lineItems" | "taxRateBasisPoints" | "discountCents">): InvoiceTotals {
  const safe = (value: number) => {
    if (!Number.isSafeInteger(value)) throw new RangeError("Invoice amount is not a safe integer number of cents");
    return value;
  };
  const subtotalCents = record.lineItems.reduce((sum, item) => safe(sum + safe(safe(item.unitPriceCents) * safe(item.quantity))), 0);
  const taxCents = safe(Math.round((safe(subtotalCents * safe(record.taxRateBasisPoints)) / 10000)));
  const discountCents = safe(record.discountCents);
  return { subtotalCents, taxCents, discountCents, totalCents: safe(subtotalCents + taxCents - discountCents) };
}

export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const absolute = Math.abs(cents);
  const dollars = Math.floor(absolute / 100).toLocaleString("en-US");
  return `${sign}$${dollars}.${String(absolute % 100).padStart(2, "0")}`;
}

/** Parses "1,234.5" / "$12" into integer cents; returns null unless a non-negative amount with valid thousands grouping, at most 2 decimals and a safe-integer cent value. */
export function parseCents(input: string): number | null {
  const match = /^\$?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  const cents = Number(match[1].replace(/,/g, "")) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.getUTCFullYear() === Number(match[1]) && date.getUTCMonth() === Number(match[2]) - 1 && date.getUTCDate() === Number(match[3]);
}

export function formatInvoiceDate(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate;
  const [year, month, day] = isoDate.split("-");
  return `${day} ${MONTHS[Number(month) - 1]} ${year}`;
}

export function invoiceTermDays(record: Pick<InvoiceRecord, "invoiceDate" | "dueDate">): number {
  return Math.round((Date.parse(`${record.dueDate}T00:00:00Z`) - Date.parse(`${record.invoiceDate}T00:00:00Z`)) / 86_400_000);
}

export function toInvoiceRow(record: InvoiceRecord): Invoice {
  const customer = invoiceCustomerById(record.customerId);
  return {
    id: record.id,
    invoiceNumber: record.invoiceNumber,
    billTo: customer?.name ?? "Unknown customer",
    email: customer?.email ?? "",
    avatar: customer?.avatar ?? "",
    amount: formatCents(computeInvoiceTotals(record).totalCents),
    invoiceDate: formatInvoiceDate(record.invoiceDate),
    dueDate: formatInvoiceDate(record.dueDate),
    status: record.status,
  };
}

/** Seed list rows, derived from the canonical records. Live pages read the session store in `invoices/_invoice-store.ts`. */
export const invoices: Invoice[] = seedInvoiceRecords.map(toInvoiceRow);

const walletGoals: Omit<Wallet, "balance">[] = [
  { id: "holiday", name: "Holiday", date: "12 December 2025", target: "$1,200.00", dueDate: "12 Dec 2023", created: "12 Dec 2022", progress: 65, color: "blue" },
  { id: "laptop", name: "New Laptop", date: "10 December 2025", target: "$120.00", dueDate: "10 Dec 2023", created: "10 Dec 2022", progress: 45, color: "purple" },
  { id: "renovation", name: "Home Renovation", date: "05 December 2025", target: "$2,500.00", dueDate: "05 Dec 2023", created: "05 Dec 2022", progress: 100, color: "green" },
  { id: "phone", name: "New Phone", date: "29 October 2025", target: "$150.00", dueDate: "29 Oct 2023", created: "29 Oct 2022", progress: 25, color: "red" },
  { id: "earphone", name: "New Earphone", date: "15 October 2025", target: "$88.00", dueDate: "15 Oct 2023", created: "15 Oct 2022", progress: 85, color: "cyan" },
  { id: "emergency", name: "Emergency Funds", date: "12 December 2025", target: "$3,500.00", dueDate: "12 Dec 2023", created: "12 Dec 2022", progress: 55, color: "yellow" },
  { id: "retirement", name: "Retirement Funds", date: "10 December 2025", target: "$50,250.00", dueDate: "10 Dec 2023", created: "10 Dec 2022", progress: 70, color: "blue" },
  { id: "college", name: "College Funds", date: "05 December 2025", target: "$10,200.00", dueDate: "05 Dec 2023", created: "05 Dec 2022", progress: 40, color: "purple" },
  { id: "keyboard", name: "New Keyboard", date: "29 October 2025", target: "$100.00", dueDate: "29 Oct 2023", created: "29 Oct 2022", progress: 100, color: "green" },
  { id: "tablet", name: "New Tablet", date: "15 October 2025", target: "$175.00", dueDate: "15 Oct 2023", created: "15 Oct 2021", progress: 60, color: "red" },
];

export function walletBalance(target: string, progress: number) {
  const amount = Number(target.replace(/[$,]/g, ""));
  return "$" + (amount * progress / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export const wallets: Wallet[] = walletGoals.map(goal => ({
  ...goal, balance: walletBalance(goal.target, goal.progress),
}));

export const cards: FinanceCard[] = [
  { id: "main", name: "Jay Hadgunson", type: "Visa Platinum", last4: "9090", balance: "$8,245.00", limit: "$15,000", status: "Active", theme: "purple" },
  { id: "travel", name: "Jay Hadgunson", type: "Mastercard", last4: "5521", balance: "$2,120.00", limit: "$8,000", status: "Active", theme: "blue" },
  { id: "ops", name: "Jay Hadgunson", type: "Business Debit", last4: "3328", balance: "$920.00", limit: "$5,000", status: "Frozen", theme: "yellow" },
];

export const transactions: Transaction[] = [
  { id: "TRX-49082", name: "Renting Bill", business: "House", category: "Housing", iconUrl: avatar("house"), amount: "-$400.00", date: "12 Dec 2023", time: "03:00 PM", status: "Pending" },
  { id: "TRX-49083", name: "Restaurant Bill", business: "Restaurant", category: "Food", iconUrl: avatar("restaurant"), amount: "-$20.00", date: "10 Dec 2023", time: "03:00 PM", status: "Pending" },
  { id: "TRX-49084", name: "Money Received", business: "Business", category: "Received", iconUrl: avatar("business"), amount: "+$1,400.00", date: "05 Dec 2023", time: "03:00 PM", status: "Success" },
  { id: "TRX-49085", name: "Uber", business: "Transport", category: "Transportation", iconUrl: avatar("transport"), amount: "-$15.00", date: "29 Oct 2023", time: "03:00 PM", status: "Canceled" },
  { id: "TRX-49086", name: "Money Sent", business: "Transfer", category: "Transfer", iconUrl: avatar("transfer-1"), amount: "-$220.25", date: "15 Oct 2023", time: "03:00 PM", status: "Success" },
  { id: "TRX-49087", name: "Top Up Wallet", business: "Wallet", category: "Savings", iconUrl: avatar("wallet"), amount: "+$475.00", date: "30 Sep 2023", time: "03:00 PM", status: "Canceled" },
  { id: "TRX-49088", name: "Money Sent", business: "Transfer", category: "Transfer", iconUrl: avatar("transfer-2"), amount: "-$115.55", date: "01 Sep 2023", time: "03:00 PM", status: "Success" },
  { id: "TRX-49089", name: "Purchasing", business: "Shop", category: "Shopping", iconUrl: avatar("shop-1"), amount: "-$98.02", date: "24 Aug 2023", time: "03:00 PM", status: "Success" },
  { id: "TRX-49090", name: "Money Received", business: "Business", category: "Business", iconUrl: avatar("business-2"), amount: "+$450.00", date: "02 Aug 2023", time: "03:00 PM", status: "Success" },
  { id: "TRX-49091", name: "Purchasing", business: "Shop", category: "Shopping", iconUrl: avatar("shop-2"), amount: "-$105.12", date: "19 Jun 2023", time: "03:00 PM", status: "Success" },
];
