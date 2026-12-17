"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useLocalList } from "../../../_shared/use-local-list";
import { Modal } from "../../../_shared/modal";

import { AppLayout, Panel } from "@aideui/core";
import { KpiMetrics } from "@/blocks/kpi-metrics/kpi-metrics";
import { TrendChart } from "@/blocks/trend-chart/trend-chart";
import { RecentRecords } from "@/blocks/recent-records/recent-records";
import { RegionDistribution } from "@/blocks/region-distribution/region-distribution";
import { RankingList } from "@/blocks/ranking-list/ranking-list";
import { DashboardHeader } from "@/app/templates/_shared/dashboard-header";

import {
  WidgetBoldDuotone,
  BoxBoldDuotone,
  BagBoldDuotone,
  UsersGroupTwoRoundedBoldDuotone,
  ShopBoldDuotone,
  FolderWithFilesBoldDuotone,
  MouseBoldDuotone,
  GameboyBoldDuotone,
  KeyboardBoldDuotone,
  AltArrowRightLinear,
  ArrowRightUpLinear,
} from "@aideui/core/icons";
import {
  Button,
  ProgressStatCard,
  LineChartStatCard,
  BarChartStatCard,
  SmoothLineChart,
  BubbleChart,
    DataTable,
  CellImageText,
  CellText,
  CellTextSubtitle,
  CellMuted,
  StatusBadge,
  KebabMenu,
  ChartListItem,
  ToolbarShowSelect,
  ToolbarFilterButton,
  FilterPanel,
  FilterGroup,
} from "@aideui/core";
import type {
  AppLayoutMenuItem,
  ColumnDef,
  StatusBadgeColor,
  MapRegion,
} from "@aideui/core";
import { mainProfile, orders, topProducts, months, type OrderRow } from "../_shared";
import { SampleDataNote } from "../_shared/sample-data-note";

const menuItems: AppLayoutMenuItem[] = [
  { icon: <WidgetBoldDuotone size={20} />, label: "Dashboard", href: "/templates/dashboards/ecommerce-2" },
  { icon: <BoxBoldDuotone size={20} />, label: "Product", href: "/templates/ecommerce/products" },
  { icon: <BagBoldDuotone size={20} />, label: "Orders", href: "/templates/ecommerce/orders" },
  { icon: <UsersGroupTwoRoundedBoldDuotone size={20} />, label: "Customers", href: "/templates/ecommerce/customers" },
  { icon: <ShopBoldDuotone size={20} />, label: "Seller", href: "/templates/ecommerce/sellers" },
  { icon: <FolderWithFilesBoldDuotone size={20} />, label: "File Manager", href: "/templates/micellaneous-template/files" },
];

const favoriteItems: AppLayoutMenuItem[] = [
  { icon: <MouseBoldDuotone size={20} />, label: "Categories", href: "/templates/ecommerce/categories" },
  { icon: <GameboyBoldDuotone size={20} />, label: "Add product", href: "/templates/ecommerce/products/new" },
  { icon: <KeyboardBoldDuotone size={20} />, label: "Add order", href: "/templates/ecommerce/orders/new" },
];

const orderStatusColor: Record<OrderRow["status"], StatusBadgeColor> = {
  Processing: "yellow",
  Canceled: "red",
  Shipped: "blue",
  Success: "green",
  Delivered: "green",
};

const regionsForMap: MapRegion[] = [
  { name: "United Kingdom", flag: "https://placehold.co/44x44/1e40af/fff?text=UK", salesLabel: "340 Sales", value: "$17,678" },
  { name: "Spain", flag: "https://placehold.co/44x44/dc2626/fff?text=ES", salesLabel: "100 Sales", value: "$5,500" },
  { name: "Indonesia", flag: "https://placehold.co/44x44/dc2626/fff?text=ID", salesLabel: "50 Sales", value: "$2,500" },
];

function createOrderColumns(onView: (order: OrderRow) => void): ColumnDef<OrderRow>[] {
  return [
  {
    key: "invoice",
    header: "Invoice",
    sortable: true,
    width: "w-[120px]",
    render: (row) => <CellText>{row.invoice ?? ""}</CellText>,
  },
  {
    key: "product",
    header: "Product",
    sortable: true,
    flex: true,
    render: (row) => <CellImageText src={row.productImg} title={row.product} subtitle={row.productSubtitle ?? ""} />,
  },
  {
    key: "date",
    header: "Date",
    width: "w-[120px]",
    render: (row) => <CellMuted>{row.date ?? ""}</CellMuted>,
  },
  {
    key: "customer",
    header: "Customer",
    width: "w-[200px]",
    render: (row) => <CellTextSubtitle title={row.customer} subtitle={row.customerEmail} />,
  },
  {
    key: "total",
    header: "Total",
    width: "w-[120px]",
    render: (row) => <CellText>{row.total}</CellText>,
  },
  {
    key: "payment",
    header: "Payment",
    width: "w-[140px]",
    render: (row) => <CellText>{row.payment ?? ""}</CellText>,
  },
  {
    key: "status",
    header: "Status",
    sortable: true,
    width: "w-[140px]",
    render: (row) => <StatusBadge label={row.status} color={orderStatusColor[row.status]} />,
  },
  {
    key: "actions",
    header: "",
    width: "w-[60px]",
    render: (row) => <KebabMenu items={[{ label: "View", onSelect: () => onView(row) }]} />,
  },
  ];
}

const pageSizes = [2, 5, 10, 25].map((size) => ({ label: String(size), value: String(size) }));

const orderSort = {
  invoice: (row: OrderRow) => row.invoice ?? "",
  product: (row: OrderRow) => row.product,
  status: (row: OrderRow) => row.status,
};

const orderStatuses = Object.keys(orderStatusColor) as OrderRow["status"][];

function OrderStatusFilter({ value, onApply, close }: {
  value: OrderRow["status"][];
  onApply: (statuses: OrderRow["status"][]) => void;
  close: () => void;
}) {
  const [draft, setDraft] = useState(value);
  return (
    <FilterPanel title="Filters" resetLabel="Reset" cancelLabel="Cancel" applyLabel="Apply"
      onReset={() => setDraft([])} onCancel={close} onApply={() => { onApply(draft); close(); }}>
      <FilterGroup
        title="Status"
        defaultOpen
        content={{
          type: "checkbox",
          options: orderStatuses.map((status) => ({ label: status, value: status, checked: draft.includes(status) })),
          onToggle: (status: string, checked: boolean) => setDraft((current) => {
            const next = current.filter((item) => item !== status);
            return checked ? [...next, status as OrderRow["status"]] : next;
          }),
        }}
      />
    </FilterPanel>
  );
}

function OrderDetails({ order }: { order: OrderRow }) {
  const details: [string, string][] = [
    ["Invoice", order.invoice ?? "—"],
    ["Product", order.productSubtitle ? `${order.product} (${order.productSubtitle})` : order.product],
    ["Date", order.date ?? "—"],
    ["Customer", order.customer],
    ["Email", order.customerEmail],
    ["Total", order.total],
    ["Payment", order.payment ?? "—"],
  ];
  return (
    <dl className="flex flex-col gap-3 text-sm">
      {details.map(([label, value]) => (
        <div key={label} className="flex items-start justify-between gap-4">
          <dt className="text-fg-grey-500">{label}</dt>
          <dd className="text-right text-fg-black">{value}</dd>
        </div>
      ))}
      <div className="flex items-center justify-between gap-4">
        <dt className="text-fg-grey-500">Status</dt>
        <dd><StatusBadge label={order.status} color={orderStatusColor[order.status]} /></dd>
      </div>
    </dl>
  );
}

function RecentOrders() {
  const router = useRouter();
  const [statuses, setStatuses] = useState<OrderRow["status"][]>([]);
  const [viewingId, setViewingId] = useState<string>();
  const { table, selectedItems, size, setSize, resetFilters, clearSelection } = useLocalList(orders, {
    initialSize: 10,
    sortBy: orderSort,
    filter: (row) => statuses.length === 0 || statuses.includes(row.status),
  });
  const orderColumns = createOrderColumns((order) => setViewingId(order.id));
  const viewing = orders.find((order) => order.id === viewingId);

  function applyStatuses(next: OrderRow["status"][]) {
    setStatuses(next);
    resetFilters();
  }

  return (
    <RecentRecords>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium text-fg-black">Recent Orders</h3>
          <p className="text-sm text-fg-grey-500">
            {selectedItems.length ? `${selectedItems.length} selected` : "Recent orders"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selectedItems.length > 0 && (
            <Button variant="tertiary" size="sm" onClick={clearSelection}>Clear selection</Button>
          )}
          <ToolbarFilterButton
            label={statuses.length ? `Filters (${statuses.length})` : "Filters"}
            panel={(close) => <OrderStatusFilter value={statuses} onApply={applyStatuses} close={close} />}
          />
          <ToolbarShowSelect locale="en" value={String(size)} options={pageSizes} onChange={(value) => setSize(Number(value))} />
          <Button size="sm" iconRight={<AltArrowRightLinear size={14} />} onClick={() => router.push("/templates/ecommerce/orders")}>Browse orders</Button>
        </div>
      </div>
      <DataTable<OrderRow> locale="en" columns={orderColumns} {...table} emptyState={statuses.length ? "No orders match this status." : "No orders yet."} />
      <Modal open={Boolean(viewing)} onClose={() => setViewingId(undefined)} title={viewing ? `Order ${viewing.invoice ?? viewing.id}` : "Order"}>
        {viewing && <OrderDetails order={viewing} />}
      </Modal>
    </RecentRecords>
  );
}

export default function Ecommerce2Page() {
  const router = useRouter();
  return (
    <AppLayout
      notifications={99}
      messages={99}
      mode="light"
      accent="purple"
      profilePosition="topbar"
      menuItems={menuItems}
      favoriteItems={favoriteItems}
      profile={mainProfile}
      pageTitle="Dashboard"
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-end gap-3">
          <SampleDataNote />
          <Button onClick={() => router.push("/templates/ecommerce/orders/new")}>Add Order</Button>
        </div>

        {/* 3 stats */}
        <KpiMetrics className="grid grid-cols-1 gap-4 lg:grid-cols-3 [&>*]:!w-full">
          <ProgressStatCard
            density="compact"
            title="Total Revenue"
            subtitle="2 Jul - Today"
            value="$32,200"
            trend="10%"
            trendDirection="up"
            theme="purple"
            progressValue={25}
            progressColor="red"
          />
          <LineChartStatCard
            density="compact"
            title="Orders"
            subtitle="1 Jan - Today"
            value="31,300"
            trend="10%"
            trendDirection="up"
            size="wide"
            chartColor="red"
            chartDirection="down"
          />
          <BarChartStatCard
            density="compact"
            title="Customers"
            subtitle="2 Jul - Today"
            value="14,000"
            trend="10%"
            trendDirection="up"
            size="wide"
            barColor="purple"
            bars={[10, 30, 60, 95, 50, 40, 30]}
          />
        </KpiMetrics>

        {/* Statistic + Expenses bubbles */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <TrendChart className="lg:col-span-2">
            <DashboardHeader className="flex items-start justify-between">
              <div>
                <h3 className="wrap-anywhere text-sm font-medium text-fg-black">Statistic</h3>
                <p className="text-sm text-fg-grey-500">Income and Expenses</p>
              </div>
              <span className="text-xs text-fg-grey-500">Monthly view · sample data</span>
            </DashboardHeader>
            <div className="flex items-center gap-4">
              {[
                { label: "Income", value: "$26,201", trend: "10%", up: true, color: "var(--fg-violet-500)" },
                { label: "Expenses", value: "$18,120", trend: "10%", up: false, color: "var(--fg-yellow-500)" },
                { label: "Profit", value: "$18,120", trend: "10%", up: true, color: "var(--fg-cyan-500)" },
              ].map((s) => (
                <div key={s.label} className="flex items-center gap-2">
                  <div className="size-9 rounded-full flex items-center justify-center text-white" style={{ backgroundColor: s.color }}>
                    <ArrowRightUpLinear size={16} />
                  </div>
                  <div>
                    <div className="text-xs text-fg-grey-500">{s.label}</div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-semibold text-fg-black">{s.value}</span>
                      <span className={`text-xs font-medium ${s.up ? "text-emerald-500" : "text-fg-red"}`}>{s.trend}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <SmoothLineChart
              series={[
                { data: [0.5, 0.55, 0.65, 0.6, 0.55, 0.7, 0.55, 0.6, 0.6, 0.65, 0.55, 0.5].map((v) => v * 1000), color: "var(--fg-violet-500)" },
                { data: [0.4, 0.4, 0.5, 0.45, 0.42, 0.55, 0.45, 0.5, 0.45, 0.55, 0.4, 0.45].map((v) => v * 1000), color: "var(--fg-yellow-500)" },
                { data: [0.2, 0.22, 0.25, 0.22, 0.2, 0.3, 0.22, 0.2, 0.18, 0.2, 0.18, 0.2].map((v) => v * 1000), color: "var(--fg-red-500)" },
              ]}
              accent="purple"
              activeIndex={6}
              showTooltip
              tooltipItems={[
                { label: "Income", value: "$680", trend: "up", color: "var(--fg-violet-500)" },
                { label: "Expenses", value: "$280", trend: "down", color: "var(--fg-yellow-500)" },
                { label: "Profit", value: "$280", trend: "down", color: "var(--fg-red-500)" },
              ]}
              showYAxis
              yAxisLabels={["$1.2k", "$1k", "$800", "$600", "$400", "$200", "0"]}
              xAxisLabels={months}
              height="h-56"
            />
          </TrendChart>

          <Panel >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-medium text-fg-black">Expenses</h3>
                <p className="text-sm text-fg-grey-500">Based on category</p>
              </div>
            </div>
            <BubbleChart
              bubbles={[
                { value: 58.33, label: "58.33%", color: "bg-fg-violet" },
                { value: 25, label: "25%", color: "bg-yellow-400" },
                { value: 8, label: "8%", color: "bg-sky-500" },
                { value: 2, label: "2%", color: "bg-orange-500" },
              ]}
              height={200}
            />
            <div className="grid grid-cols-2 gap-2 text-xs text-fg-grey-700">
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ backgroundColor: "var(--fg-violet-500)" }} /> Google Ads</span>
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ backgroundColor: "var(--fg-yellow-500)" }} /> Facebook Ads</span>
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ backgroundColor: "var(--fg-cyan-500)" }} /> Discount</span>
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ backgroundColor: "var(--fg-red-300)" }} /> Flyer</span>
            </div>
          </Panel>
        </div>

        {/* Top Region + Top Product + Top Category */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <RegionDistribution
            title="Top Region"
            subtitle="Sales by region"
            color="purple"
            variant="sm"
            regions={regionsForMap}
            highlights={["north-america", "europe", "asia", "oceania"]}
          />

          <RankingList
            density="compact"
            title="Top Product"
            subtitle="Based on Sales"
            items={
              <div className="flex flex-col">
                {topProducts.slice(0, 7).map((p) => (
                  <div key={p.id} className="flex items-center gap-3 py-2.5">
                    <div className="size-10 rounded-lg bg-fg-grey-100 flex items-center justify-center overflow-hidden">
                      <img src={p.imageUrl} alt={p.name} className="size-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-fg-black truncate">{p.name}</div>
                      <div className="text-xs text-fg-grey-500">{p.sales}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-fg-black">{p.price}</div>
                      <div className="text-xs text-emerald-500">8%</div>
                    </div>
                  </div>
                ))}
              </div>
            }
          />

          <RankingList
            density="compact"
            title="Top Category"
            subtitle="Based on sales"
            items={
              <div className="flex flex-col">
                {[
                  { name: "Smartphone", subtitle: "Subtext", price: "$24,500", color: "purple" as const },
                  { name: "Keyboard", subtitle: "Subtext", price: "$12,500", color: "blue" as const },
                  { name: "Controller", subtitle: "Subtext", price: "$12,251", color: "blue" as const },
                  { name: "Laptop", subtitle: "Subtext", price: "$10,092", color: "blue" as const },
                  { name: "Headphone", subtitle: "Subtext", price: "$9,992", color: "purple" as const },
                  { name: "Speaker", subtitle: "Subtext", price: "$7,640", color: "blue" as const },
                ].map((c, i) => (
                  <ChartListItem
                    key={i}
                    icon={BoxBoldDuotone}
                    accent={c.color}
                    title={c.name}
                    subtitle={c.subtitle}
                    value={c.price}
                  />
                ))}
              </div>
            }
          />
        </div>

        {/* Recent Orders table */}
        <RecentOrders />
      </div>
    </AppLayout>
  );
}
