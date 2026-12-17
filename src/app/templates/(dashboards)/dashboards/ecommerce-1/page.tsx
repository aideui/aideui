"use client";

import { useRouter } from "next/navigation";

import { AppLayout, Button, DivergingBarChart } from "@aideui/core";
import { KpiMetrics } from "@/blocks/kpi-metrics/kpi-metrics";
import { TrendChart } from "@/blocks/trend-chart/trend-chart";
import { RegionDistribution } from "@/blocks/region-distribution/region-distribution";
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
  ArrowRightUpLinear,
  ArrowRightDownLinear,
} from "@aideui/core/icons";
import {
  WheelChartStatCard,
  LineChartStatCard,
  ImageStatCard,
  HighlightCard,
} from "@aideui/core";
import type {
  AppLayoutMenuItem,
  MapRegion,
} from "@aideui/core";
import { mainProfile, upsideDownBarData } from "../_shared";
import { SampleDataNote } from "../_shared/sample-data-note";
import { RecentRecords } from "@/blocks/recent-records/recent-records";
import { NEW_ORDER_HREF, RecentOrdersPanel } from "../_shared/order-actions";

const menuItems: AppLayoutMenuItem[] = [
  { icon: <WidgetBoldDuotone size={20} />, label: "Dashboard", href: "/templates/dashboards/ecommerce-1" },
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

const regionsForMap: MapRegion[] = [
  { name: "United Kingdom", flag: "https://placehold.co/44x44/1e40af/fff?text=UK", salesLabel: "340 Sales", value: "$17,678" },
  { name: "Spain", flag: "https://placehold.co/44x44/dc2626/fff?text=ES", salesLabel: "100 Sales", value: "$5,500" },
  { name: "Indonesia", flag: "https://placehold.co/44x44/dc2626/fff?text=ID", salesLabel: "50 Sales", value: "$2,500" },
  { name: "France", flag: "https://placehold.co/44x44/2563eb/fff?text=FR", salesLabel: "147 Sales", value: "$7,456" },
  { name: "Germany", flag: "https://placehold.co/44x44/000/fff?text=DE", salesLabel: "540 Sales", value: "$24,189" },
];

export default function Ecommerce1Page() {
  const router = useRouter();
  return (
    <AppLayout
      notifications={99}
      messages={99}
      mode="light"
      accent="blue"
      profilePosition="topbar"
      menuItems={menuItems}
      favoriteItems={favoriteItems}
      profile={mainProfile}
      teamName="Sugab HQ"
      teamAvatar="https://i.pravatar.cc/150?u=sugab-hq"
      teamMemberCount={24}
      pageTitle="Dashboard"
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-end gap-3">
          <SampleDataNote />
          <Button onClick={() => router.push(NEW_ORDER_HREF)}>Add Order</Button>
        </div>

        {/* 3 stats */}
        <KpiMetrics className="grid grid-cols-1 gap-4 lg:grid-cols-3 [&>*]:!w-full">
          <WheelChartStatCard
            density="compact"
            title="Total Revenue"
            subtitle="2 Jul - Today"
            value="$32,200"
            trend="10%"
            trendDirection="up"
            theme="blue"
            size="wide"
            wheelColor="blue"
            wheelPercent={75}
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
          <ImageStatCard
            density="compact"
            title="Customers"
            subtitle="2 Jul - Today"
            value="14,000"
            trend="10%"
            trendDirection="up"
            trendSubtitle="+150 today"
            size="wide"
            avatars={[1, 2, 3].map((i) => `https://i.pravatar.cc/80?u=cust-${i}`)}
          />
        </KpiMetrics>

        {/* Statistic + Top Product */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <TrendChart className="lg:col-span-2">
            <DashboardHeader className="flex items-start justify-between">
              <div>
                <h3 className="wrap-anywhere text-sm font-medium text-fg-black">Statistic</h3>
                <p className="text-sm text-fg-grey-500">Income and Expenses</p>
              </div>
            </DashboardHeader>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-full bg-fg-blue-50 flex items-center justify-center text-fg-blue">
                  <ArrowRightUpLinear size={18} />
                </div>
                <div>
                  <div className="text-sm text-fg-grey-500">Income</div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-semibold text-fg-black">$26,201</span>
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
                    <span className="text-xl font-semibold text-fg-black">$18,120</span>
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
              upperColor="bg-fg-blue"
              lowerColor="bg-fg-red"
              heightClass="h-56"
            />
          </TrendChart>

          <HighlightCard
            density="compact"
            title="Top Product"
            theme="blue"
            image="/images/showcase/top-product-headphones.jpg"
            annotations={[
              { label: "Earphone", value: "JDL Earnote Pro 2", position: { top: "20%", left: "8%" } },
              { label: "340 Sales", value: "$24.982", position: { bottom: "30%", right: "8%" } },
            ]}
            products={[
              { image: "https://placehold.co/40x40/e0e7ff/1e40af?text=M", name: "Logic Wireless Mouse", subtitle: "340 Sales", value: "$17.678" },
              { image: "https://placehold.co/40x40/1e293b/fff?text=PS", name: "PS Controller", subtitle: "100 Sales", value: "$5,500" },
              { image: "https://placehold.co/40x40/fef3c7/d97706?text=KB", name: "Ximi Keyboard", subtitle: "50 Sales", value: "$2,500" },
            ]}
          />
        </div>

        {/* Top Region + Recent Orders */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <RegionDistribution
            title="Top Region"
            subtitle="Sales by region"
            color="blue"
            variant="sm"
            regions={regionsForMap}
            highlights={["north-america", "europe", "asia", "oceania"]}
          />

          <RecentRecords className="lg:col-span-2">
            <RecentOrdersPanel accent="blue" />
          </RecentRecords>
        </div>
      </div>
    </AppLayout>
  );
}
