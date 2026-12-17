"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import {
  CartLargeBoldDuotone,
  ChartBoldDuotone,
  UserBoldDuotone,
  UsersGroupTwoRoundedBoldDuotone,
  WidgetBoldDuotone,
} from "@aideui/core/icons";
import type { AppLayoutMenuItem, StatusBadgeColor } from "@aideui/core";
import { ProtaskPageHeader, ProtaskShell, type ProtaskPageHeaderProps } from "../_shared/protask-chrome";
import { mainProfile, teamMeta, type CustomerStatus, type LeadStatus, type SaleStatus } from "./_data";

const menuItems: AppLayoutMenuItem[] = [
  { icon: <WidgetBoldDuotone size={20} />, label: "Dashboard", href: "/templates/crm-template/overview" },
  { icon: <UserBoldDuotone size={20} />, label: "Customer", href: "/templates/crm-template/customers" },
  { icon: <UsersGroupTwoRoundedBoldDuotone size={20} />, label: "Leads", href: "/templates/crm-template/leads" },
  { icon: <CartLargeBoldDuotone size={20} />, label: "Sales", href: "/templates/crm-template/sales" },
  { icon: <ChartBoldDuotone size={20} />, label: "Activity", href: "/templates/crm-template/activity" },
];

export function CrmTemplateShell({ children }: { children: ReactNode }) {
  return (
    <ProtaskShell
      mode="light"
      menuItems={menuItems}
      profile={mainProfile}
      appName={teamMeta.teamName}
      teamAvatar={teamMeta.teamAvatar}
      teamMemberCount={teamMeta.teamMemberCount}
      notifications={99}
      messages={99}
      topbarLeftMode="hamburger"
      topbarAccent="black"
    >
      <p className="mb-3 text-xs text-fg-grey-700">CRM demo · Changes to records reset on reload.</p>
      {children}
    </ProtaskShell>
  );
}

type CrmPageHeaderProps = ProtaskPageHeaderProps & {
  parents?: Array<{ label: string; href?: string }>;
};

export function CrmPageHeader({ current, parents = [], ...props }: CrmPageHeaderProps) {
  const router = useRouter();
  const crumbs = [{ label: "Dashboard", href: "/templates/crm-template/overview" }, ...parents];
  return (
    <ProtaskPageHeader
      {...props}
      current={current}
      parents={crumbs.map(({ label, href }) => ({ label, onClick: href ? () => router.push(href) : undefined }))}
    />
  );
}

export const customerStatusColor: Record<CustomerStatus, StatusBadgeColor> = {
  Paid: "green",
  Pending: "yellow",
  Overdue: "red",
  Idle: "grey",
};

export const leadStatusColor: Record<LeadStatus, StatusBadgeColor> = {
  New: "blue",
  Warm: "yellow",
  Lost: "red",
  Hot: "red",
  Cold: "cyan",
  Success: "green",
};

export const saleStatusColor: Record<SaleStatus, StatusBadgeColor> = {
  Pending: "yellow",
  Overdue: "red",
  Paid: "green",
};
