"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { mockProductList } from "./products/_inventory";
import { initialOrderList } from "./orders/_orders";

// Mint once per save, outside React state updaters. Deleted deep links must stay invalid.
let nextSequence = 0;
export function createShopId() {
  return `new-${Date.now().toString(36)}-${++nextSequence}`;
}

export interface CustomerItem {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  phone: string;
  orders: number;
  balance: string;
  status: "online" | "offline";
  created: string;
  address?: string;
}

export const initialCustomerList: CustomerItem[] = [
  {
    id: "1",
    name: "John Bushmill",
    email: "johnb@mail.com",
    avatarUrl:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&h=80&fit=crop&crop=face",
    phone: "078 5054 8877",
    orders: 124,
    balance: "$121.00",
    status: "offline",
    created: "29 Dec 2022",
  },
  {
    id: "2",
    name: "Laura Prichet",
    email: "laura_prichet@mail.com",
    avatarUrl:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80&h=80&fit=crop&crop=face",
    phone: "215 302 3376",
    orders: 45,
    balance: "$590.00",
    status: "online",
    created: "24 Dec 2022",
  },
  {
    id: "3",
    name: "Susan William",
    email: "susanwil@mail.com",
    avatarUrl:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=80&h=80&fit=crop&crop=face",
    phone: "050 414 8778",
    orders: 984,
    balance: "$125.00",
    status: "offline",
    created: "12 Dec 2022",
  },
  {
    id: "4",
    name: "Josh Bill",
    email: "josh_bill@mail.com",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=80&h=80&fit=crop&crop=face",
    phone: "216 75 612 706",
    orders: 99,
    balance: "$348.00",
    status: "online",
    created: "21 Oct 2022",
  },
  {
    id: "5",
    name: "Josh Adam",
    email: "josh_adam@mail.com",
    avatarUrl:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&h=80&fit=crop&crop=face",
    phone: "02 75 150 655",
    orders: 1540,
    balance: "$607.00",
    status: "online",
    created: "21 Oct 2022",
  },
  {
    id: "6",
    name: "Jennifer Patricia",
    email: "jennpat@mail.com",
    avatarUrl:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=80&h=80&fit=crop&crop=face",
    phone: "078 6013 3854",
    orders: 431,
    balance: "$234.00",
    status: "online",
    created: "21 Oct 2022",
  },
  {
    id: "7",
    name: "Rajesh Masvidal",
    email: "rajesh_m@mail.com",
    avatarUrl:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=80&h=80&fit=crop&crop=face",
    phone: "828 216 2190",
    orders: 36,
    balance: "$760.00",
    status: "offline",
    created: "19 Sep 2022",
  },
  {
    id: "8",
    name: "Fajar Surya",
    email: "fsurya@mail.com",
    avatarUrl:
      "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=80&h=80&fit=crop&crop=face",
    phone: "078 7173 9261",
    orders: 77,
    balance: "$400.00",
    status: "online",
    created: "19 Sep 2022",
  },
  {
    id: "9",
    name: "Lisa Greg",
    email: "lisag@mail.com",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&h=80&fit=crop&crop=face",
    phone: "077 6157 4248",
    orders: 89,
    balance: "$812.00",
    status: "online",
    created: "19 Sep 2022",
  },
  {
    id: "10",
    name: "Linda Blair",
    email: "lindablair@mail.com",
    avatarUrl:
      "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=80&h=80&fit=crop&crop=face",
    phone: "050 414 8778",
    orders: 1296,
    balance: "$723.00",
    status: "offline",
    created: "10 Aug 2022",
  },
];

export interface SellerItem {
  id: string;
  storeName: string;
  ownerLabel: string;
  avatarUrl: string;
  rating: number;
  productCount: number;
  earning: string;
  balance: string;
  added: string;
  email?: string;
  phone?: string;
  address?: string;
}

export const initialSellerList: SellerItem[] = [
  {
    id: "1",
    storeName: "John Store",
    ownerLabel: "John Bushmill",
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&h=80&fit=crop&crop=face",
    rating: 4.8,
    productCount: 124,
    earning: "$1,200",
    balance: "$1,200",
    added: "Not provided",
  },
  {
    id: "2",
    storeName: "Laura Stuff",
    ownerLabel: "Laura Prichet",
    avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80&h=80&fit=crop&crop=face",
    rating: 5.0,
    productCount: 145,
    earning: "$2,100",
    balance: "$2,100",
    added: "Not provided",
  },
  {
    id: "3",
    storeName: "Susan William",
    ownerLabel: "susanwil@mail.com",
    avatarUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=80&h=80&fit=crop&crop=face",
    rating: 3.9,
    productCount: 766,
    earning: "$700",
    balance: "$700",
    added: "Not provided",
  },
  {
    id: "4",
    storeName: "JB.co",
    ownerLabel: "Josh Bill",
    avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=80&h=80&fit=crop&crop=face",
    rating: 4.4,
    productCount: 99,
    earning: "$920",
    balance: "$920",
    added: "Not provided",
  },
  {
    id: "5",
    storeName: "Timeless",
    ownerLabel: "Josh Adam",
    avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&h=80&fit=crop&crop=face",
    rating: 4.6,
    productCount: 451,
    earning: "$1,750",
    balance: "$1,750",
    added: "Not provided",
  },
  {
    id: "6",
    storeName: "Jennifer Patricia",
    ownerLabel: "jennpat@mail.com",
    avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=80&h=80&fit=crop&crop=face",
    rating: 4.0,
    productCount: 12,
    earning: "$2,040",
    balance: "$2,040",
    added: "Not provided",
  },
  {
    id: "7",
    storeName: "Luv.co",
    ownerLabel: "Rajesh Masvidal",
    avatarUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=80&h=80&fit=crop&crop=face",
    rating: 4.1,
    productCount: 46,
    earning: "$1,223",
    balance: "$1,223",
    added: "Not provided",
  },
  {
    id: "8",
    storeName: "Sunrise",
    ownerLabel: "Fajar Surya",
    avatarUrl: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=80&h=80&fit=crop&crop=face",
    rating: 3.8,
    productCount: 72,
    earning: "$567",
    balance: "$567",
    added: "Not provided",
  },
  {
    id: "9",
    storeName: "Northtime",
    ownerLabel: "Lisa Greg",
    avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&h=80&fit=crop&crop=face",
    rating: 5.0,
    productCount: 44,
    earning: "$1,907",
    balance: "$1,907",
    added: "Not provided",
  },
  {
    id: "10",
    storeName: "LB Store",
    ownerLabel: "Linda Blair",
    avatarUrl: "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=80&h=80&fit=crop&crop=face",
    rating: 4.7,
    productCount: 109,
    earning: "$1,300",
    balance: "$723.00",
    added: "Not provided",
  },
];

export interface CategoryItem {
  id: string;
  name: string;
  description: string;
  sales: string;
  stock: string;
  added: string;
  imageUrl: string;
}

export const initialCategoryList: Omit<CategoryItem, "stock">[] = [
  { id: "1", name: "Bag & Pouch", description: "Category description here lorem ipsum dolor sit a...", sales: "15,020", added: "29 Dec 2022", imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=C" },
  { id: "2", name: "Watch", description: "Category description here lorem ipsum dolor sit a...", sales: "4,901", added: "24 Dec 2022", imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=C" },
  { id: "3", name: "Audio", description: "Category description here lorem ipsum dolor sit a...", sales: "10,405", added: "12 Dec 2022", imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=C" },
  { id: "4", name: "Smartphone", description: "Category description here lorem ipsum dolor sit a...", sales: "3,245", added: "21 Oct 2022", imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=C" },
  { id: "5", name: "Shoes", description: "Category description here lorem ipsum dolor sit a...", sales: "11,902", added: "21 Oct 2022", imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=C" },
  { id: "6", name: "PC Desktop", description: "Category description here lorem ipsum dolor sit a...", sales: "1,100", added: "21 Oct 2022", imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=C" },
  { id: "7", name: "Toys", description: "Category description here lorem ipsum dolor sit a...", sales: "900", added: "19 Sep 2022", imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=C" },
  { id: "8", name: "Beauty", description: "Category description here lorem ipsum dolor sit a...", sales: "1,200", added: "19 Sep 2022", imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=C" },
  { id: "9", name: "Hat", description: "Category description here lorem ipsum dolor sit a...", sales: "720", added: "19 Sep 2022", imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=C" },
  { id: "10", name: "Camera", description: "Category description here lorem ipsum dolor sit a...", sales: "329", added: "10 Aug 2022", imageUrl: "https://placehold.co/36x36/e2e8f0/64748b?text=C" },
];

// Category names are unique after normalizing whitespace and case.
export const categoryKey = (name: string) => name.trim().toLowerCase();

function useShopRecordsState() {
  const [customerList, setCustomerList] = useState(initialCustomerList);
  const [sellerList, setSellerList] = useState(initialSellerList);
  const [categories, setCategoryList] = useState(initialCategoryList);
  const [productList, setProductList] = useState(mockProductList);
  const [orderList, setOrderList] = useState(initialOrderList);
  const categoryList = useMemo(() => {
    const totals = new Map<string, number>();
    for (const product of productList) {
      const key = categoryKey(product.category);
      totals.set(key, (totals.get(key) ?? 0) + product.stock);
    }
    return categories.map(category => ({
      ...category,
      stock: (totals.get(categoryKey(category.name)) ?? 0).toLocaleString("en-US"),
    }));
  }, [categories, productList]);
  return {
    customerList,
    setCustomerList,
    sellerList,
    setSellerList,
    categoryList,
    setCategoryList,
    productList,
    setProductList,
    orderList,
    setOrderList,
  };
}

const ShopRecordsContext = createContext<ReturnType<typeof useShopRecordsState> | null>(null);

export function ShopRecordsProvider({ children }: { children: ReactNode }) {
  const shopRecords = useShopRecordsState();
  const { productList, categoryList, orderList, customerList, sellerList } = shopRecords;
  const images = useRef(new Set<string>());
  useEffect(() => {
    const current = new Set([
      ...productList.map(row => row.imageUrl),
      ...categoryList.map(row => row.imageUrl),
      ...orderList.map(row => row.imageUrl),
      ...customerList.map(row => row.avatarUrl),
      ...sellerList.map(row => row.avatarUrl),
    ].filter(src => src.startsWith("blob:")));
    for (const url of images.current) if (!current.has(url)) URL.revokeObjectURL(url);
    images.current = current;
  }, [productList, categoryList, orderList, customerList, sellerList]);
  useEffect(() => () => {
    for (const url of images.current) URL.revokeObjectURL(url);
  }, []);
  return <ShopRecordsContext.Provider value={shopRecords}>{children}</ShopRecordsContext.Provider>;
}

export function useShopRecords() {
  const shopRecords = useContext(ShopRecordsContext);
  if (!shopRecords) throw new Error("useShopRecords must be used within ShopRecordsProvider");
  return shopRecords;
}
