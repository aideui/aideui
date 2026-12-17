"use client";

import { CheckCircleBoldDuotone, CloseCircleBoldDuotone, UsersGroupTwoRoundedBoldDuotone } from "@aideui/core/icons";
import { Avatar, AvatarGroup, CellImageText, CellText, DonutChart, StatusBadge } from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { CrmMetricCard } from "@/blocks/crm-summary/crm-summary";
import { leadStatusColor } from "../_chrome";
import { LEAD_STATUSES, logo, mainProfile, type Lead } from "../_data";
import { useCrmCollection } from "../_records";
import { CrmRecordList, percentOf } from "../_record-list";

const columns: ColumnDef<Lead>[] = [
  { key: "profile", header: "Profile", sortable: true, width: "w-[240px]", render: (row) => <CellImageText src={row.avatar} title={row.name} subtitle={row.email} rounded="full" /> },
  { key: "phone", header: "Phone", width: "w-[150px]", render: (row) => <CellText>{row.phone}</CellText> },
  { key: "orders", header: "Company", sortable: true, width: "w-[190px]", render: (row) => <CellImageText src={logo("Co")} title={row.company} subtitle="Company" /> },
  { key: "status", header: "Status", sortable: true, width: "w-[120px]", render: (row) => <StatusBadge label={row.status} color={leadStatusColor[row.status]} /> },
  { key: "source", header: "Source", sortable: true, width: "w-[150px]", render: (row) => <CellText>{row.source}</CellText> },
  { key: "salesman", header: "Salesman", width: "w-[190px]", render: () => <CellImageText src={mainProfile.avatar} title="John D Hoegan" subtitle="Manager" rounded="full" /> },
];

const sortBy: Record<string, (row: Lead) => string | number> = {
  source: (row) => row.source,
  status: (row) => row.status,
  profile: (row) => row.name,
  orders: (row) => row.company,
};

export default function CrmLeadsPage() {
  const { rows, remove } = useCrmCollection("leads");
  const total = rows.length;
  const success = rows.filter((row) => row.status === "Success").length;
  const lost = rows.filter((row) => row.status === "Lost").length;
  const open = total - success - lost;

  return (
    <CrmRecordList<Lead>
      kind="leads"
      title="Leads"
      noun={["lead", "leads"]}
      rows={rows}
      remove={remove}
      columns={columns}
      statuses={LEAD_STATUSES}
      label={(row) => `${row.name} (${row.company})`}
      compact={(row) => ({ title: row.name, subtitle: row.company, meta: `${row.source} · ${row.email}` })}
      searchText={(row) => [row.name, row.email, row.phone, row.company, row.source]}
      sortBy={sortBy}
      tableMinWidth={1140}
      summary={
        <>
          <CrmMetricCard
            title="Total"
            value={total.toLocaleString("en-US")}
            date="All leads"
            trend={String(open)}
            note="still open"
            icon={<UsersGroupTwoRoundedBoldDuotone size={20} />}
            iconClassName="bg-fg-grey-50 text-fg-blue"
            footer={
              <AvatarGroup>
                {rows.slice(0, 3).map((lead) => (
                  <Avatar key={lead.id} src={lead.avatar} alt={lead.name} size="md" />
                ))}
              </AvatarGroup>
            }
          />
          <CrmMetricCard
            title="Success"
            value={success.toLocaleString("en-US")}
            date="Converted leads"
            trend={`${percentOf(success, total)}%`}
            note="of all leads"
            icon={<CheckCircleBoldDuotone size={20} />}
            iconClassName="bg-fg-grey-50 text-fg-green-500"
            footer={
              <div className="w-20">
                <DonutChart segments={[{ value: percentOf(success, total), color: "var(--fg-green-500)" }]} trackColor="var(--fg-grey-200)" size="sm" />
              </div>
            }
          />
          <CrmMetricCard
            title="Lost"
            value={lost.toLocaleString("en-US")}
            date="Closed without a deal"
            trend={`${percentOf(lost, total)}%`}
            trendDirection="down"
            note="of all leads"
            icon={<CloseCircleBoldDuotone size={20} />}
            iconClassName="bg-fg-grey-50 text-fg-red"
            footer={
              <div className="w-20">
                <DonutChart segments={[{ value: percentOf(lost, total), color: "var(--fg-red)" }]} trackColor="var(--fg-grey-200)" size="sm" />
              </div>
            }
          />
        </>
      }
    />
  );
}
