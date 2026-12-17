"use client";

import {
  BillCheckBoldDuotone,
  ChartSquareBoldDuotone,
  ClipboardListBoldDuotone,
  FolderWithFilesBoldDuotone,
  StarBoldDuotone,
  UsersGroupTwoRoundedBoldDuotone,
  WidgetBoldDuotone,
} from "@aideui/core/icons";
import type { Dispatch, SetStateAction } from "react";
import { projectPanelClass } from "./_density";
import { AppLayout, ChatBubble, ChatInputBar, Panel } from "@aideui/core";
import type { AppLayoutMenuItem } from "@aideui/core";
import { mainProfile, teamMeta } from "./_data";
import { useProjectRecords } from "./_records";

const menuItems: AppLayoutMenuItem[] = [
  { icon: <WidgetBoldDuotone size={20} />, label: "Overview", href: "/templates/project-template/overview" },
  { icon: <ClipboardListBoldDuotone size={20} />, label: "Project", href: "/templates/project-template/projects" },
  { icon: <UsersGroupTwoRoundedBoldDuotone size={20} />, label: "Client", href: "/templates/project-template/clients" },
  { icon: <FolderWithFilesBoldDuotone size={20} />, label: "File Manager", href: "/templates/project-template/files" },
  { icon: <ChartSquareBoldDuotone size={20} />, label: "Team Member", href: "/templates/project-template/members" },
  { icon: <BillCheckBoldDuotone size={20} />, label: "Invoice", href: "/templates/project-template/invoices" },
];

const favoriteProjects = [
  { id: "alpha" },
  { id: "template" },
];

export function ProjectTemplateShell({ children }: { children: React.ReactNode }) {
  const { projects } = useProjectRecords();
  const favoriteItems: AppLayoutMenuItem[] = favoriteProjects.flatMap((favorite) => {
    const project = projects.find((item) => item.id === favorite.id);
    if (!project) return [];
    return [{ icon: <StarBoldDuotone size={20} />, label: project.name, href: `/templates/project-template/projects/${project.id}` }];
  });
  return (
    <AppLayout
      mode="dark"
      accent="blue"
      profilePosition="topbar"
      menuItems={menuItems}
      favoriteItems={favoriteItems}
      profile={mainProfile}
      teamName={teamMeta.teamName}
      teamAvatar={teamMeta.teamAvatar}
      teamMemberCount={teamMeta.teamMemberCount}
      notifications={99}
      messages={99}
      searchPlaceholder="Search..."
    >
      {children}
    </AppLayout>
  );
}

export function PageTop({
  title,
  current,
  parent = "Overview",
  actions,
}: {
  title: string;
  current: string;
  parent?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 sm:max-lg:flex-col sm:max-lg:items-stretch sm:max-lg:[&>div]:flex-wrap max-sm:flex-col max-sm:items-stretch max-sm:[&>div]:max-w-full max-sm:[&>div]:flex-wrap">
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="[overflow-wrap:anywhere] text-3xl font-semibold leading-9 text-fg-black">{title}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold text-fg-blue">{parent}</span>
          <span className="text-fg-grey-300">/</span>
          <span className="text-fg-grey-500">{current}</span>
        </div>
      </div>
      {actions}
    </div>
  );
}

export type ProjectChatState = { draft: string; messages: string[] };

export function ProjectChat({ chat, setChat }: {
  chat: ProjectChatState;
  setChat: Dispatch<SetStateAction<ProjectChatState>>;
}) {
  const { draft, messages } = chat;
  return (
    <Panel variant="custom" as="section" className={projectPanelClass}>
      <p className="text-sm text-fg-grey-500">Local demo. Messages stay on this detail page and are never sent.</p>
      <div className="flex flex-col gap-3" role="log" aria-label="Sample conversation">
        <ChatBubble type="received" variant="text" content="Is the project brief ready?" />
        <ChatBubble type="sent" color="blue" variant="text" content="Yes, let’s review it together." />
        {messages.map((message, index) => <ChatBubble key={index} type="sent" color="blue" variant="text" content={message} />)}
      </div>
      <ChatInputBar
        locale="en"
        inputLabel="Message"
        sendLabel="Add local message"
        placeholder="Type a message..."
        showAttachment={false}
        value={draft}
        onChange={value => setChat(current => ({ ...current, draft: value }))}
        onSend={message => setChat(current => ({ draft: "", messages: [...current.messages, message] }))}
      />
    </Panel>
  );
}
