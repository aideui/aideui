"use client";

import { Panel } from "@aideui/core";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Avatar, Button, DataTable, StyledLink, TabBar } from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { KpiMetrics } from "@/blocks/kpi-metrics/kpi-metrics";
import { PageTop, ProjectTemplateShell, ProjectChat, type ProjectChatState } from "../../_chrome";
import { activityItems, members, type Member, type Project, type Task } from "../../_data";
import { useProjectRecords } from "../../_records";
import { projectPageStackClass, projectPanelClass } from "../../_density";
import { ProjectLogo } from "../../_logos";
import { useLocalPage } from "../../../_shared/use-local-list";

const taskStatuses: Task["status"][] = ["In Progress", "Not Started", "Finished"];

const memberTabs = [
  { label: "Project", value: "project" },
  { label: "Task", value: "task" },
  { label: "Activity", value: "activity" },
  { label: "Chat", value: "chat" },
] as const;

export default function MemberDetailPage() {
  const params = useParams<{ id: string }>();
  const member = members.find((item) => item.id === params.id);
  if (!member) return <MemberNotFound />;
  return <MemberDetail key={member.id} member={member} />;
}

function MemberNotFound() {
  return (
    <ProjectTemplateShell>
      <div className={projectPageStackClass}>
        <PageTop title="Member Not Found" parent="Overview / Team Members" current="Not Found" />
        <Panel variant="custom" as="section" className={projectPanelClass}>
          <h2 className="text-xl font-semibold text-fg-black">This member does not exist</h2>
          <p className="mt-2 text-fg-grey-500">The member you are looking for was not found or may have been removed.</p>
          <div className="mt-4"><StyledLink color="blue" href="/templates/project-template/members">Back to Team Members</StyledLink></div>
        </Panel>
      </div>
    </ProjectTemplateShell>
  );
}

function MemberDetail({ member }: { member: Member }) {
  const router = useRouter();
  const { projects, tasks } = useProjectRecords();
  const [chat, setChat] = useState<ProjectChatState>({ draft: "", messages: [] });
  const [tab, setTab] = useState("project");
  const linkedProjects = projects.filter((project) => project.memberIds?.includes(member.id));
  const linkedTasks = tasks.filter((task) => task.memberIds?.includes(member.id));
  const projectPage = useLocalPage(linkedProjects, 5);
  const taskPage = useLocalPage(linkedTasks, 5);
  const taskCounts = taskStatuses.map((status) => ({ status, count: linkedTasks.filter((task) => task.status === status).length }));
  const projectColumns: ColumnDef<Project>[] = [
    { key: "name", header: "Project Name", flex: true, render: (row) => <Button variant="unstyled" type="button" onClick={() => router.push(`/templates/project-template/projects/${row.id}`)} className="flex items-center gap-4 text-left"><ProjectLogo name={row.logo} /><span>{row.name}</span></Button> },
    { key: "status", header: "Status", width: "w-[160px]", render: (row) => row.status },
    { key: "budget", header: "Budget", width: "w-[180px]", render: (row) => row.budget },
  ];
  const taskColumns: ColumnDef<Task>[] = [
    { key: "name", header: "Task Name", flex: true, render: (row) => <Button variant="unstyled" type="button" onClick={() => router.push(`/templates/project-template/tasks/${row.id}`)} className="flex items-center gap-4 text-left"><ProjectLogo name={row.logo} /><span>{row.name}</span></Button> },
    { key: "progress", header: "Progress", width: "w-[160px]", render: (row) => `${row.progress}%` },
    { key: "priority", header: "Priority", width: "w-[140px]", render: (row) => row.priority },
  ];

  return (
    <ProjectTemplateShell>
      <div className={projectPageStackClass}>
        <PageTop title="Member Details" parent="Overview / Team Members" current="Member Details" />
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
          <Panel variant="custom" as="aside" className={`${projectPanelClass} text-center`}>
            <div className="h-24 rounded-xl bg-gradient-to-r from-fg-violet to-fg-yellow-100" />
            <Avatar src={member.avatar} size="lg" />
            <h2 className="mt-3 text-xl font-semibold text-fg-black">{member.name}</h2>
            <p className="text-fg-grey-500">ID: {member.handle}</p>
            <div className="mt-5 space-y-3 text-left"><Info label="Role" value={member.role} /><Info label="Assigned projects" value={String(member.assigned)} /><Info label="Projects in sample" value={String(linkedProjects.length)} /><Info label="Email" value={member.email} /><Info label="Phone Number" value={member.phone} /><Info label="Last Online" value={member.lastOnline} /><Info label="Joined" value={member.joined} /></div>
          </Panel>
          <main className="flex flex-col gap-4">
            <KpiMetrics className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {taskCounts.map(({ status, count }) => <Panel key={status} variant="custom" as="div" className={projectPanelClass}><Info label={`${status} (linked tasks)`} value={String(count)} /></Panel>)}
            </KpiMetrics>
            <TabBar color="blue" surface="page" tabs={memberTabs.map((item) => ({ label: item.label, active: tab === item.value }))} onChange={(index) => setTab(memberTabs[index]?.value ?? "project")} />
            {tab === "project" && <DataTable<Project> locale="en" columns={projectColumns} {...projectPage} getRowKey={(row) => row.id} color="blue" emptyState="No projects linked to this member in this sample." />}
            {tab === "task" && <DataTable<Task> locale="en" columns={taskColumns} {...taskPage} getRowKey={(row) => row.id} color="blue" emptyState="No tasks linked to this member in this sample." />}
            {tab === "activity" && <Panel variant="custom" as="section" className={projectPanelClass}>{activityItems.map((item) => <div key={item.title} className="border-b border-fg-grey-200 py-3"><h3 className="font-semibold text-fg-black">{item.title}</h3><p className="text-sm text-fg-grey-700">{item.body}</p></div>)}</Panel>}
            {tab === "chat" && <ProjectChat chat={chat} setChat={setChat} />}
          </main>
        </section>
      </div>
    </ProjectTemplateShell>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div><div className="text-sm text-fg-grey-500">{label}</div><div className="text-fg-black">{value}</div></div>;
}
