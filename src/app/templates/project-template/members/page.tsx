"use client";

import { Panel } from "@aideui/core";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AddCircleLinear, CloudDownloadLinear } from "@aideui/core/icons";
import { Avatar, Button, ButtonGroup, CellActions, CellMuted, CellTextSubtitle, Checkbox, DataTable, EmptyState, Pagination, TextField, ToolbarShowSelect } from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { PageTop, ProjectTemplateShell } from "../_chrome";
import { members, type Member } from "../_data";
import { projectPageStackClass } from "../_density";
import { TemplateDeleteDialog, TemplateFormModal } from "../_modals";
import { downloadCsv } from "../../_shared/download-csv";
import { useLocalList } from "../../_shared/use-local-list";
import { matchesSelected, ProjectFacetButton, uniqueValues, type FacetMap } from "../_filters";
import { MagnifierBoldIcon } from "@solar-icons/react";

const pageSizes = [3, 5, 10, 25].map((size) => ({ label: String(size), value: String(size) }));
const sortBy: Record<string, (row: Member) => string | number> = {
  joined: (row) => Date.parse(row.joined) || 0,
};
const csvRows = (rows: Member[]) =>
  rows.map(({ id, name, handle, role, assigned, email, phone, joined, lastOnline }) => ({ id, name, handle, role, assigned, email, phone, joined, lastOnline }));

export default function MembersPage() {
  const router = useRouter();
  const [view, setView] = useState<"table" | "card">("table");
  const [modal, setModal] = useState<"add" | "edit" | "delete" | null>(null);
  const [selected, setSelected] = useState<Member>(members[0]);
  const [query, setQuery] = useState("");
  const [facets, setFacets] = useState<FacetMap>({});
  const needle = query.trim().toLowerCase();
  const roleOptions = uniqueValues(members.map((member) => member.role));
  const joinedOptions = uniqueValues(members.map((member) => member.joined));
  const { table, filtered, selectedItems, size, setSize, resetFilters } = useLocalList(members, {
    sortBy,
    filter: (row) =>
      (!needle || [row.name, row.handle, row.role, row.email, row.phone].some((text) => text.toLowerCase().includes(needle))) &&
      matchesSelected(row.role, facets.Role) &&
      matchesSelected(row.joined, facets["Joined"]),
  });
  const exportRows = selectedItems.length ? selectedItems : filtered;
  const openModal = (state: "add" | "edit" | "delete", member = members[0]) => {
    setSelected(member);
    setModal(state);
  };
  const toggleMember = (member: Member, checked: boolean) => {
    const next = new Set(table.selectedRowKeys);
    if (checked) next.add(member.id);
    else next.delete(member.id);
    table.onSelectedRowKeysChange(next);
  };

  const columns: ColumnDef<Member>[] = [
    { key: "name", header: "Name", flex: true, render: (row) => <Button variant="unstyled" type="button" className="flex items-center gap-4 text-left" onClick={() => router.push(`/templates/project-template/members/${row.id}`)}><Avatar src={row.avatar} size="md" /><CellTextSubtitle title={row.name} subtitle={row.email} /></Button> },
    { key: "role", header: "Role", width: "w-[220px]", render: (row) => <CellMuted>{row.role}</CellMuted> },
    { key: "assigned", header: "Project Assigned", width: "w-[190px]", render: (row) => <CellMuted>{row.assigned} Project</CellMuted> },
    { key: "phone", header: "Phone", width: "w-[180px]", render: (row) => <CellMuted>{row.phone}</CellMuted> },
    { key: "joined", header: "Joined", sortable: true, width: "w-[200px]", render: (row) => <CellMuted>{row.joined}</CellMuted> },
    { key: "actions", header: "", width: "w-[100px]", render: (row) => <CellActions showKebab={false} actions={["eye", "pen", "trash"]} onAction={(action) => { if (action === "eye") router.push(`/templates/project-template/members/${row.id}`); if (action === "pen") openModal("edit", row); if (action === "trash") openModal("delete", row); }} /> },
  ];

  return (
    <ProjectTemplateShell>
      <div className={projectPageStackClass}>
        <PageTop
          title="Team Member"
          current="Team Members"
          actions={
            <div className="flex gap-4">
              <Button
                variant="tertiary"
                iconLeft={<CloudDownloadLinear size={20} />}
                disabled={!exportRows.length}
                aria-label={`Export ${exportRows.length} ${exportRows.length === 1 ? "member" : "members"} as CSV`}
                onClick={() => downloadCsv(selectedItems.length ? "members-selected.csv" : "members.csv", csvRows(exportRows))}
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
                aria-label="Search team members"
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
              groups={[{ title: "Role", options: roleOptions }, { title: "Joined", options: joinedOptions }]}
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
          <DataTable<Member> locale="en" columns={columns} {...table} color="blue" emptyState={members.length ? "No team members match these filters" : "No team members yet"} />
        ) : table.rows.length ? (
          <div className="flex flex-col gap-4">
            <MemberCards
              members={table.rows}
              isSelected={(member) => table.selectedRowKeys.has(member.id)}
              onToggle={toggleMember}
              onOpen={(member) => router.push(`/templates/project-template/members/${member.id}`)}
              onEdit={(member) => openModal("edit", member)}
              onDelete={(member) => openModal("delete", member)}
            />
            <CardPager {...table} />
          </div>
        ) : (
          <EmptyState size="compact" title={members.length ? "No team members match these filters" : "No team members yet"} description={members.length ? "Clear filters or try another name, role, email, or phone." : "Add a team member to get started."} />
        )}
      </div>
      <TemplateFormModal
        title={modal === "edit" ? "Member Edit" : "Member Add New"}
        open={modal === "add" || modal === "edit"}
        fields={[
          { label: "Name", value: selected.name },
          { label: "Role", value: selected.role },
          { label: "Email", value: selected.email },
          { label: "Phone", value: selected.phone },
        ]}
        onClose={() => setModal(null)}
      />
      <TemplateDeleteDialog open={modal === "delete"} title="Delete Member?" description={`Delete ${selected.name}? This action can't be undone.`} onClose={() => setModal(null)} />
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

function MemberCards({
  members,
  isSelected,
  onToggle,
  onOpen,
  onEdit,
  onDelete,
}: {
  members: Member[];
  isSelected: (member: Member) => boolean;
  onToggle: (member: Member, checked: boolean) => void;
  onOpen: (member: Member) => void;
  onEdit: (member: Member) => void;
  onDelete: (member: Member) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {members.map((member) => (
        <Panel variant="custom" as="article" key={member.id} className="rounded-[20px] border border-fg-grey-200 bg-background p-4">
          <div className="flex items-center justify-between">
            <Checkbox color="blue" checked={isSelected(member)} onChange={(checked) => onToggle(member, checked)} aria-label={`Select ${member.name}`} />
            <CellActions showKebab={false} actions={["eye", "pen", "trash"]} onAction={(action) => { if (action === "eye") onOpen(member); if (action === "pen") onEdit(member); if (action === "trash") onDelete(member); }} />
          </div>
          <Button variant="unstyled" type="button" className="mt-3 flex w-full flex-col items-center text-center" onClick={() => onOpen(member)}>
            <Avatar src={member.avatar} size="lg" />
            <h2 className="mt-3 text-lg font-semibold text-fg-black">{member.name}</h2>
            <p className="mt-1 text-fg-grey-500">{member.role}</p>
          </Button>
          <div className="mt-4 border-t border-fg-grey-200 pt-3">
            <InfoLine label="Email" value={member.email} />
            <InfoLine label="Phone" value={member.phone} />
          </div>
        </Panel>
      ))}
    </div>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return <div className="mt-2 flex items-center justify-between gap-3 text-sm"><span className="text-fg-grey-500">{label}</span><span className="truncate text-fg-black">{value}</span></div>;
}
