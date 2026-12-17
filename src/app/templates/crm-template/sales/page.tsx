"use client";

import { DocumentTextBoldDuotone } from "@aideui/core/icons";
import { CellImageText, CellText, StatusBadge } from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { saleStatusColor } from "../_chrome";
import { SALE_STATUSES, type Sale } from "../_data";
import { useCrmCollection } from "../_records";
import { CrmRecordList, parseAmount } from "../_record-list";

const columns: ColumnDef<Sale>[] = [
  {
    key: "transactions",
    header: "Transactions",
    sortable: true,
    width: "w-[260px]",
    render: (row) => (
      <div className="flex min-w-0 items-center gap-2">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-fg-blue-100 text-fg-blue">
          <DocumentTextBoldDuotone size={18} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium leading-5 tracking-fg text-fg-black" title={row.transaction}>{row.transaction}</p>
          <p className="truncate text-xs font-normal leading-4 tracking-fg text-fg-grey-700">{row.invoiceId}</p>
        </div>
      </div>
    ),
  },
  { key: "total", header: "Total", valueKind: "number", sortable: true, width: "w-[140px]", render: (row) => <CellText>{row.total}</CellText> },
  { key: "client", header: "Client", sortable: true, width: "w-[220px]", render: (row) => <CellImageText src={row.clientAvatar} title={row.client} subtitle={row.clientCompany} rounded="full" /> },
  { key: "payment", header: "Payment", sortable: true, width: "w-[160px]", render: (row) => <CellText>{row.payment}</CellText> },
  { key: "status", header: "Status", sortable: true, width: "w-[130px]", render: (row) => <StatusBadge label={row.status} color={saleStatusColor[row.status]} /> },
];

const sortBy: Record<string, (row: Sale) => string | number> = {
  total: (row) => parseAmount(row.total),
  client: (row) => row.client,
  payment: (row) => row.payment,
  status: (row) => row.status,
  transactions: (row) => row.transaction,
};

export default function CrmSalesPage() {
  const { rows, remove } = useCrmCollection("sales");

  return (
    <CrmRecordList<Sale>
      kind="sales"
      title="Sales"
      noun={["sale", "sales"]}
      rows={rows}
      remove={remove}
      columns={columns}
      statuses={SALE_STATUSES}
      // Invoice IDs repeat in the sample data, so the label also names the client and total.
      label={(row) => `${row.transaction} for ${row.client}, ${row.total}`}
      compact={(row) => ({ title: row.transaction, subtitle: row.client, value: row.total, meta: `${row.invoiceId} · ${row.payment}` })}
      searchText={(row) => [row.transaction, row.invoiceId, row.client, row.customer, row.payment, row.product, String(parseAmount(row.total))]}
      sortBy={sortBy}
      tableMinWidth={1030}
    />
  );
}
