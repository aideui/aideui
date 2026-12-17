"use client";

import type { ReactNode } from "react";
import { ChatRoundLineLinear, DocumentTextLinear, FolderOpenLinear, ListCheckLinear } from "@aideui/core/icons";
import type { AppLayoutMenuItem } from "@aideui/core";
import { ProtaskPageHeader, ProtaskShell, type ProtaskPageHeaderProps } from "../_shared/protask-chrome";
import { mainProfile, teamMeta } from "./_data";

const menuItems: AppLayoutMenuItem[] = [
  { icon: <DocumentTextLinear size={20} />, label: "Calendar", href: "/templates/micellaneous-template/calendar" },
  { icon: <ChatRoundLineLinear size={20} />, label: "Chat", href: "/templates/micellaneous-template/chat" },
  { icon: <FolderOpenLinear size={20} />, label: "File Manager", href: "/templates/micellaneous-template/files" },
  { icon: <ListCheckLinear size={20} />, label: "Table Action", href: "/templates/micellaneous-template/actions" },
];

export function MicellaneousTemplateShell({ children }: { children: ReactNode }) {
  return (
    <ProtaskShell
      mode="light"
      menuItems={menuItems}
      profile={mainProfile}
      teamName={teamMeta.teamName}
      teamAvatar={teamMeta.teamAvatar}
      teamMemberCount={teamMeta.teamMemberCount}
      notifications={12}
      messages={8}
      searchPlaceholder="Search..."
    >
      {children}
    </ProtaskShell>
  );
}

export function MicellaneousPageHeader(props: ProtaskPageHeaderProps) {
  return (
    <ProtaskPageHeader
      {...props}
      parents={[{ label: "Dashboard", href: "/templates/micellaneous-template/calendar" }]}
    />
  );
}
