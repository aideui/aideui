"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { PagedDataTable } from "../../../_shared/paged-data-table";

import { WalletProgressPanel } from "@/blocks/goal-progress-list/goal-progress-list";

import { AppLayout, DivergingBarChart, Panel } from "@aideui/core";
import { KpiMetrics, FinanceMetricCard } from "@/blocks/kpi-metrics/kpi-metrics";
import { TrendChart } from "@/blocks/trend-chart/trend-chart";
import { RecentRecords } from "@/blocks/recent-records/recent-records";
import { CardCarousel } from "@/blocks/card-carousel/card-carousel";
import { DashboardHeader } from "@/app/templates/_shared/dashboard-header";

import {
  WidgetBoldDuotone,
  ChartBoldDuotone,
  TransferHorizontalBoldDuotone,
  WalletBoldDuotone,
  CardBoldDuotone,
  CardSendBoldDuotone,
  BillListBoldDuotone,
  CalendarMinimalisticLinear,
  AltArrowRightLinear,
  ArrowRightUpLinear,
  ArrowRightDownLinear,
  FilterLinear,
} from "@aideui/core/icons";
import {
  Button,
  DashedHalfDonutChart,
  CellImageText,
  CellTextSubtitle,
  CellText,
  StatusBadge,
  KebabMenu,
  PlusIcon,
} from "@aideui/core";
import type {
  AppLayoutMenuItem,
  ColumnDef,
  StatusBadgeColor,
} from "@aideui/core";
import { mainProfile, transactions, upsideDownBarData, type TransactionRow } from "../_shared";
import { RecordDetailsModal } from "../_shared/record-details-modal";
import { SampleDataNote } from "../_shared/sample-data-note";

const menuItems: AppLayoutMenuItem[] = [
  { icon: <WidgetBoldDuotone size={20} />, label: "Overview", href: "/templates/dashboards/finance-2" },
  { icon: <ChartBoldDuotone size={20} />, label: "Wealth", href: "/templates/finance-template/wealth" },
  { icon: <TransferHorizontalBoldDuotone size={20} />, label: "Transactions", href: "/templates/finance-template/transactions" },
  { icon: <WalletBoldDuotone size={20} />, label: "Wallet", href: "/templates/finance-template/wallets" },
  { icon: <CardBoldDuotone size={20} />, label: "Card", href: "/templates/finance-template/cards" },
  { icon: <CardSendBoldDuotone size={20} />, label: "Invoice", href: "/templates/finance-template/invoices" },
  { icon: <BillListBoldDuotone size={20} />, label: "Reports", href: "/templates/business/reports" },
];

const statusColorMap: Record<TransactionRow["status"], StatusBadgeColor> = {
  Pending: "yellow",
  Success: "green",
  Canceled: "red",
};

const statusFilters = ["All", "Pending", "Success", "Canceled"] as const;
type StatusFilter = (typeof statusFilters)[number];
const nextStatusFilter = (current: StatusFilter) => statusFilters[(statusFilters.indexOf(current) + 1) % statusFilters.length];
const filterTransactions = (status: StatusFilter) => (status === "All" ? transactions : transactions.filter((transaction) => transaction.status === status));

function createTransactionColumns(onView: (transaction: TransactionRow) => void): ColumnDef<TransactionRow>[] {
  return [
  {
    key: "name",
    header: "Name/Business",
    sortable: true,
    flex: true,
    render: (row) => <CellImageText src={row.iconUrl} title={row.name} subtitle={row.category} />,
  },
  {
    key: "amount",
    header: "Amount",
    width: "w-[140px]",
    render: (row) => <CellText>{row.amount}</CellText>,
  },
  {
    key: "date",
    header: "Date & Time",
    sortable: true,
    width: "w-[170px]",
    render: (row) => <CellTextSubtitle title={row.date} subtitle={row.time ?? ""} />,
  },
  {
    key: "status",
    header: "Status",
    width: "w-[120px]",
    render: (row) => <StatusBadge label={row.status} color={statusColorMap[row.status]} />,
  },
  {
    key: "actions",
    header: "",
    width: "w-[60px]",
    render: (row) => <KebabMenu items={[{ label: "View", onSelect: () => onView(row) }]} />,
  },
  ];
}

function RecentTransactions() {
  const router = useRouter();
  const [viewingId, setViewingId] = useState<string>();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const transactionColumns = createTransactionColumns((transaction) => setViewingId(transaction.id));
  const viewing = transactions.find((transaction) => transaction.id === viewingId);

  return (
    <RecentRecords >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-sm font-medium text-fg-black">Transaction</h3>
          <p className="text-sm text-fg-grey-500">Recent transactions</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-fg-grey-100 px-3 py-1 text-xs text-fg-grey-700"><CalendarMinimalisticLinear size={14} />29 Oct – 12 Dec 2023</span>
          <Button color="grey" variant="tertiary" size="sm" iconLeft={<FilterLinear size={14} />} className="rounded-full text-fg-grey-700" aria-label={`Filter transactions by status, current: ${statusFilter}`} onClick={() => setStatusFilter(nextStatusFilter(statusFilter))}>{statusFilter === "All" ? "Filters" : `Filters: ${statusFilter}`}</Button>
          <Button color="black" size="sm" iconRight={<AltArrowRightLinear size={14} />} className="rounded-full" onClick={() => router.push("/templates/finance-template/transactions")}>See More</Button>
        </div>
      </div>
      <PagedDataTable<TransactionRow>
        columns={transactionColumns}
        rows={filterTransactions(statusFilter)}
        emptyState="No transactions match this status."
      />
      <RecordDetailsModal
        open={Boolean(viewing)}
        onClose={() => setViewingId(undefined)}
        title={viewing ? `Transaction ${viewing.name}` : "Transaction"}
        details={viewing ? [
          { label: "Name/Business", value: viewing.name },
          { label: "Category", value: viewing.category },
          { label: "Amount", value: viewing.amount },
          { label: "Date", value: viewing.date },
          { label: "Time", value: viewing.time ?? "—" },
          { label: "Status", value: <StatusBadge label={viewing.status} color={statusColorMap[viewing.status]} /> },
        ] : []}
      />
    </RecentRecords>
  );
}

function AllExpensesPanel() {
  return (
    <Panel className="min-h-[420px]">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-sm font-medium leading-5 text-fg-black">All Expenses</h3>
          <p className="mt-1 text-xs font-medium text-fg-grey-700">Based on categories</p>
        </div>
      </div>
      <DashedHalfDonutChart
        segments={[
          { value: 40, color: "var(--fg-violet-500)" },
          { value: 20, color: "var(--fg-yellow-500)" },
          { value: 15, color: "var(--fg-green-500)" },
          { value: 8, color: "var(--fg-red-500)" },
          { value: 6, color: "var(--fg-cyan-500)" },
        ]}
        centerValue="75%"
        trend="10%"
        trendDirection="up"
        subtitle="+$181 today"
      />
      <div className="flex flex-col gap-3 pt-1">
        {[
          { label: "Housing", value: "$5,731", color: "var(--fg-violet-500)", subtitle: "Apartment, Electricity, etc", delta: "2.5%" },
          { label: "Food", value: "$4,245", color: "var(--fg-yellow-500)", subtitle: "Milk, Coffee, Sereal, etc" },
          { label: "Transportation", value: "$3,150", color: "var(--fg-green-500)", subtitle: "Gas, Taxi, Service", delta: "5%" },
        ].map((row) => (
          <div key={row.label} className="flex items-center gap-3">
            <div className="size-10 rounded-full flex items-center justify-center" style={{ backgroundColor: `${row.color}14` }}>
              <WalletBoldDuotone size={18} color={row.color} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-fg-black">{row.label}</div>
              <div className="mt-1 text-xs text-fg-grey-700 truncate">{row.subtitle}</div>
            </div>
            <div className="text-right">
              <div className="text-sm font-medium text-fg-black">{row.value}</div>
              {row.delta && (
                <div className="mt-1 flex items-center justify-end gap-1 text-sm font-medium text-fg-green">
                  {row.delta}
                  <span className="inline-block size-0 border-x-[4px] border-b-[6px] border-x-transparent border-b-fg-green" />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export default function Finance2Page() {
  const router = useRouter();
  return (
    <AppLayout
      notifications={99}
      messages={99}
      mode="light"
      accent="black"
      profilePosition="topbar"
      menuItems={menuItems}
      profile={mainProfile}
      pageTitle="Dashboard"
    >
      <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <SampleDataNote />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4">
          <Panel gap="none" className="min-h-[380px]">
            <DashboardHeader className="flex items-start justify-between">
              <div>
                <h3 className="wrap-anywhere text-sm font-medium leading-5 text-fg-black">Card</h3>
                <p className="mt-1 text-xs font-medium text-fg-grey-700">All Your Cards</p>
              </div>
            </DashboardHeader>
            <CardCarousel size="default" cards={[
              { id: "primary", cardNumber: "9090", holderName: "John Doe Hoegan", expiry: "07/25", theme: "purple", variant: "gradient" },
              { id: "next", cardNumber: "9090", holderName: "John Doe Hoegan", expiry: "07/25", theme: "blue", variant: "flat" },
              { id: "previous", cardNumber: "9090", holderName: "John Doe Hoegan", expiry: "07/25", theme: "yellow", variant: "flat" },
            ]} />
            <Button color="grey" variant="tertiary" iconLeft={<PlusIcon size={16} />} className="h-10 w-full rounded-full text-sm font-medium" onClick={() => router.push("/templates/finance-template/cards?dialog=card-add-card")}>Add New Card</Button>
          </Panel>

          <WalletProgressPanel />
          <AllExpensesPanel />
        </div>

        <div className="flex flex-col gap-4 lg:col-span-2">
          <KpiMetrics className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <FinanceMetricCard title="Income" value="$35,500" color="purple" direction="up" />
            <FinanceMetricCard title="Expenses" value="$14,000" color="red" direction="down" />
          </KpiMetrics>

          <TrendChart className="min-h-[460px]">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-medium leading-5 text-fg-black">Statistic</h3>
                <p className="mt-1 text-xs font-medium text-fg-grey-700">Income and Expenses</p>
              </div>
              <span className="rounded-full bg-fg-grey-100 px-4 py-2 text-xs text-fg-grey-700">Monthly sample</span>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-full bg-fg-violet-100 flex items-center justify-center text-fg-violet">
                  <ArrowRightUpLinear size={18} />
                </div>
                <div>
                  <div className="text-sm text-fg-grey-500">Income</div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-semibold text-fg-black">$12,201</span>
                    <span className="text-xs font-medium text-fg-green">10%</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-full bg-fg-red-100 flex items-center justify-center text-fg-red">
                  <ArrowRightDownLinear size={18} />
                </div>
                <div>
                  <div className="text-sm text-fg-grey-500">Expenses</div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-semibold text-fg-black">$10,120</span>
                    <span className="text-xs font-medium text-fg-red">10%</span>
                  </div>
                </div>
              </div>
            </div>
            <DivergingBarChart
              data={upsideDownBarData}
              activeIndex={5}
              tooltipUpperValue="$680"
              tooltipLowerValue="$280"
              upperColor="bg-fg-violet"
              lowerColor="bg-fg-red"
              heightClass="h-56"
            />
          </TrendChart>

          <RecentTransactions />
        </div>

      </div>
      </div>
    </AppLayout>
  );
}
