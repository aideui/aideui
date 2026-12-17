"use client";

/* eslint-disable @next/next/no-img-element */

import { Panel } from "@aideui/core";
import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  CellImageText,
  DataTable,
  DropdownMenu,
  StatusBadge,
  StatCard,
  Button,
  IconButton,
  Breadcrumbs,
  TabBar,
  ReviewItem,
  ChartCard,
  SmoothLineChart,
  StyledLink,
} from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { Modal } from "@/app/templates/_shared";
import { useShopRecords, type CustomerItem } from "../../_shop-records";
import {
  DeleteRecordDialog,
  DetailFilterButton,
  DetailSearchInput,
  EditRecordModal,
  copyText,
  emptyListMessage,
  isNewShopRecord,
  moneyValue,
  useDetailList,
  type EditField,
  type FilterOption,
} from "../../_detail-list";
import {
  PhoneCallingLinear,
  ChatRoundLinear,
  PenLinear,
  MenuDotsBold,
  EyeLinear,
  TrashBinMinimalisticLinear,
  CopyLinear,
} from "@aideui/core/icons";

interface OrderHistoryItem {
  id: string;
  productName: string;
  subText: string;
  imageUrl: string;
  grandTotal: string;
  status: "processing" | "canceled" | "shipped" | "delivered";
}

interface CustomerReview {
  id: string;
  reviewerName: string;
  reviewedAt: string;
  avatarUrl: string;
  rating: number;
  comment: string;
}

interface RecentOrderItem {
  name: string;
  countLabel: string;
  total: string;
  imageUrl: string;
}

interface ActivityItem {
  title: string;
  description: string;
  pills?: { label: string; color: "purple" | "green" | "yellow" }[];
  datetime: string;
  rating?: number;
}

type CustomerEditKey = "name" | "email" | "phone" | "address";

type CopyHandler = (label: string, value: string, prefix?: string) => void;

const statusColorMap: Record<OrderHistoryItem["status"], "yellow" | "red" | "cyan" | "green"> = {
  processing: "yellow",
  canceled: "red",
  shipped: "cyan",
  delivered: "green",
};

const statusLabelMap: Record<OrderHistoryItem["status"], string> = {
  processing: "Processing",
  canceled: "Canceled",
  shipped: "Shipped",
  delivered: "Delivered",
};

const orderStatusOptions: FilterOption[] = Object.entries(statusLabelMap).map(([value, label]) => ({ value, label }));

const reviewerAvatars = [
  "https://images.unsplash.com/photo-1502685104226-ee32379fefbe?w=80&h=80&fit=crop&crop=face",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80&h=80&fit=crop&crop=face",
  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=80&h=80&fit=crop&crop=face",
];

// Demo data, shown only for the seeded customers.

const orderHistoryList: OrderHistoryItem[] = [
  { id: "1", productName: "Handmade Pouch", subText: "+3 other products", imageUrl: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=64&h=64&fit=crop", grandTotal: "$121.00", status: "processing" },
  { id: "2", productName: "Smartwatch E2", subText: "+1 other products", imageUrl: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=64&h=64&fit=crop", grandTotal: "$590.00", status: "processing" },
  { id: "3", productName: "Smartwatch E1", subText: "", imageUrl: "https://images.unsplash.com/photo-1546868871-af0de0ae72be?w=64&h=64&fit=crop", grandTotal: "$125.00", status: "canceled" },
  { id: "4", productName: "Headphone G1 Pro", subText: "+1 other products", imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=64&h=64&fit=crop", grandTotal: "$348.00", status: "shipped" },
  { id: "5", productName: "Iphone X", subText: "", imageUrl: "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=64&h=64&fit=crop", grandTotal: "$607.00", status: "delivered" },
];

const recentOrders: RecentOrderItem[] = [
  { name: "Logic Mouse", countLabel: "+2 product", total: "$17,678", imageUrl: "https://images.unsplash.com/photo-1527814050087-3793815479db?w=80&h=80&fit=crop" },
  { name: "PS Controller", countLabel: "", total: "$5,500", imageUrl: "https://images.unsplash.com/photo-1592840496694-26d035b52b48?w=80&h=80&fit=crop" },
  { name: "Ximi Keyboard", countLabel: "+2 product", total: "$2,500", imageUrl: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=80&h=80&fit=crop" },
  { name: "Audia Earphone", countLabel: "+1 product", total: "$7,456", imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=80&h=80&fit=crop" },
  { name: "Sams S14 Pro", countLabel: "", total: "$24,189", imageUrl: "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=80&h=80&fit=crop" },
  { name: "Sams A13 5G", countLabel: "+1 product", total: "$8,790", imageUrl: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=80&h=80&fit=crop" },
];

const activityItems: ActivityItem[] = [
  {
    title: "Order Delivered",
    description: "Order #456091 has been delivered",
    pills: [
      { label: "Shipped", color: "purple" },
      { label: "Delivered", color: "green" },
    ],
    datetime: "04/10/25, 12:45",
  },
  {
    title: "Review",
    description: "Order #456090 has been reviewed",
    datetime: "02/10/25, 06:15",
    rating: 4,
  },
  {
    title: "Order Placed",
    description: "Order #456089 has been placed",
    pills: [{ label: "Processing", color: "yellow" }],
    datetime: "30/09/25, 09:00",
  },
];

const buyStatisticData = [
  620, 600, 660, 580, 590, 700, 750, 820, 700, 660, 640, 620,
];
const buyStatisticMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const buyStatisticActiveIndex = 6;
const formatDollars = (value: number) => `$${value.toLocaleString("en-US")}`;
const buyStatisticTotal = formatDollars(buyStatisticData.reduce((sum, value) => sum + value, 0));

const customerReviews: CustomerReview[] = [
  { id: "r1", reviewerName: "Sin Tae", reviewedAt: "20 Dec 2022, 08:00", avatarUrl: reviewerAvatars[0], rating: 5, comment: "Excellent communication and very fast delivery. Quality of the product matches the description." },
  { id: "r2", reviewerName: "Peg Legge", reviewedAt: "18 Dec 2022, 11:30", avatarUrl: reviewerAvatars[1], rating: 4, comment: "Product is good but packaging could be better. Overall satisfied with the purchase." },
  { id: "r3", reviewerName: "Jack Thompson", reviewedAt: "12 Dec 2022, 14:20", avatarUrl: reviewerAvatars[2], rating: 5, comment: "Highly recommend this seller. Great quality and price." },
];

const customerTabs = ["Overview", "Orders", "Reviews", "Attachment"];

const customerEditFields: EditField<CustomerEditKey>[] = [
  { key: "name", required: true, label: "Name" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone Number" },
  { key: "address", label: "Address", multiline: true },
];

const customersHref = "/templates/ecommerce/customers";

function ActivityPill({ label, color }: { label: string; color: "purple" | "green" | "yellow" }) {
  const map: Record<typeof color, string> = {
    purple: "bg-fg-violet-50 text-fg-violet",
    green: "bg-fg-green-50 text-fg-green",
    yellow: "bg-fg-yellow-50 text-fg-yellow-600",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${map[color]}`}>
      {label}
    </span>
  );
}

function StarRow({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= rating ? "text-fg-yellow-500" : "text-fg-grey-200"}>
          ★
        </span>
      ))}
      <span className="ml-1 text-xs font-medium text-fg-grey-700">{rating.toFixed(1)}/5</span>
    </div>
  );
}

function CustomerSidebar({ customer, isNewCustomer, onCopy }: { customer: CustomerItem; isNewCustomer: boolean; onCopy: CopyHandler }) {
  return (
    <Panel variant="custom" as="aside" className="w-full xl:w-[336px] shrink-0 rounded-card border border-fg-grey-200 bg-background p-6 self-start">
      {/* Gradient header */}
      <div className="relative -mx-6 -mt-6 h-[120px] rounded-t-card bg-gradient-to-r from-fg-violet via-purple-300 to-fg-yellow-100" />

      {/* Avatar (overlapping) */}
      <div className="-mt-12 flex flex-col items-center gap-3">
        <img
          src={customer.avatarUrl}
          alt={customer.name}
          className="h-[100px] w-[100px] rounded-full border-4 border-white object-cover"
        />
        <div className="flex flex-col items-center gap-1">
          <h3 className="text-xl font-semibold text-fg-black">{customer.name}</h3>
          <p className="text-sm text-fg-grey-700">Customer since {customer.created}</p>
        </div>
      </div>

      {/* Call / Message */}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Button
          variant="tertiary"
          iconLeft={<PhoneCallingLinear size={16} />}
          disabled={!customer.phone}
          aria-label={customer.phone ? "Call: copy phone number (demo, no call is placed)" : "Call: no phone number on file"}
          onClick={() => customer.phone && onCopy("Phone number", customer.phone, "Demo only, no call was placed. ")}
        >
          Call
        </Button>
        <Button
          iconLeft={<ChatRoundLinear size={16} />}
          disabled={!customer.email}
          aria-label={customer.email ? "Message: copy email address (demo, nothing is sent)" : "Message: no email address on file"}
          onClick={() => customer.email && onCopy("Email address", customer.email, "Demo only, no message was sent. ")}
        >
          Message
        </Button>
      </div>

      {/* Contact info */}
      <div className="mt-5 space-y-4 border-t border-fg-grey-200 pt-5">
        {[
          { label: "Email", value: customer.email, copy: true },
          { label: "Phone Number", value: customer.phone, copy: true },
          { label: "Address", value: customer.address },
        ].map((field) => (
          <div key={field.label}>
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-fg-grey-700">{field.label}</p>
              {field.copy && field.value && (
                <IconButton
                  variant="ghost"
                  shape="square"
                  size="sm"
                  aria-label={`Copy ${field.label.toLowerCase()}`}
                  onClick={() => onCopy(field.label, field.value!)}
                >
                  <CopyLinear size={14} />
                </IconButton>
              )}
            </div>
            <p className="mt-1 text-sm font-medium leading-relaxed text-fg-black">{field.value || "Not provided"}</p>
          </div>
        ))}
      </div>

      {/* Activity timeline */}
      <div className="mt-5 space-y-5 border-t border-fg-grey-200 pt-5">
        {isNewCustomer ? (
          <p className="text-xs font-medium text-fg-grey-700">No activity yet.</p>
        ) : (
          <>
            <p className="text-xs font-medium text-fg-grey-700">Demo activity · not from this customer&apos;s records</p>
            {activityItems.map((item) => (
              <div key={item.description} className="flex gap-3">
                <img
                  src={customer.avatarUrl}
                  alt=""
                  className="h-9 w-9 shrink-0 rounded-full object-cover"
                />
                <div className="flex flex-1 flex-col gap-1">
                  <p className="text-sm font-medium text-fg-black">{item.title}</p>
                  <p className="text-xs leading-relaxed text-fg-grey-700">{item.description}</p>
                  {item.pills && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.pills.map((pill, i) => (
                        <span key={pill.label} className="contents">
                          <ActivityPill label={pill.label} color={pill.color} />
                          {i < item.pills!.length - 1 && (
                            <span className="text-fg-grey-700">→</span>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                  {item.rating && (
                    <div className="rounded-lg border border-fg-grey-200 bg-fg-grey-50 px-3 py-1.5 w-fit">
                      <StarRow rating={item.rating} />
                    </div>
                  )}
                  <p className="text-xs text-fg-grey-700">{item.datetime}</p>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </Panel>
  );
}

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { customerList } = useShopRecords();
  const customer = customerList.find((item) => item.id === id);
  if (!customer) return <CustomerNotFound id={id} />;
  return <CustomerDetail key={customer.id} customer={customer} />;
}

function CustomerNotFound({ id }: { id: string }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold leading-9 tracking-fg text-fg-black">Customer Not Found</h1>
        <Breadcrumbs
          items={[
            { label: "Dashboard", href: "/templates/ecommerce" },
            { label: "Customers", href: customersHref },
            { label: "Not Found" },
          ]}
        />
      </div>
      <Panel variant="custom" role="alert" className="rounded-card border border-fg-grey-200 bg-background p-6">
        <h2 className="text-xl font-semibold text-fg-black">This customer does not exist</h2>
        <p className="mt-2 text-sm text-fg-grey-700 [overflow-wrap:anywhere]">
          No customer exists with ID &ldquo;{id}&rdquo;. It may have been deleted.
        </p>
        <div className="mt-4">
          <StyledLink color="blue" href={customersHref}>Back to Customers</StyledLink>
        </div>
      </Panel>
    </div>
  );
}

function CustomerDetail({ customer }: { customer: CustomerItem }) {
  const router = useRouter();
  const { setCustomerList } = useShopRecords();
  const isNewCustomer = isNewShopRecord(customer.id);
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const activeTab = customerTabs[activeTabIndex];
  const [notice, setNotice] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [viewedOrder, setViewedOrder] = useState<OrderHistoryItem | null>(null);
  // Newly added customers have no history, so they never borrow the sample rows.
  const [orders, setOrders] = useState(() => (isNewCustomer ? [] : orderHistoryList));
  const reviews = isNewCustomer ? [] : customerReviews;
  const history = isNewCustomer ? [] : recentOrders;

  const orderList = useDetailList(orders, {
    searchText: (row) => [row.productName, row.subText, row.grandTotal, statusLabelMap[row.status]],
    facet: (row) => row.status,
    sortBy: {
      product: (row) => row.productName,
      grandTotal: (row) => moneyValue(row.grandTotal),
      status: (row) => statusLabelMap[row.status],
    },
  });

  const statisticCards = [
    { title: "Total Order", value: customer.orders.toLocaleString("en-US") },
    { title: "Balance", value: customer.balance },
    { title: "Status", value: customer.status === "online" ? "Online" : "Offline" },
  ];

  async function copyField(label: string, value: string, prefix = "") {
    const copied = await copyText(value);
    setNotice(copied ? `${prefix}${label} copied.` : `Couldn't copy the ${label.toLowerCase()}. Your browser blocked clipboard access.`);
  }

  const tableColumns = useMemo<ColumnDef<OrderHistoryItem>[]>(
    () => [
      {
        key: "product",
        header: "Product",
        sortable: true,
        width: "w-60",
        render: (row) => (
          <CellImageText src={row.imageUrl} title={row.productName} subtitle={row.subText || undefined} />
        ),
      },
      {
        key: "grandTotal",
        header: "Grand Total",
        sortable: true,
        width: "w-40",
        render: (row) => (
          <div className="flex h-10 items-center">
            <span className="text-xl font-semibold text-fg-black">{row.grandTotal}</span>
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        sortable: true,
        width: "w-32",
        render: (row) => <StatusBadge label={statusLabelMap[row.status]} color={statusColorMap[row.status]} />,
      },
      {
        key: "actions",
        header: "",
        width: "w-24",
        render: (row) => (
          <div className="flex h-10 items-center justify-end gap-3">
            <IconButton variant="ghost" shape="square" size="sm" aria-label={`View ${row.productName} order`} onClick={() => setViewedOrder(row)}>
              <EyeLinear size={16} />
            </IconButton>
            <IconButton
              variant="ghost"
              shape="square"
              size="sm"
              aria-label={`Remove ${row.productName} order`}
              onClick={() => {
                setOrders((current) => current.filter((item) => item.id !== row.id));
                setNotice(`Removed the ${row.productName} order from this demo list.`);
              }}
            >
              <TrashBinMinimalisticLinear size={16} />
            </IconButton>
          </div>
        ),
      },
    ],
    []
  );

  function saveCustomer(values: Record<CustomerEditKey, string>) {
    setCustomerList((current) =>
      current.map((item) =>
        item.id === customer.id
          ? {
              ...item,
              name: values.name.trim() || item.name,
              email: values.email.trim(),
              phone: values.phone.trim(),
              address: values.address.trim(),
            }
          : item
      )
    );
    setIsEditing(false);
    setNotice("Customer details saved.");
  }

  function deleteCustomer() {
    router.push(customersHref);
    setCustomerList((current) => current.filter((item) => item.id !== customer.id));
  }

  const sampleNote = isNewCustomer
    ? "This customer was just added, so there is no history, statistics, orders or reviews yet."
    : "Demo data · history, statistics, orders and reviews below are static samples, not this customer's records.";

  return (
    <>
      {isEditing && (
        <EditRecordModal
          title="Edit Customer"
          fields={customerEditFields}
          initialValues={{
            name: customer.name,
            email: customer.email,
            phone: customer.phone,
            address: customer.address ?? "",
          }}
          onCancel={() => setIsEditing(false)}
          onSave={saveCustomer}
        />
      )}
      <DeleteRecordDialog
        open={isDeleteOpen}
        noun="customer"
        name={customer.name}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={deleteCustomer}
      />
      <Modal open={viewedOrder !== null} onClose={() => setViewedOrder(null)} title="Order Details">
        {viewedOrder && (
          <div className="space-y-4 px-6 py-6">
            <CellImageText src={viewedOrder.imageUrl} title={viewedOrder.productName} subtitle={viewedOrder.subText || undefined} />
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="font-medium text-fg-grey-700">Grand Total</dt>
                <dd className="mt-1 font-semibold text-fg-black">{viewedOrder.grandTotal}</dd>
              </div>
              <div>
                <dt className="font-medium text-fg-grey-700">Status</dt>
                <dd className="mt-1">
                  <StatusBadge label={statusLabelMap[viewedOrder.status]} color={statusColorMap[viewedOrder.status]} />
                </dd>
              </div>
            </dl>
            <p className="text-sm text-fg-grey-700">Demo order · not linked to an order record.</p>
            <div className="flex justify-end">
              <Button variant="tertiary" onClick={() => setViewedOrder(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>

    <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
      {/* Main content */}
      <div className="min-w-0 flex-1 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:[&>div]:min-w-0 max-sm:[&>div]:max-w-full max-sm:[&>div]:flex-wrap">
          <div className="flex flex-col gap-1">
            <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold leading-9 tracking-fg text-fg-black">
              Customer Details
            </h1>
            <Breadcrumbs
              items={[
                { label: "Dashboard", href: "/templates/ecommerce" },
                { label: "Customers", href: customersHref },
                { label: customer.name },
              ]}
            />
          </div>
          <div className="flex items-center gap-3">
            <DropdownMenu
              align="end"
              items={[
                { label: "Copy customer ID", icon: <CopyLinear size={16} />, onSelect: () => void copyField("Customer ID", customer.id) },
                { type: "divider" },
                { label: "Delete customer", danger: true, icon: <TrashBinMinimalisticLinear size={16} />, onSelect: () => setIsDeleteOpen(true) },
              ]}
              trigger={
                <IconButton variant="tertiary" aria-label="More customer actions">
                  <MenuDotsBold size={20} />
                </IconButton>
              }
            />
            <Button iconLeft={<PenLinear size={16} />} onClick={() => setIsEditing(true)}>Edit</Button>
          </div>
        </div>
        <p role="status" className="text-sm font-medium text-fg-grey-700 empty:hidden">{notice}</p>

        {/* Stat cards */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {statisticCards.map((card) => (
            <StatCard
              key={card.title}
              title={card.title}
              value={card.value}
              theme="white"
            />
          ))}
        </div>

        {/* TabBar */}
        <div className="border-b border-fg-grey-200">
          <TabBar
            className="max-w-full overflow-x-auto"
            tabs={customerTabs.map((tab, i) => ({
              label: tab,
              active: i === activeTabIndex,
            }))}
            onChange={setActiveTabIndex}
          />
        </div>
        <p className="text-sm text-fg-grey-700">{sampleNote}</p>

        {/* Overview tab */}
        {activeTab === "Overview" && (
          <div className="grid grid-cols-1 gap-4 2xl:grid-cols-[336px_minmax(0,1fr)]">
            {/* History card */}
            <Panel variant="custom" className="rounded-card border border-fg-grey-200 bg-background p-5">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-fg-black">History</h3>
                <p className="text-xs text-fg-grey-700">{isNewCustomer ? "Recent orders" : "Recent orders · demo history"}</p>
              </div>
              {history.length ? (
                <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                  {history.map((order) => (
                    <div key={order.name} className="flex items-center gap-3">
                      <img
                        src={order.imageUrl}
                        alt={order.name}
                        className="h-12 w-12 shrink-0 rounded-lg object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-medium text-fg-black">{order.name}</p>
                        {order.countLabel && (
                          <p className="text-xs text-fg-grey-700">{order.countLabel}</p>
                        )}
                      </div>
                      <p className="shrink-0 text-sm font-medium text-fg-black">{order.total}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-fg-grey-700">No orders yet.</p>
              )}
            </Panel>

            {/* Buy Statistic chart */}
            <ChartCard
              title="Buy Statistic"
              subtitle={isNewCustomer ? "Monthly spend" : "Monthly spend · demo data"}
              size="full"
              minHeight="min-h-[520px]"
            >
              {isNewCustomer ? (
                <p className="px-6 pb-6 pt-24 text-center text-sm text-fg-grey-700">
                  No purchases yet, so there is nothing to chart.
                </p>
              ) : (
                <div className="pb-6 sm:px-6">
                  <div className="mb-4 flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-fg-blue-50">
                      <span className="h-3 w-3 rounded-full bg-fg-blue" />
                    </span>
                    <div>
                      <p className="text-xs text-fg-grey-700">Demo total, Jan–Dec</p>
                      <span className="text-2xl font-semibold text-fg-black">{buyStatisticTotal}</span>
                    </div>
                  </div>
                  <SmoothLineChart
                    series={[{ data: buyStatisticData, color: "blue" }]}
                    accent="blue"
                    activeIndex={buyStatisticActiveIndex}
                    showTooltip
                    tooltipItems={[{
                      label: buyStatisticMonths[buyStatisticActiveIndex],
                      value: formatDollars(buyStatisticData[buyStatisticActiveIndex]),
                      color: "bg-fg-blue",
                    }]}
                    showYAxis
                    yAxisLabels={["$200", "$400", "$600", "$800", "$1k", "$1.2k"]}
                    xAxisLabels={buyStatisticMonths}
                    height="h-72"
                  />
                </div>
              )}
            </ChartCard>
          </div>
        )}

        {/* Orders tab */}
        {activeTab === "Orders" && (
          <DataTable<OrderHistoryItem>
            {...orderList.table}
            showCheckbox={false}
            locale="en"
            title="Order History"
            headerActions={
              <div className="flex flex-wrap items-center gap-3">
                <DetailSearchInput label="orders" value={orderList.query} onChange={orderList.setQuery} />
                <DetailFilterButton groupTitle="Status" options={orderStatusOptions} selected={orderList.facets} onApply={orderList.setFacets} />
              </div>
            }
            columns={tableColumns}
            emptyState={emptyListMessage("orders", orders.length > 0, orderList.isFiltered)}
          />
        )}

        {/* Reviews tab */}
        {activeTab === "Reviews" && (
          <Panel variant="custom" className="space-y-3 rounded-card border border-fg-grey-200 bg-background p-5">
            {reviews.map((review) => (
              <ReviewItem
                key={review.id}
                name={review.reviewerName}
                date={review.reviewedAt}
                avatar={review.avatarUrl}
                rating={review.rating}
                ratingLabel="Rating"
                content={review.comment}
              />
            ))}
            {!reviews.length && <p className="py-6 text-center text-sm text-fg-grey-700">No reviews yet.</p>}
          </Panel>
        )}

        {/* Attachment tab */}
        {activeTab === "Attachment" && (
          <Panel variant="custom" className="rounded-card border border-fg-grey-200 bg-background p-8 text-center text-sm text-fg-grey-700">
            No attachments yet.
          </Panel>
        )}
      </div>

      {/* Right sidebar */}
      <CustomerSidebar customer={customer} isNewCustomer={isNewCustomer} onCopy={(label, value, prefix) => void copyField(label, value, prefix)} />
    </div>
    </>
  );
}
