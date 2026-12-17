"use client";

import { Panel } from "@aideui/core";
import { ProjectSection } from "@/app/templates/_shared/project-section";
import { useState } from "react";
import { useParams } from "next/navigation";
import { AddCircleLinear, Pen2Linear, TrashBinMinimalisticLinear, UserPlusLinear } from "@aideui/core/icons";
import { Avatar, AvatarGroup, Button, Checkbox, FileCard, ProgressBar, StatusBadge, StyledLink } from "@aideui/core";
import { PageTop, ProjectTemplateShell } from "../../_chrome";
import { activityItems, fileItems, type Priority, type Task } from "../../_data";
import { deleteTask, editTask, useProjectRecords } from "../../_records";
import { projectPageStackClass, projectPanelClass } from "../../_density";
import { TemplateDeleteDialog, TemplateFormModal } from "../../_modals";
import { ProjectLogo } from "../../_logos";

export default function TaskDetailPage() {
  const params = useParams<{ id: string }>();
  const { tasks } = useProjectRecords();
  const task = tasks.find((item) => item.id === params.id);
  if (!task) return <TaskNotFound />;
  return <TaskDetail key={task.id} task={task} />;
}

function TaskNotFound() {
  return (
    <ProjectTemplateShell>
      <div className={projectPageStackClass}>
        <PageTop title="Task Not Found" parent="Overview / Project" current="Not Found" />
        <Panel variant="custom" as="section" className={projectPanelClass}>
          <h2 className="text-xl font-semibold text-fg-black">This task does not exist</h2>
          <p className="mt-2 text-fg-grey-500">The task you are looking for was not found or may have been removed.</p>
          <div className="mt-4"><StyledLink color="blue" href="/templates/project-template/projects">Back to Projects</StyledLink></div>
        </Panel>
      </div>
    </ProjectTemplateShell>
  );
}

function TaskDetail({ task }: { task: Task }) {
  const [checks, setChecks] = useState([true, false, false]);
  const [modal, setModal] = useState<"edit" | "member" | "attachment" | "delete" | null>(null);

  return (
    <ProjectTemplateShell>
      <div className={projectPageStackClass}>
        <PageTop
          title="Task Details"
          parent="Overview / Project"
          current="Task Details"
          actions={<div className="flex gap-4"><Button variant="tertiary" iconLeft={<UserPlusLinear size={18} />} onClick={() => setModal("member")}>Add Member</Button><Button variant="tertiary" iconLeft={<TrashBinMinimalisticLinear size={18} />} onClick={() => setModal("delete")}>Delete</Button><Button iconLeft={<Pen2Linear size={18} />} onClick={() => setModal("edit")}>Edit</Button></div>}
        />

        <section className="grid grid-cols-1 gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-4">
            <ProjectSection className={projectPanelClass} title="General Information">
              <div className="flex items-center gap-3"><ProjectLogo name={task.logo} /><div><h2 className="text-lg font-semibold text-fg-black">{task.name}</h2><p className="text-sm text-fg-grey-500">{task.client}</p></div></div>
              <Info label="Status" value={task.status} />
              <Info label="Due Date" value={task.dueDate} />
              <Info label="Priority" value={task.priority} />
            </ProjectSection>
            <ProjectSection className={projectPanelClass} title="Members" action={<Button variant="tertiary" aria-label="Add member" onClick={() => setModal("member")}><AddCircleLinear size={18} /></Button>}>
              <AvatarGroup overflowCount={task.memberOverflow}>{task.members.map((src, index) => <Avatar key={index} src={src} size="md" />)}</AvatarGroup>
            </ProjectSection>
            <ProjectSection className={projectPanelClass} title="Attachment" action={<Button variant="tertiary" aria-label="Add attachment" onClick={() => setModal("attachment")}><AddCircleLinear size={18} /></Button>}>
              {fileItems.slice(0, 2).map((file) => <FileCard key={file.name} file={{ id: file.name, name: file.name, size: file.size, state: "uploaded" }} />)}
            </ProjectSection>
          </aside>
          <main className="flex flex-col gap-4">
            <ProjectSection className={projectPanelClass} title="Progress">
              <div className="text-4xl font-semibold text-fg-black">{task.progress}%</div>
              <ProgressBar value={task.progress} color={task.progress === 100 ? "green" : task.priority === "High" ? "red" : "yellow"} />
              <div className="flex gap-3"><StatusBadge label={task.priority} color={task.priority === "High" ? "red" : task.priority === "Medium" ? "yellow" : "green"} /><StatusBadge label={task.status} color={task.status === "Finished" ? "green" : task.status === "Not Started" ? "grey" : "yellow"} /></div>
            </ProjectSection>
            <ProjectSection className={projectPanelClass} title="Description"><p className="leading-6 text-fg-grey-700">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Quisque nisl dui, fringilla ac venenatis ut, varius at arcu.</p></ProjectSection>
            <ProjectSection className={projectPanelClass} title="Checklist (local example)">
              {["Wireframe", "Moodboard", "Prototype"].map((item, index) => <Panel variant="custom" key={item} className="flex items-center justify-between rounded-2xl border border-fg-grey-200 p-4"><span className="text-fg-black">{item}</span><Checkbox color="blue" aria-label={item} checked={checks[index]} onChange={checked => setChecks(previous => previous.map((value, i) => i === index ? checked : value))} /></Panel>)}
            </ProjectSection>
            <ProjectSection className={projectPanelClass} title="Activity">
              {activityItems.map((item) => <div key={item.title} className="border-b border-fg-grey-200 py-3"><h3 className="font-semibold text-fg-black">{item.title}</h3><p className="text-sm text-fg-grey-700">{item.body}</p></div>)}
            </ProjectSection>
          </main>
        </section>
      </div>

      <TemplateFormModal
        open={modal === "edit"}
        title="Edit Task"
        fields={[
          { label: "Task Name", placeholder: "Task Name", value: task.name },
          { label: "Priority", placeholder: "Priority", value: task.priority, options: ["Low", "Medium", "High"] },
          { label: "Due Date", placeholder: "21 Oct 2022", value: task.dueDate },
          { label: "Status", placeholder: "Status", value: task.status, options: ["Not Started", "In Progress", "Finished"] },
        ]}
        onSubmit={(values) => editTask(task.id, { name: values["Task Name"], priority: values.Priority as Priority, dueDate: values["Due Date"], status: values.Status as Task["status"] })}
        onClose={() => setModal(null)}
      />
      <TemplateFormModal open={modal === "member"} title="Add Member" fields={[{ label: "Member", placeholder: "Select member" }]} onClose={() => setModal(null)} />
      <TemplateFormModal open={modal === "attachment"} title="Add Attachment" fields={[{ label: "File Name", placeholder: "File name" }]} onClose={() => setModal(null)} />
      <TemplateDeleteDialog open={modal === "delete"} title="Delete Task?" description={`Are you sure you want to delete "${task.name}"?`} onConfirm={() => deleteTask(task.id)} onClose={() => setModal(null)} />
    </ProjectTemplateShell>
  );
}



function Info({ label, value }: { label: string; value: string }) {
  return <div><div className="text-sm text-fg-grey-500">{label}</div><div className="text-fg-black">{value}</div></div>;
}
