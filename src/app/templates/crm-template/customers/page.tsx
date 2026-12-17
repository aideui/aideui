"use client";

import { CheckCircleBoldDuotone, UserBoldDuotone, WalletMoneyBoldDuotone } from "@aideui/core/icons";
import { Avatar, AvatarGroup, CellImageText, CellText, DonutChart, StatusBadge } from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { CrmMetricCard } from "@/blocks/crm-summary/crm-summary";
import { customerStatusColor } from "../_chrome";
import { CUSTOMER_STATUSES, type Customer } from "../_data";
import { useCrmCollection } from "../_records";
import { CrmRecordList, formatAmount, parseAmount, percentOf } from "../_record-list";

const columns: ColumnDef<Customer>[] = [
  {
    key: "profile",
    header: "Profile",
    sortable: true,
    flex: true,
    render: (row) => <CellImageText src={row.avatar} title={row.name} subtitle={row.email} rounded="full" />,
  },
  { key: "phone", header: "Phone", width: "w-[150px]", render: (row) => <CellText>{row.phone}</CellText> },
  { key: "orders", header: "Company", sortable: true, width: "w-[210px]", render: (row) => <CellImageText src={row.companyLogo} title={row.company} subtitle={row.location} /> },
  { key: "spent", header: "Spent", valueKind: "number", sortable: true, width: "w-[140px]", render: (row) => <CellText>{row.spent}</CellText> },
  { key: "status", header: "Status", sortable: true, width: "w-[130px]", render: (row) => <StatusBadge label={row.status} color={customerStatusColor[row.status]} /> },
];

const sortBy: Record<string, (row: Customer) => string | number> = {
  profile: (row) => row.name,
  orders: (row) => row.company,
  spent: (row) => parseAmount(row.spent),
  status: (row) => row.status,
};

export default function CrmCustomersPage() {
  const { rows, remove } = useCrmCollection("customers");
  const total = rows.length;
  const paid = rows.filter((row) => row.status === "Paid");
  const revenue = rows.reduce((sum, row) => sum + parseAmount(row.spent), 0);
  const paidRevenue = paid.reduce((sum, row) => sum + parseAmount(row.spent), 0);
  const overdue = rows.filter((row) => row.status === "Overdue").length;
  const paidRate = percentOf(paid.length, total);

  return (
    <CrmRecordList<Customer>
      kind="customers"
      title="Customer"
      noun={["customer", "customers"]}
      rows={rows}
      remove={remove}
      columns={columns}
      statuses={CUSTOMER_STATUSES}
      label={(row) => row.name}
      compact={(row) => ({ title: row.name, subtitle: row.company, value: row.spent, meta: row.email })}
      searchText={(row) => [row.name, row.email, row.phone, row.company, row.location]}
      sortBy={sortBy}
      tableMinWidth={900}
      summary={
        <>
          <CrmMetricCard
            title="Customer"
            value={total.toLocaleString("en-US")}
            date="All records"
            trend={String(paid.length)}
            note="paid accounts"
            icon={<UserBoldDuotone size={20} />}
            iconClassName="bg-fg-blue-100 text-fg-blue"
            footer={
              <AvatarGroup>
                {rows.slice(0, 3).map((customer) => (
                  <Avatar key={customer.id} src={customer.avatar} alt={customer.name} size="md" />
                ))}
              </AvatarGroup>
            }
          />
          <CrmMetricCard
            title="Total Revenue"
            value={formatAmount(revenue)}
            date="Lifetime spend"
            trend={`${percentOf(paidRevenue, revenue)}%`}
            note="already paid"
            icon={<WalletMoneyBoldDuotone size={20} />}
            iconClassName="bg-fg-green-100 text-fg-green-500"
            footer={
              <div className="w-20">
                <DonutChart segments={[{ value: percentOf(paidRevenue, revenue), color: "var(--fg-green-500)" }]} trackColor="var(--fg-grey-200)" size="sm" />
              </div>
            }
          />
          <CrmMetricCard
            title="Success Rate"
            value={`${paidRate}%`}
            date="Paid / all customers"
            trend={String(overdue)}
            trendDirection="down"
            note="overdue"
            icon={<CheckCircleBoldDuotone size={20} />}
            iconClassName="bg-fg-red-100 text-fg-red"
            footer={
              <div className="w-20">
                <DonutChart segments={[{ value: paidRate, color: "var(--fg-red)" }]} trackColor="var(--fg-grey-200)" size="sm" />
              </div>
            }
          />
        </>
      }
    />
  );
}
