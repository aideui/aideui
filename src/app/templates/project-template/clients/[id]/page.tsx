"use client";

import { Panel } from "@aideui/core";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Avatar, Button, DataTable, FileCard, StyledLink, TabBar } from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { PageTop, ProjectTemplateShell, ProjectChat, type ProjectChatState } from "../../_chrome";
import { activityItems, clients, fileItems, type Client, type Project } from "../../_data";
import { useProjectRecords } from "../../_records";
import { projectPageStackClass, projectPanelClass } from "../../_density";
import { ProjectLogo } from "../../_logos";
import { useLocalPage } from "../../../_shared/use-local-list";

const clientTabs = [
  { label: "Project", value: "project" },
  { label: "Chat", value: "chat" },
  { label: "Activity", value: "activity" },
  { label: "Shared Files", value: "files" },
] as const;

export default function ClientDetailPage() {
  const params = useParams<{ id: string }>();
  const client = clients.find((item) => item.id === params.id);
  if (!client) return <ClientNotFound />;
  return <ClientDetail key={client.id} client={client} />;
}

function ClientNotFound() {
  return (
    <ProjectTemplateShell>
      <div className={projectPageStackClass}>
        <PageTop title="Client Not Found" parent="Overview / Client" current="Not Found" />
        <Panel variant="custom" as="section" className={projectPanelClass}>
          <h2 className="text-xl font-semibold text-fg-black">This client does not exist</h2>
          <p className="mt-2 text-fg-grey-500">The client you are looking for was not found or may have been removed.</p>
          <div className="mt-4"><StyledLink color="blue" href="/templates/project-template/clients">Back to Clients</StyledLink></div>
        </Panel>
      </div>
    </ProjectTemplateShell>
  );
}

function findLinkedProjects(client: Client, projects: Project[]): Project[] {
  const matchingClients = clients.filter((item) => item.company === client.company && item.logo === client.logo);
  if (matchingClients.length !== 1) return [];
  return projects.filter((project) => project.client === client.company && project.logo === client.logo);
}

function ClientDetail({ client }: { client: Client }) {
  const router = useRouter();
  const { projects } = useProjectRecords();
  const [chat, setChat] = useState<ProjectChatState>({ draft: "", messages: [] });
  const [tab, setTab] = useState("project");
  const linkedProjects = findLinkedProjects(client, projects);
  const projectPage = useLocalPage(linkedProjects, 5);
  const columns: ColumnDef<Project>[] = [
    { key: "name", header: "Project Name", flex: true, render: (row) => <Button variant="unstyled" type="button" onClick={() => router.push(`/templates/project-template/projects/${row.id}`)} className="flex items-center gap-4 text-left"><ProjectLogo name={row.logo} /><span>{row.name}</span></Button> },
    { key: "due", header: "Due Date", width: "w-[180px]", render: (row) => row.dueDate },
    { key: "budget", header: "Budget", width: "w-[180px]", render: (row) => row.budget },
  ];

  return (
    <ProjectTemplateShell>
      <div className={projectPageStackClass}>
        <PageTop title="Client Details" parent="Overview / Client" current="Client Details" />
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-[300px_minmax(0,1fr)]">
          <Panel variant="custom" as="aside" className={`${projectPanelClass} text-center`}>
            <Avatar src={client.avatar} size="lg" />
            <h2 className="mt-3 text-xl font-semibold text-fg-black">{client.name}</h2>
            <p className="text-fg-grey-500">{client.email}</p>
            <div className="mt-4 flex justify-center gap-2"><ProjectLogo name={client.logo} size="sm" /><span>{client.company}</span></div>
            <div className="mt-5 space-y-3 text-left"><Info label="Phone Number" value={client.phone} /><Info label="Total projects" value={String(client.projects)} /><Info label="Projects in sample" value={String(linkedProjects.length)} /><Info label="Added" value={client.added} /></div>
          </Panel>
          <main className="flex flex-col gap-4">
            <TabBar color="blue" surface="page" tabs={clientTabs.map((item) => ({ label: item.label, active: tab === item.value }))} onChange={(index) => setTab(clientTabs[index]?.value ?? "project")} />
            {tab === "project" && <DataTable<Project> locale="en" columns={columns} {...projectPage} getRowKey={(row) => row.id} color="blue" emptyState="No projects linked to this client in this sample." />}
            {tab === "chat" && <ProjectChat chat={chat} setChat={setChat} />}
            {tab === "activity" && <ActivityPanel />}
            {tab === "files" && <FilesPanel />}
          </main>
        </section>
      </div>
    </ProjectTemplateShell>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div><div className="text-sm text-fg-grey-500">{label}</div><div className="text-fg-black">{value}</div></div>;
}

function ActivityPanel() {
  return <Panel variant="custom" as="section" className={projectPanelClass}>{activityItems.map((item) => <div key={item.title} className="border-b border-fg-grey-200 py-3"><div className="flex justify-between"><h3 className="font-semibold text-fg-black">{item.title}</h3><span className="text-sm text-fg-grey-500">{item.time}</span></div><p className="mt-1 text-sm text-fg-grey-700">{item.body}</p></div>)}</Panel>;
}

function FilesPanel() {
  return <Panel variant="custom" as="section" className={projectPanelClass}><p className="mb-3 text-sm text-fg-grey-500">Read-only sample files.</p><div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{fileItems.map((file) => <FileCard key={file.name} file={{ id: file.name, name: file.name, size: file.size, state: "uploaded" }} />)}</div></Panel>;
}
