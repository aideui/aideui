"use client";

import { useRouter } from "next/navigation";

import { PagedDataTable } from "../../../_shared/paged-data-table";

import { AppLayout, WalletGoalCard, DivergingBarChart, Panel } from "@aideui/core";
import { TrendChart } from "@/blocks/trend-chart/trend-chart";
import { RecentRecords } from "@/blocks/recent-records/recent-records";
import { RankingList } from "@/blocks/ranking-list/ranking-list";
import { DashboardHeader } from "@/app/templates/_shared/dashboard-header";

import { useState } from "react";
import {
  WidgetBoldDuotone,
  CardBoldDuotone,
  TransferHorizontalBoldDuotone,
  WalletBoldDuotone,
  CardSendBoldDuotone,
  BillListBoldDuotone,
  ChartBoldDuotone,
  ArrowRightUpLinear,
  ArrowRightDownLinear,
  CalendarMinimalisticLinear,
  FilterLinear,
  AltArrowRightLinear,
  RefreshLinear,
} from "@aideui/core/icons";
import {
  Button,
    ContactItem,
  CreditCard,
  BalanceCard,
  CurrencyConverter,
  MultilayerDonutChart,
  CellImageText,
  CellText,
  CellTextSubtitle,
  StatusBadge,
  KebabMenu,
  ListItem,
  PlusIcon,
} from "@aideui/core";
import type {
  AppLayoutMenuItem,
  ColumnDef,
  StatusBadgeColor,
} from "@aideui/core";
import { mainProfile, transactions, contacts, upsideDownBarData, type TransactionRow } from "../_shared";
import { RecordDetailsModal } from "../_shared/record-details-modal";
import { SampleDataNote } from "../_shared/sample-data-note";

const menuItems: AppLayoutMenuItem[] = [
  { icon: <WidgetBoldDuotone size={20} />, label: "Overview", href: "/templates/dashboards/finance-3" },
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

const statisticActiveIndex = 5;

const expenseRows = [
  { label: "Housing", value: "$5,500", color: "var(--fg-violet-500)", subtitle: "Apartment, Electricity, etc", delta: "2.5%", trend: "up" as const },
  { label: "Food", value: "$4,245", color: "var(--fg-yellow-500)", subtitle: "Milk, Coffee, Sereal, etc" },
  { label: "Transportation", value: "$8,147", color: "var(--fg-red-300)", subtitle: "Gas, Taxi, Service", delta: "10%", trend: "up" as const },
];

function SampleConversion() {
  const [eur, setEur] = useState("1,000");
  const [usd, setUsd] = useState("1,090.00");
  const [source, setSource] = useState<"EUR" | "USD">("EUR");
  const [invalid, setInvalid] = useState(false);
  const changeAmount = (currency: "EUR" | "USD", value: string) => {
    setSource(currency);
    setInvalid(false);
    setEur(currency === "EUR" ? value : "");
    setUsd(currency === "USD" ? value : "");
  };

  function convert() {
    const raw = (source === "EUR" ? eur : usd).trim();
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(raw)) {
      setInvalid(true);
      return;
    }
    const [whole, fraction = ""] = raw.replaceAll(",", "").split(".");
    const cents = Number(whole + fraction.padEnd(2, "0"));
    // Sample rate 109 USD cents per euro. Round once to the nearest target cent.
    const scaled = cents * (source === "EUR" ? 109 : 100);
    if (!Number.isSafeInteger(scaled)) {
      setInvalid(true);
      return;
    }
    const result = Math.round(scaled / (source === "EUR" ? 100 : 109));
    (source === "EUR" ? setUsd : setEur)((result / 100).toFixed(2));
  }

  return (
    <div>
      <CurrencyConverter
        title="Conversion"
        subtitle="Enter an amount in either currency"
        color="purple"
        fromValue={eur}
        fromCurrency="EUR"
        toValue={usd}
        toCurrency="USD"
        exchangeRateText="Sample rate · 1 EUR = 1.09 USD"
        onFromChange={value => changeAmount("EUR", value)}
        onToChange={value => changeAmount("USD", value)}
        onConvert={convert}
        convertLabel="Convert"
        convertIcon={<RefreshLinear size={16} />}
      />
      {invalid && <p role="alert" className="mt-2 text-sm text-fg-red">Enter a valid {source} amount with up to two decimal places.</p>}
    </div>
  );
}

export default function Finance3Page() {
  const router = useRouter();
  const [viewingTransactionId, setViewingTransactionId] = useState<string>();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");

  const transactionColumns: ColumnDef<TransactionRow>[] = [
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
      width: "w-[140px]",
      render: (row) => <StatusBadge label={row.status} color={statusColorMap[row.status]} />,
    },
    {
      key: "actions",
      header: "",
      width: "w-[60px]",
      render: (row) => (
        <KebabMenu items={[{ label: "View detail", onSelect: () => setViewingTransactionId(row.id) }]} />
      ),
    },
  ];
  const viewingTransaction = transactions.find((transaction) => transaction.id === viewingTransactionId);

  return (
    <AppLayout
      notifications={99}
      messages={99}
      mode="light"
      accent="purple"
      profilePosition="sidebar"
      showKebab={false}
      showDatePicker={false}
      menuItems={menuItems}
      profile={mainProfile}
      pageTitle="Dashboard"
    >
      <div className="flex flex-col gap-5">
        <div className="flex justify-end">
          <SampleDataNote />
        </div>

        {/* Main grid: 4 columns */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Left column (col-span-1) */}
          <div className="lg:col-span-1 flex flex-col gap-4">
            {/* Total Balance */}
            <BalanceCard
              title="Total Balance"
              balance="$21,500"
              trend="10%"
              trendDirection="up"
              subtitle="+$150 today"
              cardNumber="*9821"
              balanceHidden={false}
              onTransfer={() => router.push("/templates/finance-template/transactions?dialog=add-payment")}
              onRequest={() => router.push("/templates/finance-template/invoices/new")}
              density="compact" className="!w-full"
            />

            {/* Credit cards */}
            <RankingList
              density="compact"
              title="Credit"
              subtitle="All Your Cards"
              items={
                <div className="flex flex-col gap-3">
                  <CreditCard cardNumber="9090" holderName="John Doe Hoegan" expiry="07/25" theme="purple" variant="gradient" className="!w-full" />
                  <CreditCard cardNumber="9090" holderName="John Doe Hoegan" expiry="07/25" theme="dark" variant="flat" className="!w-full" />
                  <Button color="grey" variant="tertiary" iconLeft={<PlusIcon size={16} />} className="w-full rounded-full" onClick={() => router.push("/templates/finance-template/cards?dialog=card-add-card")}>Add New Card</Button>
                </div>
              }
            />

            {/* Wallet */}
            <RankingList
              density="compact"
              title="Wallet"
              subtitle="Your Savings Progress"
              items={
                <div className="flex flex-col gap-3">
                  <WalletGoalCard title="New Laptop" date="08 August 2024" amount="$1,000" progress={50} progressColor="purple" />
                  <WalletGoalCard title="Holiday" date="12 December 2024" amount="$1,600" progress={100} progressColor="green" />
                </div>
              }
            />

            {/* Conversion */}
            <SampleConversion />
          </div>

          {/* Right wide region (col-span-3) */}
          <div className="lg:col-span-3 flex flex-col gap-4">
            {/* Statistic full-width */}
            <TrendChart >
              <DashboardHeader className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-medium text-fg-black">Statistic</h3>
                  <p className="text-sm text-fg-grey-500">Income and Expenses</p>
                </div>
                <span className="rounded-full bg-fg-grey-100 px-3 py-1 text-xs text-fg-grey-700">Monthly sample</span>
              </DashboardHeader>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-full bg-fg-violet-100 flex items-center justify-center text-fg-violet">
                    <ArrowRightUpLinear size={18} />
                  </div>
                  <div>
                    <div className="text-sm text-fg-grey-500">Income</div>
                    <div className="flex items-center gap-2">
                      <span className="text-xl font-semibold text-fg-black">$12,201</span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-fg-green">
                        10% <ArrowRightUpLinear size={12} />
                      </span>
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
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-fg-red">
                        10% <ArrowRightDownLinear size={12} />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <DivergingBarChart
                data={upsideDownBarData}
                activeIndex={statisticActiveIndex}
                tooltipUpperValue="$680"
                tooltipLowerValue="$280"
                upperColor="bg-fg-violet"
                lowerColor="bg-fg-red"
                heightClass="h-56"
              />
            </TrendChart>

            {/* Bottom: Transaction table (left) + Contact/Expenses (right) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Transaction (col-span-2) */}
              <RecentRecords className="lg:col-span-2">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-fg-black">Transaction</h3>
                    <p className="text-sm text-fg-grey-500">Recent transactions</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-fg-grey-100 px-3 py-1 text-xs text-fg-grey-700"><CalendarMinimalisticLinear size={14} />29 Oct – 12 Dec 2023</span>
                    <Button color="grey" variant="tertiary" size="sm" iconLeft={<FilterLinear size={14} />} className="rounded-full text-fg-grey-700" aria-label={`Filter transactions by status, current: ${statusFilter}`} onClick={() => setStatusFilter(nextStatusFilter(statusFilter))}>{statusFilter === "All" ? "Filters" : `Filters: ${statusFilter}`}</Button>
                    <Button color="purple" size="sm" iconRight={<AltArrowRightLinear size={14} />} className="rounded-full" onClick={() => router.push("/templates/finance-template/transactions")}>See More</Button>
                  </div>
                </div>
                <PagedDataTable<TransactionRow>
                  columns={transactionColumns}
                  rows={filterTransactions(statusFilter)}
                  emptyState="No transactions match this status."
                />
                <RecordDetailsModal
                  open={Boolean(viewingTransaction)}
                  onClose={() => setViewingTransactionId(undefined)}
                  title={viewingTransaction ? `Transaction ${viewingTransaction.name}` : "Transaction"}
                  details={viewingTransaction ? [
                    { label: "Name/Business", value: viewingTransaction.name },
                    { label: "Category", value: viewingTransaction.category },
                    { label: "Amount", value: viewingTransaction.amount },
                    { label: "Date", value: viewingTransaction.date },
                    { label: "Time", value: viewingTransaction.time ?? "—" },
                    { label: "Status", value: <StatusBadge label={viewingTransaction.status} color={statusColorMap[viewingTransaction.status]} /> },
                  ] : []}
                />
              </RecentRecords>

              {/* Right column: Contact + All Expenses */}
              <div className="lg:col-span-1 flex flex-col gap-4">
                <RankingList
                  density="compact"
                  title="Contact"
                  subtitle="Recent transactions"
                  items={
                    <div className="flex flex-col">
                      {contacts.slice(0, 8).map((c) => (
                        <ContactItem
                          key={c.id}
                          name={c.name}
                          message={c.bank}
                          avatar={c.avatar}
                          online={c.online}
                          color="purple"
                        />
                      ))}
                    </div>
                  }
                />

                {/* All Expenses */}
                <Panel gap="sm" >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-fg-black">All Expenses</h3>
                      <p className="text-sm text-fg-grey-500">Based on categories</p>
                    </div>
                  </div>
                  <MultilayerDonutChart
                    layers={[
                      { value: 80, color: "var(--fg-violet-500)" },
                      { value: 60, color: "var(--fg-blue-500)" },
                      { value: 50, color: "var(--fg-green-500)" },
                      { value: 35, color: "var(--fg-yellow-500)" },
                      { value: 20, color: "var(--fg-red-300)" },
                    ]}
                    centerValue="$75.5k"
                    trend="10%"
                    trendDirection="up"
                    subtitle="from last month"
                  />
                  <div className="flex flex-col gap-3 pt-2">
                    {expenseRows.map((e) => (
                      <ListItem
                        key={e.label}
                        lead={{ kind: "icon", icon: <WalletBoldDuotone size={16} />, color: "purple", variant: "light" }}
                        title={e.label}
                        subtitle={e.subtitle}
                        value={e.value}
                        trend={e.delta}
                        trendDirection={e.trend}
                      />
                    ))}
                  </div>
                </Panel>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
