"use client";

import { Panel } from "@aideui/core";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AddCircleLinear, CloudDownloadLinear } from "@aideui/core/icons";
import { Avatar, Button, ButtonGroup, CellActions, CellMuted, CellTextSubtitle, DataTable, EmptyState, Pagination, TextField, ToolbarShowSelect } from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { PageTop, ProjectTemplateShell } from "../_chrome";
import { clients, type Client } from "../_data";
import { projectPageStackClass } from "../_density";
import { TemplateDeleteDialog, TemplateFormModal } from "../_modals";
import { ProjectLogo } from "../_logos";
import { downloadCsv } from "../../_shared/download-csv";
import { useLocalList } from "../../_shared/use-local-list";
import { matchesSelected, ProjectFacetButton, uniqueValues, type FacetMap } from "../_filters";
import { MagnifierBoldIcon } from "@solar-icons/react";

const pageSizes = [5, 10, 25, 50].map((size) => ({ label: String(size), value: String(size) }));
const sortBy: Record<string, (row: Client) => string | number> = {
  added: (row) => Date.parse(row.added) || 0,
};
const csvRows = (rows: Client[]) =>
  rows.map(({ id, name, email, company, phone, projects, added }) => ({ id, name, email, company, phone, projects, added }));

export default function ClientsPage() {
  const router = useRouter();
  const [view, setView] = useState<"table" | "card">("table");
  const [modal, setModal] = useState<"add" | "edit" | "delete" | null>(null);
  const [selected, setSelected] = useState<Client>(clients[0]);
  const [query, setQuery] = useState("");
  const [facets, setFacets] = useState<FacetMap>({});
  const needle = query.trim().toLowerCase();
  const companyOptions = uniqueValues(clients.map((client) => client.company));
  const addedOptions = uniqueValues(clients.map((client) => client.added));
  const { table, filtered, selectedItems, size, setSize, resetFilters } = useLocalList(clients, {
    sortBy,
    filter: (row) =>
      (!needle || [row.name, row.email, row.company, row.phone].some((text) => text.toLowerCase().includes(needle))) &&
      matchesSelected(row.company, facets.Company) &&
      matchesSelected(row.added, facets["Added"]),
  });
  const exportRows = selectedItems.length ? selectedItems : filtered;
  const openModal = (state: "add" | "edit" | "delete", client = clients[0]) => {
    setSelected(client);
    setModal(state);
  };

  const columns: ColumnDef<Client>[] = [
    { key: "name", header: "Name", flex: true, render: (row) => <Button variant="unstyled" type="button" onClick={() => router.push(`/templates/project-template/clients/${row.id}`)} className="flex items-center gap-4 text-left"><Avatar src={row.avatar} size="md" /><CellTextSubtitle title={row.name} subtitle={row.email} /></Button> },
    { key: "company", header: "Company", width: "w-[220px]", render: (row) => <span className="flex items-center gap-3"><ProjectLogo name={row.logo} size="sm" /><span>{row.company}</span></span> },
    { key: "phone", header: "Phone", width: "w-[180px]", render: (row) => <CellMuted>{row.phone}</CellMuted> },
    { key: "project", header: "Project", width: "w-[150px]", render: (row) => <CellMuted>{row.projects} Project</CellMuted> },
    { key: "added", header: "Added", sortable: true, width: "w-[180px]", render: (row) => <CellMuted>{row.added}</CellMuted> },
    { key: "actions", header: "", width: "w-[100px]", render: (row) => <CellActions showKebab={false} actions={["eye", "pen", "trash"]} onAction={(action) => { if (action === "eye") router.push(`/templates/project-template/clients/${row.id}`); if (action === "pen") openModal("edit", row); if (action === "trash") openModal("delete", row); }} /> },
  ];

  return (
    <ProjectTemplateShell>
      <div className={projectPageStackClass}>
        <PageTop
          title="Client"
          current="Client"
          actions={
            <div className="flex gap-4">
              <Button
                variant="tertiary"
                iconLeft={<CloudDownloadLinear size={20} />}
                disabled={!exportRows.length}
                aria-label={`Export ${exportRows.length} ${exportRows.length === 1 ? "client" : "clients"} as CSV`}
                onClick={() => downloadCsv(selectedItems.length ? "clients-selected.csv" : "clients.csv", csvRows(exportRows))}
              >
                {selectedItems.length ? `Export ${selectedItems.length} selected` : "Export"}
              </Button>
              <Button iconLeft={<AddCircleLinear size={20} />} onClick={() => openModal("add")}>Add New</Button>
            </div>
          }
        />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-wrap items-center gap-4">
            <div className="min-w-0 flex-auto basis-52 max-w-[480px]">
              <TextField
                locale="en"
                aria-label="Search clients"
                placeholder="Search..."
                value={query}
                onChange={(next) => {
                  setQuery(next);
                  resetFilters();
                }}
                iconLeft={<MagnifierBoldIcon size={18} color={"var(--fg-grey-800)"} />}
              />
            </div>
            <ButtonGroup color="blue" shape="pill" activeIndex={view === "table" ? 0 : 1} items={[{ label: "Table" }, { label: "Card" }]} onChange={(index) => setView(index === 0 ? "table" : "card")} />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <ProjectFacetButton
              groups={[{ title: "Company", options: companyOptions }, { title: "Added", options: addedOptions }]}
              value={facets}
              onApply={(next) => {
                setFacets(next);
                resetFilters();
              }}
            />
            <ToolbarShowSelect locale="en" value={String(size)} options={pageSizes} onChange={(next) => setSize(Number(next))} />
          </div>
        </div>
        {view === "table" ? (
          <DataTable<Client> locale="en" columns={columns} {...table} color="blue" emptyState={clients.length ? "No clients match these filters" : "No clients yet"} />
        ) : table.rows.length ? (
          <div className="flex flex-col gap-4">
            <ClientCards clients={table.rows} onEdit={(client) => openModal("edit", client)} onDelete={(client) => openModal("delete", client)} />
            <CardPager {...table} />
          </div>
        ) : (
          <EmptyState size="compact" title={clients.length ? "No clients match these filters" : "No clients yet"} description={clients.length ? "Clear filters or try another name, email, company, or phone." : "Add a client to get started."} />
        )}
      </div>
      <TemplateFormModal
        title={modal === "edit" ? "Client Edit" : "Client Add New"}
        open={modal === "add" || modal === "edit"}
        fields={[
          { label: "Name", value: selected.name },
          { label: "Email", placeholder: "user@mail.com", value: modal === "edit" ? selected.email : undefined },
          { label: "Company", placeholder: "Company", value: modal === "edit" ? selected.company : undefined },
          { label: "Phone", placeholder: "050 414 8778", value: modal === "edit" ? selected.phone : undefined },
        ]}
        onClose={() => setModal(null)}
      />
      <TemplateDeleteDialog open={modal === "delete"} title="Delete Client?" description={`Delete ${selected.name}? This action can't be undone.`} onClose={() => setModal(null)} />
    </ProjectTemplateShell>
  );
}

function CardPager({ paginationLabel, currentPage, totalPages, onPageChange }: { paginationLabel: string; currentPage: number; totalPages: number; onPageChange: (page: number) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-sm font-medium leading-5 tracking-fg text-fg-grey-700">{paginationLabel}</span>
      <Pagination locale="en" color="blue" currentPage={currentPage} totalPages={totalPages} onPageChange={onPageChange} />
    </div>
  );
}

function ClientCards({ clients, onEdit, onDelete }: { clients: Client[]; onEdit: (client: Client) => void; onDelete: (client: Client) => void }) {
  const router = useRouter();
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{clients.map((client) => <Panel variant="custom" as="article" key={client.id} className="rounded-[20px] border border-fg-grey-200 bg-background p-4 text-center"><Avatar src={client.avatar} size="lg" /><h2 className="mt-3 text-lg font-semibold text-fg-black">{client.name}</h2><p className="text-sm text-fg-grey-500">{client.email}</p><div className="mt-3 flex items-center justify-center gap-2"><ProjectLogo name={client.logo} size="sm" /><span>{client.company}</span></div><p className="mt-2 text-sm text-fg-grey-500">{client.projects} Project</p><div className="mt-3 flex justify-center"><CellActions showKebab={false} actions={["eye", "pen", "trash"]} onAction={(action) => { if (action === "eye") router.push(`/templates/project-template/clients/${client.id}`); if (action === "pen") onEdit(client); if (action === "trash") onDelete(client); }} /></div></Panel>)}</div>;
}
