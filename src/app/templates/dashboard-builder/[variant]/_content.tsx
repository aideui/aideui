"use client";

import { notFound, useRouter } from "next/navigation";
import { AppLayout } from "@aideui/core";
import {
  findVariant,
  menuItems,
  favoriteItems,
  profile,
  teamMeta,
  variantHref,
  variants,
} from "../_variants";

export function VariantContent({ variant }: { variant: string }) {
  const router = useRouter();
  const v = findVariant(variant);
  if (!v) notFound();

  const nextVariant = variants[(variants.indexOf(v) + 1) % variants.length];
  const headerProps = v.showPageHeader
    ? {
        pageHeaderVariant: "detail" as const,
        pageTitle: v.title,
        showKebab: false,
        showFavorite: false,
        onBack: () => router.push("/templates/dashboard-builder"),
        secondaryAction: { label: "所有布局", onClick: () => router.push("/templates/dashboard-builder") },
        primaryAction: { label: "下一布局", onClick: () => router.push(variantHref(nextVariant.slug)) },
      }
    : {};

  const currentHref = variantHref(v.slug);
  const activeMenuItems = menuItems.map((item, i) =>
    i === 0 ? { ...item, href: currentHref } : item,
  );

  return (
    <AppLayout
      mode={v.mode}
      profilePosition={v.profilePosition}
      accent={v.accent}
      teamName={teamMeta.teamName}
      teamAvatar={teamMeta.teamAvatar}
      teamMemberCount={teamMeta.teamMemberCount}
      menuItems={activeMenuItems}
      favoriteItems={favoriteItems}
      profile={profile}
      notifications={99}
      messages={99}
      searchPlaceholder="Search..."
      {...headerProps}
    >
      <div className="min-h-[calc(100vh-12rem)]" />
    </AppLayout>
  );
}
