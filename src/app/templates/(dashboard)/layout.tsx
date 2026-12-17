"use client";

import { type ReactNode } from "react";
import { AppLayout } from "@aideui/core";
import {
  BoxBoldDuotone,
  BagBoldDuotone,
  UsersGroupTwoRoundedBoldDuotone,
  ShopBoldDuotone,
} from "@aideui/core/icons";
import type { AppLayoutMenuItem } from "@aideui/core";
import { ShopRecordsProvider, useShopRecords } from "./ecommerce/_shop-records";

const menuItems: AppLayoutMenuItem[] = [
  {
    icon: <BoxBoldDuotone size={20} />,
    label: "Product",
    href: "/templates/ecommerce/products",
    children: [
      { label: "Product List", href: "/templates/ecommerce/products" },
      { label: "Categories", href: "/templates/ecommerce/categories" },
    ],
  },
  { icon: <BagBoldDuotone size={20} />, label: "Orders", href: "/templates/ecommerce/orders", badge: 2 },
  { icon: <UsersGroupTwoRoundedBoldDuotone size={20} />, label: "Customers", href: "/templates/ecommerce/customers" },
  { icon: <ShopBoldDuotone size={20} />, label: "Seller", href: "/templates/ecommerce/sellers" },
];

const profile = {
  avatar: "https://i.pravatar.cc/150?u=forge-user",
  name: "Alex Morgan",
  role: "Product Manager",
};

export default function AppLayoutRoot({ children }: { children: ReactNode }) {
  return <ShopRecordsProvider><ShopLayout>{children}</ShopLayout></ShopRecordsProvider>;
}

function ShopLayout({ children }: { children: ReactNode }) {
  const { productList } = useShopRecords();
  const favoriteItems: AppLayoutMenuItem[] = productList.slice(0, 3).map(product => ({
    icon: <BoxBoldDuotone size={20} />,
    label: product.name,
    href: `/templates/ecommerce/products/${product.id}`,
  }));
  return (
    <AppLayout
      mode="light"
      profilePosition="topbar"
      accent="blue"
      menuItems={menuItems}
      favoriteItems={favoriteItems}
      profile={profile}
      appName="AideUI Studio"
      teamAvatar="https://i.pravatar.cc/150?u=team"
      teamMemberCount={12}
      notifications={99}
      messages={99}
    >
      {children}
    </AppLayout>
  );
}
