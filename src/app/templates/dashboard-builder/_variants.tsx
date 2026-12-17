import { asset } from "@/lib/asset";
import {
  HomeSmileBoldDuotone,
  InboxBoldDuotone,
  ChartSquareBoldDuotone,
  CalendarBoldDuotone,
  UsersGroupTwoRoundedBoldDuotone,
  FolderBoldDuotone,
  StarBoldDuotone,
  MagniferBoldDuotone,
  SettingsBoldDuotone,
} from "@aideui/core/icons";
import type {
  AppLayoutMenuItem,
  AppLayoutMode,
  AppLayoutProfile,
  AppLayoutProfilePosition,
  AppLayoutAccentColor,
} from "@aideui/core";

export type BuilderVariant = {
  slug: string;
  title: string;
  subtitle: string;
  mode: AppLayoutMode;
  accent: AppLayoutAccentColor;
  profilePosition: AppLayoutProfilePosition;
  showPageHeader: boolean;
  swatch: string;
  thumbnail: string;
};

export const variants: BuilderVariant[] = [
  {
    slug: "light-topbar",
    title: "白菜单 · 紫主题 · 顶栏 Profile",
    subtitle: "白底侧栏，紫色选中态，个人信息放顶栏。",
    mode: "light",
    accent: "purple",
    profilePosition: "topbar",
    showPageHeader: false,
    swatch: "bg-background border border-fg-grey-200",
    thumbnail: asset("/images/showcase/dashboard-builder/light-topbar.png"),
  },
  {
    slug: "light-sidebar",
    title: "白菜单 · 紫主题 · 侧栏 Profile",
    subtitle: "白底侧栏，紫色选中态，个人信息放侧栏底部。",
    mode: "light",
    accent: "purple",
    profilePosition: "sidebar",
    showPageHeader: true,
    swatch: "bg-background border border-fg-grey-200",
    thumbnail: asset("/images/showcase/dashboard-builder/light-sidebar.png"),
  },
  {
    slug: "purple-topbar",
    title: "紫菜单 · 紫主题 · 顶栏 Profile",
    subtitle: "紫色侧栏，个人信息放顶栏。",
    mode: "dark",
    accent: "purple",
    profilePosition: "topbar",
    showPageHeader: false,
    swatch: "bg-fg-violet",
    thumbnail: asset("/images/showcase/dashboard-builder/purple-topbar.png"),
  },
  {
    slug: "purple-sidebar",
    title: "紫菜单 · 紫主题 · 侧栏 Profile",
    subtitle: "紫色侧栏，个人信息放侧栏底部。",
    mode: "dark",
    accent: "purple",
    profilePosition: "sidebar",
    showPageHeader: true,
    swatch: "bg-fg-violet",
    thumbnail: asset("/images/showcase/dashboard-builder/purple-sidebar.png"),
  },
  {
    slug: "blue-topbar",
    title: "蓝菜单 · 蓝主题 · 顶栏 Profile",
    subtitle: "蓝色侧栏，个人信息放顶栏。",
    mode: "dark",
    accent: "blue",
    profilePosition: "topbar",
    showPageHeader: false,
    swatch: "bg-fg-blue-600",
    thumbnail: asset("/images/showcase/dashboard-builder/blue-topbar.png"),
  },
  {
    slug: "blue-sidebar",
    title: "蓝菜单 · 蓝主题 · 侧栏 Profile",
    subtitle: "蓝色侧栏，个人信息放侧栏底部。",
    mode: "dark",
    accent: "blue",
    profilePosition: "sidebar",
    showPageHeader: true,
    swatch: "bg-fg-blue-600",
    thumbnail: asset("/images/showcase/dashboard-builder/blue-sidebar.png"),
  },
  {
    slug: "black-topbar",
    title: "黑菜单 · 黑主题 · 顶栏 Profile",
    subtitle: "深色侧栏，个人信息放顶栏。",
    mode: "dark",
    accent: "black",
    profilePosition: "topbar",
    showPageHeader: false,
    swatch: "bg-fg-black",
    thumbnail: asset("/images/showcase/dashboard-builder/black-topbar.png"),
  },
  {
    slug: "black-sidebar",
    title: "黑菜单 · 黑主题 · 侧栏 Profile",
    subtitle: "深色侧栏，个人信息放侧栏底部。",
    mode: "dark",
    accent: "black",
    profilePosition: "sidebar",
    showPageHeader: true,
    swatch: "bg-fg-black",
    thumbnail: asset("/images/showcase/dashboard-builder/black-sidebar.png"),
  },
];

export const menuItems: AppLayoutMenuItem[] = [
  { icon: <HomeSmileBoldDuotone size={20} />, label: "Current layout", href: "/templates/dashboard-builder" },
  { icon: <InboxBoldDuotone size={20} />, label: "Orders", href: "/templates/ecommerce/orders", badge: 3 },
  { icon: <CalendarBoldDuotone size={20} />, label: "Calendar", href: "/templates/micellaneous-template/calendar" },
  { icon: <ChartSquareBoldDuotone size={20} />, label: "Analytics", href: "/templates/dashboards/analytics" },
  { icon: <UsersGroupTwoRoundedBoldDuotone size={20} />, label: "Customers", href: "/templates/crm-template/customers" },
  { icon: <MagniferBoldDuotone size={20} />, label: "Templates", href: "/templates" },
  { icon: <SettingsBoldDuotone size={20} />, label: "Settings", href: "/templates/business/settings" },
];

export const favoriteItems: AppLayoutMenuItem[] = [
  { icon: <FolderBoldDuotone size={20} />, label: "Projects", href: "/templates/project-template/projects" },
  { icon: <StarBoldDuotone size={20} />, label: "Leads", href: "/templates/crm-template/leads" },
  { icon: <FolderBoldDuotone size={20} />, label: "Files", href: "/templates/project-template/files" },
];

export const profile: AppLayoutProfile = {
  avatar: asset("/images/aideui-logo-v2.svg"),
  name: "John Doe Hoegan",
  role: "Manager",
};

export const teamMeta = {
  teamName: "Sugab's Team",
  teamAvatar: asset("/images/aideui-logo-v2.svg"),
  teamMemberCount: 24,
};

export function findVariant(slug: string): BuilderVariant | undefined {
  return variants.find((v) => v.slug === slug);
}

export function variantHref(slug: string): string {
  return `/templates/dashboard-builder/${slug}`;
}
