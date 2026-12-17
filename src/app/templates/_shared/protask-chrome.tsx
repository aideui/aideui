"use client";

import { AppLayout, PageTitleToolbar, type AppLayoutProps, type BreadcrumbItem, type PageTitleToolbarPresetProps } from "@aideui/core";

type ProtaskShellProps = Pick<AppLayoutProps,
  | "children" | "mode" | "menuItems" | "profile" | "notifications" | "messages"
  | "topbarLeftMode" | "topbarAccent" | "searchPlaceholder"
  | "teamName" | "appName" | "teamAvatar" | "teamMemberCount"
>;

// Keep teamName and appName distinct: AppLayout disables team actions for appName.
export function ProtaskShell(props: ProtaskShellProps) {
  return (
    <AppLayout
      {...props}
      accent="blue"
      profilePosition="topbar"
      teamSubtitle="24 Members"
      menuSectionLabel="MAIN MENU"
    />
  );
}

// Distribute over variants so action still requires both buttons.
type WithTemplateBreadcrumbs<T> = T extends unknown
  ? Omit<T, "breadcrumbItems" | "color"> & { current: string }
  : never;

export type ProtaskPageHeaderProps = WithTemplateBreadcrumbs<PageTitleToolbarPresetProps>;

export function ProtaskPageHeader({ current, parents, ...props }: ProtaskPageHeaderProps & { parents: BreadcrumbItem[] }) {
  return (
    <PageTitleToolbar
      {...props}
      color={"blue" as const}
      breadcrumbItems={[...parents, { label: current }]}
    />
  );
}
