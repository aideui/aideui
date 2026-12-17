"use client";

import { useState } from "react";
import { Button, DataTable, StatusBadge, ToolbarShowSelect } from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { PageTop, ProjectTemplateShell } from "../_chrome";
import { clients, projects } from "../_data";
import { projectPageStackClass } from "../_density";
import { TemplateFormModal } from "../_modals";
import { useLocalList } from "../../_shared/use-local-list";
import { matchesSelected, ProjectFacetButton, uniqueValues, type FacetMap } from "../_filters";

type Invoice = { id: string; client: string; project: string; amount: string; due: string; status: "Paid" | "Pending" | "Overdue" };

const invoices: Invoice[] = projects.slice(0, 10).map((project, index) => ({
  id: `INV-2024-${String(index + 1).padStart(3, "0")}`,
  client: clients.find(client => client.company === project.client && client.logo === project.logo)?.name ?? project.client,
  project: project.name,
  amount: project.budget,
  due: project.dueDate,
  status: index % 3 === 0 ? "Paid" : index % 3 === 1 ? "Pending" : "Overdue",
}));

const pageSizes = [5, 10, 25, 50].map((size) => ({ label: String(size), value: String(size) }));
const sortBy: Record<string, (row: Invoice) => string | number> = {
  due: (row) => Date.parse(row.due) || 0,
};

export default function InvoicesPage() {
  const [detail, setDetail] = useState<Invoice | null>(null);
  const [facets, setFacets] = useState<FacetMap>({});
  const statusOptions = uniqueValues(invoices.map((invoice) => invoice.status));
  const dueOptions = uniqueValues(invoices.map((invoice) => invoice.due));
  const { table, size, setSize, resetFilters } = useLocalList(invoices, {
    sortBy,
    filter: (row) => matchesSelected(row.status, facets.Status) && matchesSelected(row.due, facets["Due date"]),
  });
  const columns: ColumnDef<Invoice>[] = [
    { key: "id", header: "Invoice", width: "w-[180px]", render: (row) => row.id },
    { key: "client", header: "Client", flex: true, render: (row) => row.client },
    { key: "project", header: "Project", width: "w-[220px]", render: (row) => row.project },
    { key: "amount", header: "Amount", width: "w-[160px]", render: (row) => row.amount },
    { key: "due", header: "Due Date", sortable: true, width: "w-[180px]", render: (row) => row.due },
    { key: "status", header: "Status", width: "w-[140px]", render: (row) => <StatusBadge label={row.status} color={row.status === "Paid" ? "green" : row.status === "Pending" ? "yellow" : "red"} /> },
    { key: "actions", header: "", width: "w-[100px]", render: row => (
      <Button type="button" size="sm" variant="tertiary" aria-label={`View ${row.id}`} onClick={() => setDetail(row)}>View</Button>
    ) },
  ];
  return (
    <ProjectTemplateShell>
      <div className={projectPageStackClass}>
        <PageTop title="Invoice" current="Invoice" actions={<span className="text-sm text-fg-grey-500">Read-only demo</span>} />
        <div className="flex flex-wrap justify-end gap-4">
          <ProjectFacetButton
            groups={[{ title: "Status", options: statusOptions }, { title: "Due date", options: dueOptions }]}
            value={facets}
            onApply={(next) => {
              setFacets(next);
              resetFilters();
            }}
          />
          <ToolbarShowSelect locale="en" value={String(size)} options={pageSizes} onChange={(next) => setSize(Number(next))} />
        </div>
        <DataTable<Invoice> locale="en" columns={columns} {...table} showCheckbox={false} color="blue" emptyState={invoices.length ? "No invoices match these filters" : "No invoices yet"} />
      </div>
      {detail && (
        <TemplateFormModal title={detail.id} open onClose={() => setDetail(null)} fields={[
          { label: "Client", value: detail.client },
          { label: "Project", value: detail.project },
          { label: "Amount", value: detail.amount },
          { label: "Due Date", value: detail.due },
          { label: "Status", value: detail.status },
        ]} />
      )}
    </ProjectTemplateShell>
  );
}
