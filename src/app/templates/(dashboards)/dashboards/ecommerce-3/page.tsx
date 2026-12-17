"use client";

import { useRouter } from "next/navigation";

import { AppLayout, ChartHeader, GroupedBarChart, Panel } from "@aideui/core";
import { KpiMetrics } from "@/blocks/kpi-metrics/kpi-metrics";
import { TrendChart } from "@/blocks/trend-chart/trend-chart";
import { CompositionCard } from "@/blocks/composition-card/composition-card";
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
} from "@aideui/core/icons";
import {
  Button,
  BarChartStatCard,
  HalfDonutChart,
  PieChart,
  ChartListItem,
  PlusIcon,
} from "@aideui/core";
import type { AppLayoutMenuItem } from "@aideui/core";
import { mainProfile, topProducts, regions, groupedStatisticBarData, groupedStatisticSeries, groupedStatisticTooltip } from "../_shared";
import { SampleDataNote } from "../_shared/sample-data-note";
import { RecentRecords } from "@/blocks/recent-records/recent-records";
import { NEW_ORDER_HREF, RecentOrdersPanel } from "../_shared/order-actions";

const menuItems: AppLayoutMenuItem[] = [
  { icon: <WidgetBoldDuotone size={20} />, label: "Dashboard", href: "/templates/dashboards/ecommerce-3" },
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

export default function Ecommerce3Page() {
  const router = useRouter();
  return (
    <AppLayout
      notifications={99}
      messages={99}
      mode="light"
      accent="black"
      profilePosition="topbar"
      menuItems={menuItems}
      favoriteItems={favoriteItems}
      profile={mainProfile}
    >
      <div className="flex flex-col gap-5">
        {/* Page header */}
        <DashboardHeader className="flex items-start justify-between max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:[&>div]:min-w-0 max-sm:[&>div]:max-w-full max-sm:[&>div]:flex-wrap">
          <div className="flex flex-col gap-1">
            <h1 className="wrap-anywhere text-2xl font-semibold text-fg-black">Dashboard</h1>
            <p className="text-sm text-fg-grey-500">Hello John, here&apos;s what happen with your store</p>
          </div>
          <div className="flex items-center gap-3">
            <SampleDataNote />
            <Button color="black" iconLeft={<PlusIcon size={16} />} onClick={() => router.push(NEW_ORDER_HREF)}>Add Order</Button>
          </div>
        </DashboardHeader>

        {/* 4 colorful stats */}
        <KpiMetrics className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 [&>*]:!w-full">
          <BarChartStatCard density="compact" title="Income" value="$75,000" trend="10%" trendDirection="up" subtitle="+$750 today" theme="purple" size="wide" barColor="purple" bars={[10, 30, 60, 95, 50, 40, 30]} />
          <BarChartStatCard density="compact" title="Orders" value="31,000" trend="5%" trendDirection="up" subtitle="+156 today" theme="blue" size="wide" barColor="blue" bars={[10, 30, 60, 95, 50, 40, 30]} />
          <BarChartStatCard density="compact" title="Profit" value="$32,125" trend="10%" trendDirection="up" subtitle="+$321 today" theme="green" size="wide" barColor="green" bars={[10, 30, 60, 95, 50, 40, 30]} />
          <BarChartStatCard density="compact" title="Expenses" value="$18,120" trend="10%" trendDirection="up" subtitle="+$321 today" theme="red" size="wide" barColor="red" bars={[10, 30, 60, 95, 50, 40, 30]} />
        </KpiMetrics>

        {/* Target + Statistic */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Panel gap="sm" >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-medium text-fg-black">Target</h3>
                <p className="text-sm text-fg-grey-500">Revenue target</p>
              </div>
            </div>
            <HalfDonutChart
              segments={[{ value: 60.02, color: "var(--fg-violet-500)" }]}
              accent="purple"
              centerValue="60.02%"
              trend="10%"
              trendDirection="up"
              subtitle="+$181 today"
            />
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-fg-grey-200">
              <div className="flex flex-col items-center gap-1">
                <span className="text-xs text-fg-grey-500">Target</span>
                <span className="text-base font-semibold text-fg-black">$20k</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className="text-xs text-fg-grey-500">Revenue</span>
                <span className="text-base font-semibold text-fg-black inline-flex items-center gap-1">$16k <span className="text-emerald-500 text-xs">▲</span></span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className="text-xs text-fg-grey-500">This Week</span>
                <span className="text-base font-semibold text-fg-black inline-flex items-center gap-1">$1.5k <span className="text-emerald-500 text-xs">▲</span></span>
              </div>
            </div>
          </Panel>

          <TrendChart className="lg:col-span-2">
            <ChartHeader title="Statistic" subtitle="Income and Expenses" tabs={["Daily", "Weekly", "Monthly", "Annual"]} activeTab="Monthly" />
            <GroupedBarChart
              data={groupedStatisticBarData.map((item) => ({ ...item, values: item.values.slice(0, 1) }))}
              series={groupedStatisticSeries.slice(0, 1)}
              tooltipItems={groupedStatisticTooltip.slice(0, 1)}
              heightClass="h-56"
            />
          </TrendChart>
        </div>

        {/* All Expenses + Top Product + Top Category */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <CompositionCard gap="sm" >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-medium text-fg-black">All Expenses</h3>
                <p className="text-sm text-fg-grey-500">Based on categories</p>
              </div>
            </div>
            <div className="flex justify-center">
              <PieChart
                segments={[
                  { value: 50, color: "var(--fg-violet-500)" },
                  { value: 20, color: "var(--fg-yellow-500)" },
                  { value: 15, color: "var(--fg-green-500)" },
                  { value: 10, color: "var(--fg-red-300)" },
                  { value: 5, color: "var(--fg-cyan-500)" },
                ]}
                size="md"
              />
            </div>
            <div className="flex flex-col gap-1.5 text-xs text-fg-grey-700">
              {[
                { label: "Google Ads", value: "$10,000", color: "var(--fg-violet-500)" },
                { label: "Facebook Ads", value: "$4,000", color: "var(--fg-yellow-500)" },
                { label: "Discount", value: "$2,100", color: "var(--fg-green-500)" },
                { label: "Freebies", value: "$1,900", color: "var(--fg-red-300)" },
                { label: "Flyer", value: "$742", color: "var(--fg-cyan-500)" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between py-1">
                  <span className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ backgroundColor: row.color }} /> {row.label}</span>
                  <span className="font-semibold text-fg-black">{row.value}</span>
                </div>
              ))}
            </div>
          </CompositionCard>

          <RankingList
            density="compact"
            title="Top Product"
            subtitle="Based on Sales"
            items={
              <div className="flex flex-col">
                {topProducts.map((p) => (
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
                  { name: "Tablet", subtitle: "Subtext", price: "$7,521", color: "blue" as const },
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

        {/* Recent Orders + Top Region */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <RecentRecords className="lg:col-span-2">
            <RecentOrdersPanel accent="black" />
          </RecentRecords>

          <RankingList
            density="compact"
            title="Top Region"
            subtitle="Sales by region"
            items={
              <div className="flex flex-col">
                {regions.map((r) => (
                  <div key={r.id} className="flex items-center gap-3 py-2.5">
                    <span className="text-2xl">{r.flag}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-fg-black">{r.name}</div>
                      <div className="text-xs text-fg-grey-500">{r.sales}</div>
                    </div>
                    <div className="text-sm font-medium text-fg-black">{r.amount}</div>
                  </div>
                ))}
              </div>
            }
          />
        </div>
      </div>
    </AppLayout>
  );
}
