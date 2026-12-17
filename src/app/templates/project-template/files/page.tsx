"use client";

import { useRef, useState } from "react";
import { AddCircleLinear } from "@aideui/core/icons";
import { Button, CellActions, DataTable, FileTypeIcon, ToolbarShowSelect } from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { PageTop, ProjectTemplateShell } from "../_chrome";
import { fileItems, projects } from "../_data";
import { projectPageStackClass } from "../_density";
import { TemplateDeleteDialog, TemplateFormModal } from "../_modals";
import { useLocalList } from "../../_shared/use-local-list";
import { matchesSelected, ProjectFacetButton, uniqueValues, type FacetMap } from "../_filters";

type FileRow = { id: string; name: string; project: string; size: string; added: string };

const initialRows: FileRow[] = fileItems.flatMap((file, index) => projects.slice(0, 3).map((project) => ({
  id: `${file.name}-${project.id}`,
  name: file.name,
  project: project.name,
  size: file.size,
  added: `${12 + index} Dec 2023`,
})));

const pageSizes = [5, 10, 25, 50].map((size) => ({ label: String(size), value: String(size) }));
const sortBy: Record<string, (row: FileRow) => string | number> = {
  added: (row) => Date.parse(row.added) || 0,
};

export default function FilesPage() {
  const [rows, setRows] = useState(initialRows);
  const [adding, setAdding] = useState(false);
  const [detail, setDetail] = useState<FileRow | null>(null);
  const [deleting, setDeleting] = useState<FileRow | null>(null);
  const nextId = useRef(0);
  const [facets, setFacets] = useState<FacetMap>({});
  const projectOptions = uniqueValues(rows.map((row) => row.project));
  const addedOptions = uniqueValues(rows.map((row) => row.added));
  const { table, size, setSize, resetFilters } = useLocalList(rows, {
    sortBy,
    filter: (row) => matchesSelected(row.project, facets.Project) && matchesSelected(row.added, facets["Added"]),
  });
  const columns: ColumnDef<FileRow>[] = [
    { key: "name", header: "File Name", flex: true, render: (row) => <span className="flex items-center gap-3"><FileTypeIcon fileName={row.name} /> <span>{row.name}</span></span> },
    { key: "project", header: "Project", width: "w-[240px]", render: (row) => row.project },
    { key: "size", header: "Size", width: "w-[140px]", render: (row) => row.size },
    { key: "added", header: "Added", sortable: true, width: "w-[180px]", render: (row) => row.added },
    { key: "actions", header: "", width: "w-[100px]", render: row => (
      <CellActions showKebab={false} actions={["eye", "trash"]} onAction={action => {
        if (action === "eye") setDetail(row);
        if (action === "trash") setDeleting(row);
      }} />
    ) },
  ];
  return (
    <ProjectTemplateShell>
      <div className={projectPageStackClass}>
        <PageTop title="File Manager" current="File Manager" actions={<Button iconLeft={<AddCircleLinear size={18} />} onClick={() => setAdding(true)}>Add File</Button>} />
        <p className="text-sm text-fg-grey-700">Demo file list. Only file details are kept on this page. Nothing is uploaded.</p>
        <div className="flex flex-wrap justify-end gap-4">
          <ProjectFacetButton
            groups={[{ title: "Project", options: projectOptions }, { title: "Added", options: addedOptions }]}
            value={facets}
            onApply={(next) => {
              setFacets(next);
              resetFilters();
            }}
          />
          <ToolbarShowSelect locale="en" value={String(size)} options={pageSizes} onChange={(next) => setSize(Number(next))} />
        </div>
        <DataTable<FileRow> locale="en" columns={columns} {...table} showCheckbox={false} color="blue" emptyState={rows.length ? "No files match these filters" : "No files yet"} />
      </div>
      <TemplateFormModal
        title="Add File"
        open={adding}
        fields={[
          { label: "File Name", placeholder: "Wireframe.doc" },
          { label: "Project", options: projects.map(project => project.name) },
        ]}
        submitLabel="Add File"
        onSubmit={values => {
          const id = `local-file-${++nextId.current}`;
          const added = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
          const item = { id, name: values["File Name"], project: values.Project, added, size: "—" };
          setRows(current => [item, ...current]);
          setFacets({});
          resetFilters();
        }}
        onClose={() => setAdding(false)}
      />
      {detail && (
        <TemplateFormModal title="File Details" open onClose={() => setDetail(null)} fields={[
          { label: "File Name", value: detail.name },
          { label: "Project", value: detail.project },
          { label: "Size", value: detail.size },
          { label: "Added", value: detail.added },
        ]} />
      )}
      {deleting && (
        <TemplateDeleteDialog
          open
          title="Remove File?"
          description={`Remove "${deleting.name}" from ${deleting.project} in this demo?`}
          onConfirm={() => setRows(current => current.filter(row => row.id !== deleting.id))}
          onClose={() => setDeleting(null)}
        />
      )}
    </ProjectTemplateShell>
  );
}
