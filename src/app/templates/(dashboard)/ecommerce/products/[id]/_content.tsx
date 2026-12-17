"use client";

import { Panel } from "@aideui/core";
import { useState, type ReactNode } from "react";
import { notFound, useParams, useRouter } from "next/navigation";
import { isDemoProductId, productDescription, statusMap } from "../_inventory";
import { useShopRecords } from "../../_shop-records";
import { PenNewSquareLinear, StarBold } from "@aideui/core/icons";
import {
  Breadcrumbs,
  Button,
  TabBar,
  StatusBadge,
  CellText,
  CellTextSubtitle,
  CellMuted,
} from "@aideui/core";
import type { ColumnDef, StatusBadgeColor } from "@aideui/core";
import { PagedDataTable } from "@/app/templates/_shared/paged-data-table";

// --- Data types ---

interface ProductOrderItem {
  id: string;
  date: string;
  customer: string;
  email: string;
  total: string;
  payment: string;
  status: "Processing" | "Shiped" | "Canceled" | "Delivered";
}

interface ProductReview {
  id: string;
  customer: string;
  rating: number;
  comment: string;
  date: string;
}

interface ProductMessage {
  id: string;
  customer: string;
  message: string;
  date: string;
}

// --- Mock data ---

const orderList: ProductOrderItem[] = [
  { id: "#302012", date: "1 min ago", customer: "John Bushmill", email: "Johnb@mail.com", total: "$121.00", payment: "Mastercard", status: "Processing" },
  { id: "#302011", date: "1 min ago", customer: "Ilham Budi A", email: "ilahmbudi@mail.com", total: "$590.00", payment: "Visa", status: "Processing" },
  { id: "#302002", date: "5 hour ago", customer: "Mohammad Karim", email: "m_karim@mail.com", total: "$125.00", payment: "Transfer", status: "Shiped" },
  { id: "#301901", date: "1 day ago", customer: "Linda Blair", email: "lindablair@mail.com", total: "$348.00", payment: "Paypal", status: "Canceled" },
  { id: "#301900", date: "2 day ago", customer: "Josh Adam", email: "josh_adam@mail.com", total: "$607.00", payment: "Visa", status: "Delivered" },
  { id: "#301881", date: "5 Jan 2023", customer: "Sin Tae", email: "sin_tae@mail.com", total: "$234.00", payment: "Visa", status: "Canceled" },
  { id: "#301643", date: "1 Jan 2023", customer: "Rajesh Masvidal", email: "rajesh_m@mail.com", total: "$760.00", payment: "Transfer", status: "Shiped" },
  { id: "#301600", date: "24 Dec 2022", customer: "Fajar Surya", email: "fsurya@mail.com", total: "$400.00", payment: "Mastercard", status: "Delivered" },
  { id: "#301555", date: "2 Dec 2022", customer: "Francis Greg", email: "francisg@mail.com", total: "$812.00", payment: "Paypal", status: "Delivered" },
  { id: "#301002", date: "2 Dec 2022", customer: "Linda Blair", email: "lindablair@mail.com", total: "$123.00", payment: "Paypal", status: "Canceled" },
];

const reviewList: ProductReview[] = [
  { id: "1", customer: "John Bushmill", rating: 5, comment: "Great smartwatch, love the design and battery life.", date: "2 Jan 2023" },
  { id: "2", customer: "Ilham Budi A", rating: 4, comment: "Good product, notifications work well.", date: "28 Dec 2022" },
  { id: "3", customer: "Mohammad Karim", rating: 3, comment: "Decent watch, could improve the screen brightness.", date: "20 Dec 2022" },
];

const messageList: ProductMessage[] = [
  { id: "1", customer: "John Bushmill", message: "Is this watch waterproof?", date: "5 min ago" },
  { id: "2", customer: "Linda Blair", message: "When will the red variant be back in stock?", date: "1 hour ago" },
  { id: "3", customer: "Josh Adam", message: "Can I get a discount for buying 5 units?", date: "3 hours ago" },
  { id: "4", customer: "Sin Tae", message: "Does it come with a warranty?", date: "1 day ago" },
];

const orderStatusMap: Record<ProductOrderItem["status"], { label: string; color: StatusBadgeColor }> = {
  Processing: { label: "Processing", color: "yellow" },
  Shiped: { label: "Shipped", color: "green" },
  Canceled: { label: "Canceled", color: "red" },
  Delivered: { label: "Delivered", color: "green" },
};

const tabItems = [
  { label: "Details", active: true },
  { label: "Orders", active: false },
  { label: "Reviews", active: false },
  { label: "Messages", active: false },
];

export default function ProductDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const productId = params.id;
  const { productList } = useShopRecords();
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const product = productList.find(row => row.id === productId);
  if (!product) notFound();
  const hasDemoHistory = isDemoProductId(product.id);

  const tabs = tabItems.map((tab, i) => ({
    ...tab,
    active: i === activeTabIndex,
  }));

  const activeTabValue = ["details", "orders", "reviews", "messages"][activeTabIndex];

  const orderColumns: ColumnDef<ProductOrderItem>[] = [
    {
      key: "id",
      header: "Order ID",
      sortable: true,
      width: "w-[120px]",
      render: (row) => <CellText>{row.id}</CellText>,
    },
    {
      key: "date",
      header: "Date",
      sortable: true,
      width: "w-[120px]",
      render: (row) => <CellMuted>{row.date}</CellMuted>,
    },
    {
      key: "customer",
      header: "Customer",
      sortable: true,
      width: "w-60",
      render: (row) => <CellTextSubtitle title={row.customer} subtitle={row.email} />,
    },
    {
      key: "total",
      header: "Total",
      sortable: true,
      width: "w-[100px]",
      render: (row) => <CellText>{row.total}</CellText>,
    },
    {
      key: "payment",
      header: "Payment",
      sortable: true,
      width: "w-[120px]",
      render: (row) => <CellMuted>{row.payment}</CellMuted>,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      width: "w-[130px]",
      render: (row) => {
        const meta = orderStatusMap[row.status];
        return <StatusBadge label={meta.label} color={meta.color} />;
      },
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex items-start justify-between max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:[&>div]:min-w-0 max-sm:[&>div]:max-w-full max-sm:[&>div]:flex-wrap">
        <div className="flex flex-col gap-1">
          <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">Product Details</h1>
          <Breadcrumbs
            items={[
              { label: "Dashboard", href: "/templates/ecommerce" },
              { label: "Product", href: "/templates/ecommerce/products" },
              { label: product.name },
            ]}
          />
        </div>
        <div className="flex items-center gap-3">
          <Button
            iconLeft={<PenNewSquareLinear size={16} />}
            onClick={() => router.push(`/templates/ecommerce/products/${productId}/edit`)}
          >
            Edit
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <TabBar className="max-w-full overflow-x-auto" tabs={tabs} onChange={setActiveTabIndex} />

      {/* Details Tab */}
      {activeTabValue === "details" && (
        <div className="flex flex-col items-start gap-4 lg:flex-row">
          <Panel variant="custom" className="w-full shrink-0 rounded-card bg-background p-6 outline outline-1 outline-offset-[-1px] outline-fg-grey-200 lg:w-[320px]">
            <img src={product.imageUrl} alt={product.name} className="aspect-square w-full rounded-3xl object-cover" />
          </Panel>

          {/* Product Info */}
          <Panel variant="custom" className="w-full min-w-0 flex-1 p-6 bg-background rounded-card outline outline-1 outline-offset-[-1px] outline-fg-grey-200 flex flex-col gap-6">
            <div className="relative">
              <p className="mb-1 pr-24 text-sm text-fg-grey-700">{product.category || "Unassigned"}</p>
              <h2 className="mb-4 break-words text-display-l font-semibold text-fg-black">{product.name}</h2>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                {hasDemoHistory && (
                  <>
                    <span className="text-fg-grey-700">Sold:</span>
                    <span className="text-fg-black font-medium">1,316</span>
                    <span className="text-fg-grey-200">|</span>
                    <span className="text-fg-grey-700">Rating:</span>
                    <StarBold size={14} color={"var(--fg-yellow-500)"} />
                    <span className="text-fg-black font-medium">4.5/5</span>
                    <span className="text-fg-grey-200">|</span>
                  </>
                )}
                <span className="text-fg-grey-700">Stock:</span>
                <span className="text-fg-black font-medium">{product.stock}</span>
                {hasDemoHistory && (
                  <>
                    <span className="text-fg-grey-200">|</span>
                    <span className="text-fg-grey-700">Message:</span>
                    <span className="text-fg-black font-medium">25</span>
                  </>
                )}
              </div>
              {hasDemoHistory && (
                <p className="mt-2 text-xs text-fg-grey-700">
                  Sold, rating, message count, variants and dimensions are demonstration data.
                </p>
              )}
              <span className="absolute top-0 right-0">
                <StatusBadge {...statusMap[product.status]} />
              </span>
            </div>

            <p className="text-display-l font-semibold text-fg-black">${product.price.toFixed(2)}</p>
            <div className="h-px bg-fg-grey-200" />

            {hasDemoHistory && (
            <div className="flex flex-col gap-3">
              <p className="text-base font-medium text-fg-black">Color Variant:</p>
              <div className="flex items-center gap-2">
                {[
                  { name: "Black", color: "bg-fg-black" },
                  { name: "Gray", color: "bg-fg-grey-500" },
                  { name: "Red", color: "bg-fg-red" },
                ].map((variant) => (
                  <div
                    key={variant.name}
                    className="h-10 px-3 pr-3.5 rounded-lg outline outline-1 outline-fg-grey-200 inline-flex items-center gap-1"
                  >
                    <span className={`w-5 h-5 rounded-full ${variant.color}`} />
                    <span className="text-sm font-medium text-fg-grey-700">{variant.name}</span>
                  </div>
                ))}
              </div>
            </div>
            )}

            <div className="flex flex-col gap-3">
              <p className="text-base font-medium text-fg-black">Description:</p>
              <p className="text-base text-fg-grey-700 leading-6">
                {productDescription(product) || "No description."}
              </p>
            </div>

            {hasDemoHistory && (
            <div className="flex flex-col gap-3">
              <p className="text-base font-medium text-fg-black">Weight & Dimension:</p>
              <p className="text-base text-fg-grey-700">0.25kg / 10 CM,10 CM,7 CM (H,L,W)</p>
            </div>
            )}

            <div className="h-px bg-fg-grey-200" />
            <div className="flex items-center justify-between text-sm font-medium">
              <div className="flex items-center gap-1">
                <span className="text-fg-grey-700">SKU:</span>
                <span className="text-fg-black">#{product.sku}</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-fg-grey-700">Created:</span>
                <span className="text-fg-black">{product.addedDate}</span>
              </div>
            </div>
          </Panel>
        </div>
      )}

      {/* Orders Tab */}
      {activeTabValue === "orders" && (
        hasDemoHistory ? (
          <div className="flex flex-col gap-3">
            <DemoNotice>Demonstration order history. These sample orders are not linked to this product&apos;s stock or sales.</DemoNotice>
            <PagedDataTable<ProductOrderItem>
              getRowKey={(row) => row.id}
              locale="en"
              pageSize={5}
              columns={orderColumns}
              rows={orderList}
            />
          </div>
        ) : (
          <Panel variant="custom" className="bg-background rounded-card outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6">
            <p className="text-sm text-fg-grey-700">No orders yet for this product.</p>
          </Panel>
        )
      )}

      {/* Reviews Tab */}
      {activeTabValue === "reviews" && (
        <Panel variant="custom" className="bg-background rounded-card outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6 flex flex-col gap-6">
          <h3 className="text-xl font-semibold text-fg-black">Customer Reviews</h3>
          {hasDemoHistory ? (
          <div className="flex flex-col gap-4">
            <DemoNotice>Demonstration reviews.</DemoNotice>
            {reviewList.map((review) => (
              <div key={review.id} className="p-4 rounded-xl outline outline-1 outline-fg-grey-200 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-fg-black">{review.customer}</span>
                  <span className="text-xs text-fg-grey-700">{review.date}</span>
                </div>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <StarBold key={i} size={14} color={i < review.rating ? "var(--fg-yellow-500)" : "var(--fg-black-50)"} />
                  ))}
                </div>
                <p className="text-sm text-fg-grey-700">{review.comment}</p>
              </div>
            ))}
          </div>
          ) : (
            <p className="text-sm text-fg-grey-700">No reviews yet for this product.</p>
          )}
        </Panel>
      )}

      {/* Messages Tab */}
      {activeTabValue === "messages" && (
        <Panel variant="custom" className="bg-background rounded-card outline outline-1 outline-offset-[-1px] outline-fg-grey-200 p-6 flex flex-col gap-6">
          <h3 className="text-xl font-semibold text-fg-black">Messages</h3>
          {hasDemoHistory ? (
          <div className="flex flex-col gap-4">
            <DemoNotice>Demonstration messages.</DemoNotice>
            {messageList.map((msg) => (
              <div key={msg.id} className="p-4 rounded-xl outline outline-1 outline-fg-grey-200 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-fg-black">{msg.customer}</span>
                  <span className="text-xs text-fg-grey-700">{msg.date}</span>
                </div>
                <p className="text-sm text-fg-grey-700">{msg.message}</p>
              </div>
            ))}
          </div>
          ) : (
            <p className="text-sm text-fg-grey-700">No messages yet for this product.</p>
          )}
        </Panel>
      )}
    </div>
  );
}

function DemoNotice({ children }: { children: ReactNode }) {
  return (
    <p role="note" className="text-sm text-fg-grey-700">
      <span className="mr-2 inline-flex h-6 items-center rounded-full bg-fg-grey-200 px-2.5 text-xs font-medium text-fg-black">
        Demo data
      </span>
      {children}
    </p>
  );
}
