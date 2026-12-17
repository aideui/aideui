import type { StatusBadgeColor } from "@aideui/core";

export interface ProductInventoryItem {
  id: string;
  sku: string;
  name: string;
  variants: string;
  category: string;
  stock: number;
  price: number;
  status: "low-stock" | "published" | "draft" | "sold-out";
  addedDate: string;
  addedTime: string;
  imageUrl: string;
  description?: string;
}

export const mockProductList: ProductInventoryItem[] = [
  {
    id: "1",
    sku: "302012",
    name: "Handmade Pouch",
    variants: "3 Variants",
    category: "Bag & Pouch",
    stock: 10,
    price: 121,
    status: "low-stock",
    addedDate: "2022-12-29",
    addedTime: "10:00",
    imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=P",
  },
  {
    id: "2",
    sku: "302011",
    name: "Smartwatch E2",
    variants: "2 Variants",
    category: "Watch",
    stock: 204,
    price: 590,
    status: "published",
    addedDate: "2022-12-24",
    addedTime: "10:00",
    imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=P",
  },
  {
    id: "3",
    sku: "302002",
    name: "Smartwatch E1",
    variants: "3 Variants",
    category: "Watch",
    stock: 48,
    price: 125,
    status: "draft",
    addedDate: "2022-12-12",
    addedTime: "10:00",
    imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=P",
  },
  {
    id: "4",
    sku: "301901",
    name: "Headphone G1 Pro",
    variants: "1 Variants",
    category: "Audio",
    stock: 401,
    price: 348,
    status: "published",
    addedDate: "2022-10-21",
    addedTime: "10:00",
    imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=P",
  },
  {
    id: "5",
    sku: "301900",
    name: "iPhone X",
    variants: "4 Variants",
    category: "Smartphone",
    stock: 120,
    price: 607,
    status: "low-stock",
    addedDate: "2022-10-21",
    addedTime: "10:00",
    imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=P",
  },
  {
    id: "6",
    sku: "301881",
    name: "Puma Shoes",
    variants: "3 Variants",
    category: "Shoes",
    stock: 432,
    price: 234,
    status: "published",
    addedDate: "2022-10-21",
    addedTime: "10:00",
    imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=P",
  },
  {
    id: "7",
    sku: "301643",
    name: "Imac 2021",
    variants: "1 Variants",
    category: "PC Desktop",
    stock: 0,
    price: 760,
    status: "sold-out",
    addedDate: "2022-09-19",
    addedTime: "10:00",
    imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=P",
  },
  {
    id: "8",
    sku: "301600",
    name: "Nike Shoes",
    variants: "3 Variants",
    category: "Shoes",
    stock: 347,
    price: 400,
    status: "published",
    addedDate: "2022-09-19",
    addedTime: "10:00",
    imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=P",
  },
  {
    id: "9",
    sku: "301555",
    name: "Lego Car",
    variants: "2 Variants",
    category: "Toys",
    stock: 299,
    price: 812,
    status: "sold-out",
    addedDate: "2022-09-19",
    addedTime: "10:00",
    imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=P",
  },
  {
    id: "10",
    sku: "301002",
    name: "Skincare Alia 1",
    variants: "3 Variants",
    category: "Beauty",
    stock: 38,
    price: 123,
    status: "draft",
    addedDate: "2022-08-10",
    addedTime: "10:00",
    imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=P",
  },
];

export const statusMap: Record<ProductInventoryItem["status"], { label: string; color: StatusBadgeColor }> = {
  "low-stock": { label: "Low Stock", color: "yellow" },
  published: { label: "Published", color: "green" },
  draft: { label: "Draft", color: "grey" },
  "sold-out": { label: "Sold Out", color: "red" },
};

const demoProductIds = new Set(mockProductList.map(item => item.id));

/** Only the bundled sample products have demonstration orders, reviews and messages. */
export function isDemoProductId(id: string) {
  return demoProductIds.has(id);
}

export function productDescription(product: ProductInventoryItem) {
  if (product.description !== undefined) return product.description;
  return product.name.startsWith("Smartwatch")
    ? "Smartwatch for men women notify you incoming calls, SMS notifications. when you connect the smartphone with fitness tracker. Connect fitness tracker with your phone, you will never miss a call and a message. The smart watches for android phones will vibrate to alert you if your phone receives any notifications. You can reject calls and view message directly from your watch. A best gift for family and friends."
    : `${product.name} · ${product.category || "Unassigned"} · ${product.variants}`;
}
