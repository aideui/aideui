"use client";

import { StatusFilter } from "../_shared/status-filter";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { PagedDataTable } from "../../../_shared/paged-data-table";

import { AppLayout, ChartHeader, GroupedBarChart, ChartMetricRow, Panel, ToolbarFilterButton } from "@aideui/core";
import { KpiMetrics } from "@/blocks/kpi-metrics/kpi-metrics";
import { TrendChart } from "@/blocks/trend-chart/trend-chart";
import { RecentRecords } from "@/blocks/recent-records/recent-records";
import { RankingList } from "@/blocks/ranking-list/ranking-list";
import { DashboardHeader } from "@/app/templates/_shared/dashboard-header";

import {
  WidgetBoldDuotone,
  UserBoldDuotone,
  UsersGroupTwoRoundedBoldDuotone,
  CartLargeBoldDuotone,
  ChartBoldDuotone,
  TagBoldDuotone,
  WalletBoldDuotone,
  AltArrowRightLinear,
  VideocameraRecordLinear,
  UsersGroupRoundedLinear,
  DocumentTextLinear,
} from "@aideui/core/icons";
import {
  Button,
  BarChartStatCard,
  MeterChart,
  CellImageText,
  CellMuted,
  CellText,
  StatusBadge,
  Label,
  KebabMenu,
    ActivityCard,
} from "@aideui/core";
import type {
  AppLayoutMenuItem,
  ColumnDef,
  StatusBadgeColor,
} from "@aideui/core";
import { mainProfile, teamMeta, leads, groupedStatisticBarData, groupedStatisticSeries, groupedStatisticTooltip, type LeadRow } from "../_shared";
import { RecordDetailsModal } from "../_shared/record-details-modal";
import { SampleDataNote } from "../_shared/sample-data-note";

const menuItems: AppLayoutMenuItem[] = [
  { icon: <WidgetBoldDuotone size={20} />, label: "Overview", href: "/templates/dashboards/crm" },
  { icon: <UserBoldDuotone size={20} />, label: "Customer", href: "/templates/crm-template/customers" },
  { icon: <UsersGroupTwoRoundedBoldDuotone size={20} />, label: "Leads", href: "/templates/crm-template/leads" },
  { icon: <CartLargeBoldDuotone size={20} />, label: "Sales", href: "/templates/crm-template/sales" },
  { icon: <ChartBoldDuotone size={20} />, label: "Activity", href: "/templates/crm-template/activity" },
  { icon: <TagBoldDuotone size={20} />, label: "Analytics", href: "/templates/dashboards/analytics" },
];

const leadStatusColor: Record<LeadRow["status"], StatusBadgeColor> = {
  New: "blue",
  Hot: "red",
  Cold: "cyan",
  Warm: "yellow",
  Success: "green",
};

function createLeadColumns(onView: (lead: LeadRow) => void): ColumnDef<LeadRow>[] {
  return [
  {
    key: "name",
    header: "Name",
    sortable: true,
    flex: true,
    render: (r) => <CellImageText src={r.avatar} title={r.name} subtitle={r.email} rounded="full" />,
  },
  {
    key: "status",
    header: "Status",
    width: "w-[120px]",
    render: (r) => <StatusBadge label={r.status} color={leadStatusColor[r.status]} />,
  },
  {
    key: "phone",
    header: "Phone",
    width: "w-[160px]",
    render: (r) => <CellText>{r.phone}</CellText>,
  },
  {
    key: "added",
    header: "Added",
    sortable: true,
    width: "w-[140px]",
    render: (r) => <CellMuted>{r.added}</CellMuted>,
  },
  {
    key: "actions",
    header: "",
    width: "w-[60px]",
    render: (r) => (
      <KebabMenu items={[{ label: "View", onSelect: () => onView(r) }]} />
    ),
  },
  ];
}

const leadsHref = "/templates/crm-template/leads";
const statusFilterOptions = Object.keys(leadStatusColor) as LeadRow["status"][];

export default function CrmPage() {
  const router = useRouter();
  const [viewingLeadId, setViewingLeadId] = useState<string>();
  const [statusFilter, setStatusFilter] = useState<LeadRow["status"][]>([]);
  const visibleLeads = statusFilter.length ? leads.filter((lead) => statusFilter.includes(lead.status)) : leads;
  const leadColumns = createLeadColumns((lead) => setViewingLeadId(lead.id));
  const viewingLead = leads.find((lead) => lead.id === viewingLeadId);

  return (
    <AppLayout
      notifications={99}
      messages={99}
      mode="light"
      accent="purple"
      profilePosition="topbar"
      menuItems={menuItems}
      profile={mainProfile}
      teamName={teamMeta.teamName}
      teamAvatar={teamMeta.teamAvatar}
      teamMemberCount={teamMeta.teamMemberCount}
    >
      <div className="flex flex-col gap-5">
        {/* Page header */}
        <DashboardHeader className="flex items-start justify-between max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:[&>div]:min-w-0 max-sm:[&>div]:max-w-full max-sm:[&>div]:flex-wrap">
          <div className="flex flex-col gap-1">
            <h1 className="wrap-anywhere text-2xl font-semibold text-fg-black">Overview</h1>
            <p className="text-sm text-fg-grey-500">Hello John, here&apos;s what happen with your dashboard</p>
          </div>
          <div className="flex items-center gap-3">
            <SampleDataNote />
          </div>
        </DashboardHeader>

        {/* 3 stats: Revenue (highlight) + Leads (bar) + Customer (bar) */}
        <KpiMetrics className="grid grid-cols-1 lg:grid-cols-3 gap-4 [&>*]:!w-full">
          <div className="rounded-card bg-fg-violet text-white p-4 flex flex-col gap-3 relative overflow-hidden">
            <div className="absolute -right-10 -bottom-10 size-48 rounded-full bg-fg-violet-700 opacity-50" />
            <div className="absolute -right-6 -top-6 size-32 rounded-full bg-fg-violet-600 opacity-40" />
            <div className="relative flex items-start justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                <div className="text-base font-medium text-white">Revenue</div>
                <div className="text-xs text-white/75">2 Jul - Today</div>
              </div>
              <div className="size-10 rounded-full bg-white/15 flex items-center justify-center">
                <WalletBoldDuotone size={18} />
              </div>
            </div>
            <div className="relative text-3xl font-semibold leading-9">1,200</div>
            <div className="relative">
              <div className="flex items-center justify-between text-xs">
                <span className="text-white/75">Progress</span>
                <span>25%</span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-fg-violet-800/50 overflow-hidden">
                <div className="h-full rounded-full bg-fg-red" style={{ width: "25%" }} />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-fg-green">10%</span>
                <span className="text-white/75">+$150 today</span>
              </div>
            </div>
          </div>

          <BarChartStatCard
            density="compact"
            title="Leads"
            value="44,210"
            trend="10%"
            trendDirection="up"
            subtitle="+150 today"
            size="wide"
            barColor="purple"
            bars={[16, 24, 32, 20, 40]}
          />
          <BarChartStatCard
            density="compact"
            title="Customer"
            value="21,230"
            trend="10%"
            trendDirection="up"
            subtitle="+150 today"
            size="wide"
            barColor="purple"
            bars={[14, 22, 18, 38, 28]}
          />
        </KpiMetrics>

        {/* Average Sales bar + Success Rate meter */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <TrendChart className="lg:col-span-2">
            <ChartHeader title="Average Sales" subtitle="Income and expenses" />
            <ChartMetricRow series={groupedStatisticSeries.slice(0, 1)} />
            <GroupedBarChart
              data={groupedStatisticBarData.map((item) => ({ ...item, values: item.values.slice(0, 1) }))}
              series={groupedStatisticSeries.slice(0, 1)}
              tooltipItems={groupedStatisticTooltip.slice(0, 1)}
              heightClass="h-56"
            />
          </TrendChart>

          <Panel gap="sm" >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-medium text-fg-black">Success Rate</h3>
                <p className="text-sm text-fg-grey-500">Conversion rate</p>
              </div>
            </div>
            <MeterChart
              segments={[{ value: 75, color: "bg-fg-violet" }]}
              accent="purple"
              trend="5.8%"
              trendDirection="up"
              subtitle="+86 today"
            />
            <p className="text-center text-xs text-fg-grey-500 px-4">
              You succeed convert <span className="font-semibold text-fg-black">86</span> customer today, its higher than yesterday
            </p>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-fg-grey-200">
              <div className="flex flex-col items-center gap-1">
                <span className="text-xs text-fg-grey-500">Leads</span>
                <span className="text-lg font-semibold text-fg-black inline-flex items-center gap-1">44.2 <span className="text-fg-green text-xs">▲</span></span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className="text-xs text-fg-grey-500">Customer</span>
                <span className="text-lg font-semibold text-fg-black inline-flex items-center gap-1">11.2k <span className="text-fg-green text-xs">▲</span></span>
              </div>
            </div>
          </Panel>
        </div>

        {/* Recent Leads + Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <RecentRecords className="lg:col-span-2">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-medium text-fg-black">Recent Leads</h3>
                <p className="text-sm text-fg-grey-500">Recent leads</p>
              </div>
              <div className="flex items-center gap-2">
                <ToolbarFilterButton
                  label={statusFilter.length ? `Filters (${statusFilter.length})` : "Filters"}
                  panel={close => <StatusFilter statuses={statusFilterOptions} value={statusFilter} onApply={setStatusFilter} close={close} />}
                />
                <Button color="purple" size="sm" iconRight={<AltArrowRightLinear size={14} />} className="rounded-full" onClick={() => router.push(leadsHref)}>See More</Button>
              </div>
            </div>
            <PagedDataTable<LeadRow>
              columns={leadColumns}
              rows={visibleLeads}
            />
            <RecordDetailsModal
              open={Boolean(viewingLead)}
              onClose={() => setViewingLeadId(undefined)}
              title={viewingLead ? `Lead ${viewingLead.name}` : "Lead"}
              details={viewingLead ? [
                { label: "Name", value: viewingLead.name },
                { label: "Email", value: viewingLead.email },
                { label: "Phone", value: viewingLead.phone },
                { label: "Status", value: <StatusBadge label={viewingLead.status} color={leadStatusColor[viewingLead.status]} /> },
                { label: "Added", value: viewingLead.added },
              ] : []}
            />
          </RecentRecords>

          <RankingList
            density="compact"
            title="Activity"
            subtitle="Recent activity"
            items={
              <div className="flex flex-col gap-4">
                <ActivityCard
                  icon={<UsersGroupTwoRoundedBoldDuotone size={16} />}
                  headerText="Status Changed"
                  datetime="04/10/25, 12:45"
                  avatar="https://i.pravatar.cc/40?u=actor-1"
                  title="Status Changed"
                  description="Customer Agung Ilham status changed to Warm"
                  metadata={[
                    { label: "From", value: <Label color="red">Hot</Label> },
                    { label: "To", value: <Label color="yellow">Warm</Label> },
                  ]}
                />
                <ActivityCard
                  icon={<VideocameraRecordLinear size={16} />}
                  headerText="Video Call"
                  datetime="02/10/25, 06:15"
                  avatar="https://i.pravatar.cc/40?u=actor-2"
                  title="Video Call"
                  description="You have had a meeting with Josh Adam"
                  metadata={[]}
                />
                <ActivityCard
                  icon={<UsersGroupRoundedLinear size={16} />}
                  headerText="Regular Meet"
                  datetime="24/09/24, 14:15"
                  avatar="https://i.pravatar.cc/40?u=actor-3"
                  title="Regular Meet"
                  description="You have had a meeting with John Bushmill"
                  metadata={[
                    { label: "Doc", value: <span className="inline-flex items-center gap-2 text-xs"><DocumentTextLinear size={14} /> Meeting MOM.doc</span> },
                  ]}
                />
              </div>
            }
          />
        </div>
      </div>
    </AppLayout>
  );
}
