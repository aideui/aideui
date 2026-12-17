"use client";

import { ProjectSection } from "@/app/templates/_shared/project-section";
import { Panel as CorePanel } from "@aideui/core";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AddCircleLinear,
  CalendarMinimalisticLinear,
  Pen2Linear,
  
  UserPlusLinear,
} from "@aideui/core/icons";
import {
  Avatar,
  AvatarGroup,
  Button,
  CellActions,
  CellMuted,
  FileCard,
  FileTypeIcon,
  ProgressBar,
  StatusBadge,
  StyledLink,
  TabBar,
  TextField,
} from "@aideui/core";
import type { StatusBadgeColor } from "@aideui/core";
import { PageTop, ProjectTemplateShell } from "../../_chrome";
import { activityItems, fileItems, members, type Priority, type Project, type ProjectStatus, type Task } from "../../_data";
import { addTask, editProject, useProjectRecords } from "../../_records";
import { projectPageStackClass, projectPanelClass } from "../../_density";
import { TemplateDeleteDialog, TemplateFormModal } from "../../_modals";
import { ProjectLogo } from "../../_logos";
import { MagnifierBoldIcon } from "@solar-icons/react";

const statusColors: Record<ProjectStatus, StatusBadgeColor> = {
  "In Progress": "yellow",
  Draft: "grey",
  Blocked: "red",
  Completed: "green",
};

const projectStatuses: ProjectStatus[] = ["In Progress", "Draft", "Blocked", "Completed"];
const taskPriorities: Priority[] = ["Low", "Medium", "High"];

const detailTabs = [
  { label: "Overview", value: "overview" },
  { label: "Task", value: "task" },
  { label: "Attachment", value: "attachment" },
  { label: "Teams", value: "teams" },
] as const;

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const { projects, tasks } = useProjectRecords();
  const project = projects.find((item) => item.id === params.id);
  if (!project) return <ProjectNotFound />;
  return <ProjectDetail key={project.id} project={project} tasks={tasks} />;
}

function ProjectNotFound() {
  return (
    <ProjectTemplateShell>
      <div className={projectPageStackClass}>
        <PageTop title="Project Not Found" parent="Overview / Project" current="Not Found" />
        <CorePanel variant="custom" as="section" className={projectPanelClass}>
          <h2 className="text-xl font-semibold text-fg-black">This project does not exist</h2>
          <p className="mt-2 text-fg-grey-500">The project you are looking for was not found or may have been removed.</p>
          <div className="mt-4"><StyledLink color="blue" href="/templates/project-template/projects">Back to Projects</StyledLink></div>
        </CorePanel>
      </div>
    </ProjectTemplateShell>
  );
}

function ProjectDetail({ project, tasks }: { project: Project; tasks: Task[] }) {
  const router = useRouter();
  const [tab, setTab] = useState("overview");
  const [taskQuery, setTaskQuery] = useState("");
  const [attachmentQuery, setAttachmentQuery] = useState("");
  const projectTasks = tasks.filter((task) => task.projectId === project.id);
  const visibleTasks = filterByText(projectTasks, taskQuery, (task) => task.name);
  const visibleAttachments = filterByText(attachmentRows, attachmentQuery, (file) => file.name);
  const [newTaskStatus, setNewTaskStatus] = useState<Task["status"]>("Not Started");
  const [modal, setModal] = useState<"edit" | "task" | "member" | "attachment" | "date" | "delete" | null>(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [postedComments, setPostedComments] = useState<{ id: number; text: string; postedAt: string }[]>([]);
  const postComment = () => {
    const text = commentDraft.trim();
    if (!text) return;
    setPostedComments((current) => [...current, { id: current.length + 1, text, postedAt: new Date().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }) }]);
    setCommentDraft("");
  };
  const openAddTask = (status: Task["status"] = "Not Started") => {
    setNewTaskStatus(status);
    setModal("task");
  };

  return (
    <ProjectTemplateShell>
      <div className={projectPageStackClass}>
        <PageTop
          title="Project Details"
          parent="Overview / Project"
          current="Project Details"
          actions={
            <div className="flex items-center gap-4">
              <Button variant="tertiary" iconLeft={<AddCircleLinear size={18} />} onClick={() => setModal("member")}>Invite</Button>
              <Button iconLeft={<Pen2Linear size={18} />} onClick={() => setModal("edit")}>Edit</Button>
            </div>
          }
        />

        <section className="rounded-[24px] bg-fg-grey-50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <ProjectLogo name={project.logo} size="lg" />
              <div>
                <h2 className="text-3xl font-semibold text-fg-black">{project.name.replace("...", "orm")}</h2>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <StatusBadge label={project.status} color={statusColors[project.status]} />
                  <AvatarGroup overflowCount={project.memberOverflow}>
                    {project.members.map((src, index) => <Avatar key={index} src={src} size="sm" />)}
                  </AvatarGroup>
                  <Button variant="tertiary" iconLeft={<UserPlusLinear size={18} />} onClick={() => setModal("member")}>Invite</Button>
                </div>
              </div>
            </div>
            <Button variant="tertiary" iconLeft={<CalendarMinimalisticLinear size={18} />} onClick={() => setModal("date")}>{project.dueDate}</Button>
          </div>
        </section>

        <TabBar
          color="blue"
          surface="page"
          className="overflow-x-auto"
          tabs={detailTabs.map((item) => ({ label: item.label, active: tab === item.value }))}
          onChange={(index) => setTab(detailTabs[index]?.value ?? "overview")}
        />

        {tab === "overview" && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
            <aside className="flex flex-col gap-4">
              <ProjectSection className={projectPanelClass} title="General Information">
                <Info label="Status" value={project.status} />
                <Info label="Client" value={project.client} />
                <Info label="Budget" value={project.budget} />
                <Info label="Due Date" value={project.dueDate} />
              </ProjectSection>
              <ProjectSection className={projectPanelClass} title="Teams" action={<Button variant="tertiary" aria-label="Add member" onClick={() => setModal("member")}><AddCircleLinear size={18} /></Button>}>
                {members.slice(0, 4).map((member) => (
                  <Button variant="unstyled" key={member.id} type="button" onClick={() => router.push(`/templates/project-template/members/${member.id}`)} className="flex items-center gap-3 py-2 text-left">
                    <Avatar src={member.avatar} size="sm" />
                    <div>
                      <div className="font-semibold text-fg-black">{member.name}</div>
                      <div className="text-sm text-fg-grey-500">{member.role}</div>
                    </div>
                  </Button>
                ))}
              </ProjectSection>
              <ProjectSection className={projectPanelClass} title="Attachment" action={<Button variant="tertiary" aria-label="Add attachment" onClick={() => setModal("attachment")}><AddCircleLinear size={18} /></Button>}>
                {fileItems.map((file, index) => <FileCard key={index} file={{ id: file.name, name: file.name, size: file.size, state: "uploaded" }} />)}
              </ProjectSection>
            </aside>
            <main className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Metric title="Progress" value={project.spent} progress={project.progress} />
                <Metric title="Budget Spent" value={project.spent} progress={project.progress} color="red" />
              </div>
              <ProjectSection className={projectPanelClass} title="Description"><p className="leading-6 text-fg-grey-700">{project.description} Lorem ipsum dolor sit amet, consectetur adipiscing elit. Quisque nisl dui, fringilla ac venenatis ut, varius at arcu.</p></ProjectSection>
              <ProjectSection className={projectPanelClass} title="Activity"><ActivityList /></ProjectSection>
              <ProjectSection className={projectPanelClass} title="Comments">
                {members.slice(0, 2).map((member, index) => (
                  <div key={member.id} className="flex gap-3 rounded-xl border border-fg-grey-200 p-3">
                    <Avatar src={member.avatar} size="sm" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-fg-black">{member.name}</h4>
                        <span className="text-sm text-fg-grey-500">{index === 0 ? "25 Jan 2022 08:30" : "23 Jan 2022 14:00"}</span>
                      </div>
                      <p className="mt-1 text-sm text-fg-grey-700">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere erat a ante.</p>
                    </div>
                  </div>
                ))}
                {postedComments.map((comment) => (
                  <div key={comment.id} className="rounded-xl border border-fg-grey-200 p-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-fg-black">You</h4>
                      <span className="text-sm text-fg-grey-500">{comment.postedAt}</span>
                    </div>
                    <p className="mt-1 text-sm text-fg-grey-700">{comment.text}</p>
                  </div>
                ))}
                <TextField placeholder="Write a comment..." value={commentDraft} onChange={setCommentDraft} />
                <Button className="self-end" disabled={!commentDraft.trim()} onClick={postComment}>Post Comment</Button>
              </ProjectSection>
            </main>
          </div>
        )}

        {tab === "task" && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="max-w-[360px]">
                <TextField placeholder="Search tasks..." value={taskQuery} onChange={setTaskQuery} iconLeft={<MagnifierBoldIcon size={18} color={"var(--fg-grey-800)"} />} />
              </div>
              <div className="flex items-center gap-4">
                <Button variant="tertiary" aria-label="Add task" onClick={() => openAddTask()}><AddCircleLinear size={18} /></Button>
                <Button iconLeft={<Pen2Linear size={18} />} onClick={() => setModal("edit")}>Edit</Button>
              </div>
            </div>
            <KanbanBoard tasks={visibleTasks} emptyLabel={taskQuery.trim() ? "No tasks match your search." : "No tasks in this project yet."} onOpenTask={(task) => router.push(`/templates/project-template/tasks/${task.id}`)} onAddTask={openAddTask} />
          </div>
        )}

        {tab === "attachment" && (
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <div className="max-w-[360px]"><TextField placeholder="Search attachments..." value={attachmentQuery} onChange={setAttachmentQuery} iconLeft={<MagnifierBoldIcon size={18} color={"var(--fg-grey-800)"} />} /></div>
              <div className="flex items-center gap-4">
                <CellMuted>{visibleAttachments.length} {visibleAttachments.length === 1 ? "file" : "files"}</CellMuted>
                <Button iconLeft={<AddCircleLinear size={18} />} onClick={() => setModal("attachment")}>Upload</Button>
              </div>
            </div>
            {visibleAttachments.length === 0 ? (
              <p className="py-10 text-center text-fg-grey-500">No attachments match your search.</p>
            ) : (
              <div className="grid grid-cols-3 gap-4">
                {visibleAttachments.map((file) => <AttachmentTile key={file.name} file={file} onDelete={() => setModal("delete")} />)}
              </div>
            )}
          </div>
        )}

        {tab === "teams" && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <KanbanBoard tasks={projectTasks} emptyLabel="No tasks in this project yet." onOpenTask={(task) => router.push(`/templates/project-template/tasks/${task.id}`)} onAddTask={openAddTask} compact />
            <TeamDrawer onAddMember={() => setModal("member")} />
          </div>
        )}
      </div>

      <TemplateFormModal
        title="Edit Project"
        open={modal === "edit"}
        fields={[
          { label: "Name", placeholder: "Name", value: project.name },
          { label: "Status", placeholder: "Selected", value: project.status, options: projectStatuses },
          { label: "Date", placeholder: "24 Feb 2024", value: project.dueDate },
          { label: "Budget", placeholder: "$40,000.00", value: project.budget },
        ]}
        onSubmit={(values) => editProject(project.id, { name: values.Name, status: values.Status as ProjectStatus, dueDate: values.Date, budget: values.Budget })}
        onClose={() => setModal(null)}
      />
      <TemplateFormModal
        title="Edit Date"
        open={modal === "date"}
        fields={[{ label: "Date", placeholder: "24 Feb 2024", value: project.dueDate }]}
        onSubmit={(values) => editProject(project.id, { dueDate: values.Date })}
        onClose={() => setModal(null)}
      />
      <TemplateFormModal
        title="Add Task"
        open={modal === "task"}
        fields={[
          { label: "Task Name", placeholder: "Task Name" },
          { label: "Priority", placeholder: "Selected", options: taskPriorities },
          { label: "Due Date", placeholder: "21 Oct 2022" },
        ]}
        onSubmit={(values) => {
          const error = addTask(project.id, { name: values["Task Name"], priority: values.Priority as Priority, dueDate: values["Due Date"], status: newTaskStatus });
          if (!error) setTaskQuery("");
          return error;
        }}
        onClose={() => setModal(null)}
      />
      <TemplateFormModal title="Add Member" open={modal === "member"} fields={[{ label: "Member", placeholder: "Select member" }]} onClose={() => setModal(null)} />
      <TemplateFormModal title="Add Attachment" open={modal === "attachment"} fields={[{ label: "File Name", placeholder: "File name" }]} onClose={() => setModal(null)} />
      <TemplateDeleteDialog open={modal === "delete"} title="Delete Attachment?" description="Are you sure you want to delete this attachment?" onClose={() => setModal(null)} />
    </ProjectTemplateShell>
  );
}



function Info({ label, value }: { label: string; value: string }) {
  return <div><div className="text-sm text-fg-grey-500">{label}</div><div className="mt-0.5 text-fg-black">{value}</div></div>;
}

function Metric({ title, value, progress, color = "blue" }: { title: string; value: string; progress: number; color?: "blue" | "red" }) {
  return <ProjectSection className={projectPanelClass} title={title}><CellMuted>2 Jul - Today</CellMuted><div className="text-3xl font-semibold text-fg-black">{value}</div><ProgressBar value={progress} color={color} /><div className="flex justify-between text-sm"><span className="font-semibold text-fg-green-500">10%</span><span className="text-fg-grey-500">+150 today</span></div></ProjectSection>;
}

function ActivityList() {
  return <div className="relative flex flex-col gap-5 border-l border-dashed border-fg-grey-300 pl-5">{activityItems.map((item) => <div key={item.title} className="relative"><span className="absolute -left-[27px] top-1 size-3 rounded-full border-2 border-fg-blue-100 bg-fg-blue" /><div className="flex justify-between"><h4 className="font-semibold text-fg-black">{item.title}</h4><span className="text-sm text-fg-grey-500">{item.time}</span></div><p className="mt-1 text-sm text-fg-grey-700"><span className="font-semibold text-fg-blue">Jay Parker</span> {item.body.replace("Jay Parker ", "")}</p></div>)}</div>;
}

const boardGroups = [
  { title: "To Do", status: "Not Started", tone: "grey" },
  { title: "In Progress", status: "In Progress", tone: "yellow" },
  { title: "Done", status: "Finished", tone: "green" },
] as const;

function filterByText<T>(items: T[], query: string, getText: (item: T) => string) {
  const needle = query.trim().toLowerCase();
  return needle ? items.filter((item) => getText(item).toLowerCase().includes(needle)) : items;
}

function KanbanBoard({ tasks: boardTasks, emptyLabel, onOpenTask, onAddTask, compact = false }: { tasks: Task[]; emptyLabel: string; onOpenTask: (task: Task) => void; onAddTask: (status: Task["status"]) => void; compact?: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      {boardTasks.length === 0 && <p className="py-6 text-center text-fg-grey-500">{emptyLabel}</p>}
      <div className={`grid grid-cols-1 gap-4 ${compact ? "sm:grid-cols-2 2xl:grid-cols-3" : "sm:grid-cols-3"}`}>
        {boardGroups.map((group) => {
          const groupTasks = boardTasks.filter((task) => task.status === group.status);
          return (
            <section key={group.title} className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-fg-black">{group.title} ({groupTasks.length})</h3>
                <Button variant="tertiary" aria-label={`Add task to ${group.title}`} onClick={() => onAddTask(group.status)}><AddCircleLinear size={18} /></Button>
              </div>
              {groupTasks.map((task) => <TaskBoardCard key={task.id} task={task} tone={group.tone} onOpen={() => onOpenTask(task)} />)}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function TaskBoardCard({ task, tone, onOpen }: { task: Task; tone: "grey" | "yellow" | "green"; onOpen: () => void }) {
  const progressColor = task.progress === 100 ? "green" : task.priority === "High" ? "red" : "yellow";
  return (
    <CorePanel variant="custom" as="article" className="rounded-[20px] border border-fg-grey-200 bg-background p-4">
      <div className="flex items-start justify-between">
        <StatusBadge label={task.priority} color={task.priority === "High" ? "red" : task.priority === "Medium" ? "yellow" : "green"} />
        <CellActions showKebab={false} actions={["pen"]} onAction={onOpen} />
      </div>
      <Button variant="unstyled" type="button" className="mt-3 text-left" onClick={onOpen}>
        <h4 className="text-lg font-semibold text-fg-black">{task.name.replace("...", "")}</h4>
        <p className="mt-1 text-sm leading-5 text-fg-grey-500">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent vel hendrerit ipsum.</p>
      </Button>
      <div className="mt-3">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="text-fg-grey-500">Progress</span>
          <span className={`font-semibold ${tone === "green" ? "text-fg-green-500" : tone === "grey" ? "text-fg-grey-500" : "text-fg-yellow"}`}>{task.progress}%</span>
        </div>
        <ProgressBar value={task.progress} color={progressColor} />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <AvatarGroup overflowCount={task.memberOverflow}>{task.members.slice(0, 3).map((src, index) => <Avatar key={index} src={src} size="sm" />)}</AvatarGroup>
        <span className="text-sm text-fg-grey-500">{task.dueDate}</span>
      </div>
    </CorePanel>
  );
}

const attachmentRows = [
  ...fileItems,
  { name: "Project Presentation.ppt", size: "100 KB", type: "ppt" },
  { name: "Photo Material.zip", size: "100 KB", type: "zip" },
  { name: "Brainstorming.pdf", size: "100 KB", type: "pdf" },
  { name: "Marketing Material.ppt", size: "100 KB", type: "ppt" },
  { name: "Pitching Template.ppt", size: "100 KB", type: "ppt" },
  { name: "New Logo.fig", size: "100 KB", type: "fig" },
  { name: "Project Alpha.pdf", size: "100 KB", type: "pdf" },
  { name: "Promo Banner.ppt", size: "100 KB", type: "ppt" },
];

function AttachmentTile({ file, onDelete }: { file: { name: string; size: string }; onDelete: () => void }) {
  return (
    <CorePanel variant="custom" className="flex items-center justify-between rounded-2xl border border-fg-grey-200 bg-background p-4">
      <div className="flex items-center gap-3">
        <FileTypeIcon fileName={file.name} />
        <div>
          <div className="font-semibold text-fg-black">{file.name}</div>
          <div className="text-sm text-fg-grey-500">{file.size}</div>
        </div>
      </div>
      <CellActions showKebab={false} actions={["trash"]} onAction={onDelete} />
    </CorePanel>
  );
}

function TeamDrawer({ onAddMember }: { onAddMember: () => void }) {
  return (
    <CorePanel variant="custom" as="aside" className={projectPanelClass}>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-fg-black">Members</h3>
        <Button variant="tertiary" aria-label="Add member" onClick={onAddMember}><AddCircleLinear size={18} /></Button>
      </div>
      <div className="flex flex-col gap-4">
        {members.map((member) => (
          <div key={member.id} className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar src={member.avatar} size="sm" />
              <div>
                <div className="font-semibold text-fg-black">{member.name}</div>
                <div className="text-sm text-fg-grey-500">{member.role}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <Button className="mt-5 w-full" iconLeft={<UserPlusLinear size={18} />} onClick={onAddMember}>Add Member</Button>
    </CorePanel>
  );
}
