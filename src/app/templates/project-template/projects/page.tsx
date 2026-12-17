"use client";

import { KpiMetrics } from "@/blocks/kpi-metrics/kpi-metrics";
import { Panel } from "@aideui/core";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AddCircleLinear,
  CloudDownloadLinear,
} from "@aideui/core/icons";
import {
  Avatar,
  AvatarGroup,
  Button,
  ButtonGroup,
  CellActions,
  CellMuted,
  CellText,
  DataTable,
  EmptyState,
  Pagination,
  ProgressBar,
  StatusBadge,
  ToolbarPillTabs,
  ToolbarShowSelect,
} from "@aideui/core";
import type { ColumnDef, StatusBadgeColor } from "@aideui/core";
import { PageTop, ProjectTemplateShell } from "../_chrome";
import type { Project, ProjectStatus } from "../_data";
import { deleteProject, editProject, useProjectRecords } from "../_records";
import { projectPageStackClass } from "../_density";
import { TemplateDeleteDialog } from "../_modals";
import { ProjectFormModal, createProjectFromForm } from "../_project-form";
import { ProjectLogo } from "../_logos";
import { downloadCsv } from "../../_shared/download-csv";
import { useLocalList } from "../../_shared/use-local-list";
import { matchesSelected, ProjectFacetButton, uniqueValues, type FacetMap } from "../_filters";

const statusColors: Record<ProjectStatus, StatusBadgeColor> = {
  "In Progress": "yellow",
  Draft: "grey",
  Blocked: "red",
  Completed: "green",
};

const statusTabs = ["All Status", "In Progress", "Completed", "Blocked"] as const;

type ModalState = "add" | "edit" | "delete" | null;

const pageSizes = [5, 10, 25, 50].map((size) => ({ label: String(size), value: String(size) }));
const dateValue = (text: string) => Date.parse(text) || 0;
const amountValue = (text: string) => Number(text.replace(/[^0-9.-]/g, "")) || 0;
const sortBy: Record<string, (row: Project) => string | number> = {
  dueDate: (row) => dateValue(row.dueDate),
  budget: (row) => amountValue(row.budget),
  status: (row) => row.status,
};
const csvRows = (rows: Project[]) =>
  rows.map(({ id, name, client, dueDate, budget, spent, progress, status }) => ({ id, name, client, dueDate, budget, spent, progress, status }));

export default function ProjectTemplatePage() {
  const router = useRouter();
  const [activeStatus, setActiveStatus] = useState<(typeof statusTabs)[number]>("All Status");
  const [view, setView] = useState<"table" | "card">("table");
  const [modal, setModal] = useState<ModalState>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [facets, setFacets] = useState<FacetMap>({});
  const { projects, tasks } = useProjectRecords();
  const selectedProject = projects.find((project) => project.id === selectedId);
  const clientOptions = uniqueValues(projects.map((project) => project.client));
  const dueDateOptions = uniqueValues(projects.map((project) => project.dueDate));

  const { table, filtered, selectedItems, size, setSize, resetFilters } = useLocalList(projects, {
    sortBy,
    filter: (project) =>
      (activeStatus === "All Status" || project.status === activeStatus) &&
      matchesSelected(project.client, facets.Client) &&
      matchesSelected(project.dueDate, facets["Due date"]),
  });
  const exportRows = selectedItems.length ? selectedItems : filtered;

  const openModal = (state: ModalState, project?: Project) => {
    setSelectedId(project?.id ?? null);
    setModal(state);
  };
  const closeModal = () => setModal(null);
  const linkedTaskCount = selectedProject ? tasks.filter((task) => task.projectId === selectedProject.id).length : 0;

  const columns: ColumnDef<Project>[] = [
    {
      key: "name",
      header: "Project Name",
      flex: true,
      render: (row) => (
        <Button variant="unstyled"
          type="button"
          onClick={() => router.push(`/templates/project-template/projects/${row.id}`)}
          className="flex items-center gap-4 text-left"
        >
          <ProjectLogo name={row.logo} />
          <CellText>{row.name}</CellText>
        </Button>
      ),
    },
    { key: "client", header: "Client", width: "w-[180px]", render: (row) => <CellMuted>{row.client}</CellMuted> },
    { key: "dueDate", header: "Due Date", sortable: true, width: "w-[180px]", render: (row) => <CellMuted>{row.dueDate}</CellMuted> },
    {
      key: "members",
      header: "Contributor",
      width: "w-[180px]",
      render: (row) => (
        <AvatarGroup overflowCount={row.memberOverflow}>
          {row.members.map((src, index) => <Avatar key={index} src={src} size="sm" />)}
        </AvatarGroup>
      ),
    },
    { key: "budget", header: "Budget", sortable: true, width: "w-[180px]", render: (row) => <CellText>{row.budget}</CellText> },
    { key: "status", header: "Status", sortable: true, width: "w-[150px]", render: (row) => <StatusBadge label={row.status} color={statusColors[row.status]} /> },
    {
      key: "action",
      header: "",
      width: "w-[104px]",
      render: (row) => (
        <CellActions showKebab={false}
          actions={["eye", "pen", "trash"]}
          onAction={(action) => {
            if (action === "eye") router.push(`/templates/project-template/projects/${row.id}`);
            if (action === "pen") openModal("edit", row);
            if (action === "trash") openModal("delete", row);
          }}
        />
      ),
    },
  ];

  return (
    <ProjectTemplateShell>
      <div className={projectPageStackClass}>
        <PageTop
          title="Project"
          current="Project"
          actions={
            <div className="flex items-center gap-4">
              <Button
                variant="tertiary"
                iconLeft={<CloudDownloadLinear size={20} />}
                disabled={!exportRows.length}
                aria-label={`Export ${exportRows.length} ${exportRows.length === 1 ? "project" : "projects"} as CSV`}
                onClick={() => downloadCsv(selectedItems.length ? "projects-selected.csv" : "projects.csv", csvRows(exportRows))}
              >
                {selectedItems.length ? `Export ${selectedItems.length} selected` : "Export"}
              </Button>
              <Button iconLeft={<AddCircleLinear size={20} />} onClick={() => openModal("add")}>Add New</Button>
            </div>
          }
        />

        <KpiMetrics
          variant="plain"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          metrics={[
            { id: "total", title: "Total Project", value: String(projects.length) },
            { id: "in-progress", title: "In Progress", value: String(projects.filter((project) => project.status === "In Progress").length) },
            { id: "completed", title: "Completed", value: String(projects.filter((project) => project.status === "Completed").length) },
            { id: "blocked", title: "Blocked", value: String(projects.filter((project) => project.status === "Blocked").length) },
          ]}
        />

        <div className="h-px bg-fg-grey-200" />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <ToolbarPillTabs
            color="blue"
            tabs={statusTabs.map((label) => ({ label, active: label === activeStatus }))}
            onChange={(index) => {
              setActiveStatus(statusTabs[index]);
              resetFilters();
            }}
          />
          <div className="flex flex-wrap items-center gap-4">
            <ButtonGroup
              color="blue"
              shape="pill"
              activeIndex={view === "table" ? 0 : 1}
              items={[{ label: "Table" }, { label: "Card" }]}
              onChange={(index) => setView(index === 0 ? "table" : "card")}
            />
            <ProjectFacetButton
              groups={[{ title: "Client", options: clientOptions }, { title: "Due date", options: dueDateOptions }]}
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
          <DataTable<Project>
            locale="en"
            columns={columns}
            {...table}
            emptyState={projects.length ? "No projects match these filters" : "No projects yet"}
            color="blue"
            checkboxColor="blue"
          />
        ) : table.rows.length ? (
          <div className="flex flex-col gap-4">
            <ProjectCardGrid projects={table.rows} onEdit={(project) => openModal("edit", project)} onDelete={(project) => openModal("delete", project)} />
            <CardPager {...table} />
          </div>
        ) : (
          <EmptyState
            size="compact"
            title={projects.length ? "No projects match these filters" : "No projects yet"}
            description={projects.length ? "Clear filters or choose another status to see projects." : "Add a project to get started."}
          />
        )}
      </div>

      <ProjectFormModal
        mode="add"
        open={modal === "add"}
        onClose={closeModal}
        onSubmit={(values) => {
          const result = createProjectFromForm(values);
          if (typeof result !== "string") {
            setActiveStatus("All Status");
            resetFilters();
          }
          return result;
        }}
      />
      <ProjectFormModal
        key={selectedProject?.id}
        mode="edit"
        open={modal === "edit" && !!selectedProject}
        project={selectedProject}
        onClose={closeModal}
        onSubmit={(values) => {
          if (!selectedProject) return "Project no longer exists.";
          return editProject(selectedProject.id, {
            name: values["Project Name"],
            dueDate: values["Due Date"],
            budget: values.Budget,
            description: values.Description ?? "",
          });
        }}
      />
      <TemplateDeleteDialog
        open={modal === "delete" && !!selectedProject}
        title="Delete Project?"
        description={`Are you sure you want to delete ${selectedProject?.name ?? "this project"}? ${linkedTaskCount} linked ${linkedTaskCount === 1 ? "task" : "tasks"} will also be deleted. This action can't be undone.`}
        onClose={closeModal}
        onConfirm={() => {
          if (!selectedProject) return "Project no longer exists.";
          return deleteProject(selectedProject.id);
        }}
      />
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

function ProjectCardGrid({
  projects,
  onEdit,
  onDelete,
}: {
  projects: Project[];
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
}) {
  const router = useRouter();

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {projects.map((project) => (
        <Panel variant="custom" as="article" key={project.id} className="rounded-[20px] border border-fg-grey-200 bg-background p-4">
          <div className="flex items-start justify-between">
            <ProjectLogo name={project.logo} />
            <CellActions showKebab={false}
              actions={["eye", "pen", "trash"]}
              onAction={(action) => {
                if (action === "eye") router.push(`/templates/project-template/projects/${project.id}`);
                if (action === "pen") onEdit(project);
                if (action === "trash") onDelete(project);
              }}
            />
          </div>
          <Button variant="unstyled" type="button" className="mt-3 text-left" onClick={() => router.push(`/templates/project-template/projects/${project.id}`)}>
            <h2 className="text-xl font-semibold text-fg-black">{project.name}</h2>
            <p className="mt-1 text-sm text-fg-grey-500">{project.client}</p>
          </Button>
          <div className="mt-3 flex items-center justify-between">
            <StatusBadge label={project.status} color={statusColors[project.status]} />
            <span className="text-sm text-fg-grey-500">{project.dueDate}</span>
          </div>
          <div className="mt-3">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-fg-grey-500">Progress</span>
              <span className="font-semibold text-fg-black">{project.progress}%</span>
            </div>
            <ProgressBar value={project.progress} color={project.status === "Blocked" ? "red" : project.status === "Completed" ? "green" : "blue"} />
          </div>
          <div className="mt-3 flex items-center justify-between">
            <AvatarGroup overflowCount={project.memberOverflow}>
              {project.members.map((src, index) => <Avatar key={index} src={src} size="sm" />)}
            </AvatarGroup>
            <span className="font-semibold text-fg-black">{project.budget}</span>
          </div>
        </Panel>
      ))}
    </div>
  );
}
