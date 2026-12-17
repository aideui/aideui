"use client";

import { KpiMetrics } from "@/blocks/kpi-metrics/kpi-metrics";
import { useState } from "react";
import { ProjectFormModal, createProjectFromForm } from "../_project-form";
import { useRouter } from "next/navigation";
import { AddCircleLinear, FolderOpenLinear } from "@aideui/core/icons";
import { Avatar, AvatarGroup, Button, ProgressBar, StatusBadge } from "@aideui/core";
import { PageTop, ProjectTemplateShell } from "../_chrome";
import { clients, members } from "../_data";
import { useProjectRecords } from "../_records";
import { projectPageStackClass } from "../_density";
import { ProjectLogo } from "../_logos";

export default function ProjectTemplateOverviewPage() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const { projects, tasks } = useProjectRecords();
  return (
    <ProjectTemplateShell>
      <div className={projectPageStackClass}>
        <PageTop title="Overview" current="Overview" actions={<Button iconLeft={<AddCircleLinear size={18} />} onClick={() => setCreating(true)}>New Project</Button>} />
        <KpiMetrics
          variant="plain"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          metrics={[
            { id: "projects", title: "Total Project", value: String(projects.length) },
            { id: "clients", title: "Client", value: String(clients.length) },
            { id: "members", title: "Team Member", value: String(members.length) },
            { id: "tasks", title: "Task", value: String(tasks.length) },
          ]}
        />
        {projects.length === 0 && <p role="status">No projects yet. Choose New Project to get started.</p>}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {projects.slice(0, 6).map((project) => (
            <Button variant="unstyled" key={project.id} type="button" onClick={() => router.push(`/templates/project-template/projects/${project.id}`)} className="rounded-[20px] border border-fg-grey-200 bg-background p-4 text-left">
              <div className="flex items-center justify-between"><ProjectLogo name={project.logo} /><StatusBadge label={project.status} color={project.status === "Completed" ? "green" : project.status === "Blocked" ? "red" : project.status === "Draft" ? "grey" : "yellow"} /></div>
              <h2 className="mt-3 text-lg font-semibold text-fg-black">{project.name}</h2>
              <p className="mt-1 text-fg-grey-500">{project.client}</p>
              <div className="mt-3"><ProgressBar value={project.progress} color={project.status === "Completed" ? "green" : project.status === "Blocked" ? "red" : "blue"} /></div>
              <div className="mt-3 flex items-center justify-between"><AvatarGroup overflowCount={project.memberOverflow}>{project.members.map((src, index) => <Avatar key={index} src={src} size="sm" />)}</AvatarGroup><FolderOpenLinear size={18} color={"var(--fg-grey-800)"} /></div>
            </Button>
          ))}
        </section>
      </div>
      <ProjectFormModal mode="add" open={creating} onClose={() => setCreating(false)} onSubmit={createProjectFromForm} />
    </ProjectTemplateShell>
  );
}
