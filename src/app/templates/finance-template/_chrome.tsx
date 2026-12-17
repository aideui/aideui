"use client";

import type { ReactNode } from "react";
import {
  CardBoldDuotone,
  CardSendBoldDuotone,
  ChartBoldDuotone,
  TransferHorizontalBoldDuotone,
  WalletBoldDuotone,
  WidgetBoldDuotone,
} from "@aideui/core/icons";
import type { AppLayoutMenuItem } from "@aideui/core";
import { ProtaskPageHeader, ProtaskShell, type ProtaskPageHeaderProps } from "../_shared/protask-chrome";
import { mainProfile, teamMeta } from "./_data";

const menuItems: AppLayoutMenuItem[] = [
  { icon: <WidgetBoldDuotone size={20} />, label: "Overview", href: "/templates/finance-template/overview" },
  { icon: <ChartBoldDuotone size={20} />, label: "Wealth", href: "/templates/finance-template/wealth" },
  { icon: <TransferHorizontalBoldDuotone size={20} />, label: "Transactions", href: "/templates/finance-template/transactions" },
  { icon: <WalletBoldDuotone size={20} />, label: "Wallet", href: "/templates/finance-template/wallets" },
  { icon: <CardBoldDuotone size={20} />, label: "Card", href: "/templates/finance-template/cards" },
  { icon: <CardSendBoldDuotone size={20} />, label: "Invoice", href: "/templates/finance-template/invoices" },
];

export function FinanceTemplateShell({ children }: { children: ReactNode }) {
  return (
    <ProtaskShell
      mode="dark"
      menuItems={menuItems}
      profile={mainProfile}
      teamName={teamMeta.teamName}
      teamAvatar={teamMeta.teamAvatar}
      teamMemberCount={teamMeta.teamMemberCount}
      notifications={99}
      messages={99}
      searchPlaceholder="Search..."
    >
      {children}
    </ProtaskShell>
  );
}

export function FinancePageHeader(props: ProtaskPageHeaderProps) {
  return (
    <ProtaskPageHeader
      {...props}
      parents={[{ label: "Overview", href: "/templates/finance-template/wealth" }]}
    />
  );
}

export const financeStatusColor = {
  Paid: "green",
  Pending: "yellow",
  Overdue: "red",
  Draft: "grey",
} as const;

export const transactionStatusColor = {
  Success: "green",
  Pending: "yellow",
  Canceled: "red",
} as const;
