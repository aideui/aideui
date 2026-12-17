"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import { notFound, useParams, useRouter } from "next/navigation";
import { Breadcrumbs, Button, HistoryItem, StatusBadge, type StatusBadgeColor } from "@aideui/core";
import {
  FileTextBoldDuotone,
  EyeBoldDuotone,
  UserBoldDuotone,
  LetterBoldDuotone,
  PhoneBoldDuotone,
  CardBoldDuotone,
  BoxBoldDuotone,
  MapPointBoldDuotone,
  DocumentBoldDuotone,
} from "@aideui/core/icons";
import { Panel, Modal, InfoRow } from "@/app/templates/_shared";
import { useShopRecords } from "../../_shop-records";
import {
  NOT_PROVIDED,
  findOrderByRouteId,
  formatMoney,
  invoiceIdFor,
  orderHref,
  orderLines,
  orderSummaryLines,
  statusLabel,
  type OrderStatus,
} from "../_orders";

const statusColor: Record<OrderStatus, StatusBadgeColor> = {
  processing: "yellow",
  shipped: "cyan",
  delivered: "green",
  canceled: "red",
};

type TrackingStep = { title: string; color: "green" | "purple" | "gray" };

const trackingTitles = ["Order Placed", "Payment Succeeded", "Confirmed", "Processing", "Awaiting Pickup", "Shipping", "Delivered"];
/** Index of the step currently in progress (purple) per status; earlier steps are done. */
const trackingCurrentIndex: Record<Exclude<OrderStatus, "canceled">, number> = { processing: 3, shipped: 5, delivered: 6 };

function trackingStepsFor(status: OrderStatus): TrackingStep[] {
  if (status === "canceled") {
    return [{ title: "Order Placed", color: "green" }, { title: "Canceled", color: "purple" }];
  }
  const current = trackingCurrentIndex[status];
  return trackingTitles.map((title, i) => ({
    title,
    color: i < current || status === "delivered" ? "green" : i === current ? "purple" : "gray",
  }));
}

export default function OrderDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false);
  const { orderList } = useShopRecords();
  const order = findOrderByRouteId(id, orderList);
  if (!order) notFound();

  const lineItems = orderLines(order);
  const summaryLines = orderSummaryLines(order);
  const trackingSteps = trackingStepsFor(order.status);

  return (
    <>
      <Modal
        open={isTrackingModalOpen}
        onClose={() => setIsTrackingModalOpen(false)}
        title={`Tracking ${order.id}`}
      >
        <div className="p-6 flex flex-col gap-1">
          {trackingSteps.map((step, i) => (
            <HistoryItem
              key={i}
              variant="regular"
              color={step.color}
              title={step.title}
              showConnector={i < trackingSteps.length - 1}
            />
          ))}
        </div>
      </Modal>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">Order {order.id}</h1>
          <Breadcrumbs ariaLabel="Breadcrumbs" items={[
            { label: "Orders", href: "/templates/ecommerce/orders" },
            { label: "Order Details" },
          ]} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="tertiary" iconLeft={<EyeBoldDuotone size={16} />} onClick={() => setIsTrackingModalOpen(true)}>
            Track order
          </Button>
          <Button iconLeft={<FileTextBoldDuotone size={16} />} onClick={() => router.push(`${orderHref(order)}/invoice`)}>
            View invoice
          </Button>
        </div>
      </div>

      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 flex flex-col gap-4">
          <Panel variant="template">
            <dl className="grid grid-cols-2 gap-4 text-sm font-medium text-fg-grey-700 sm:grid-cols-4">
              <div>
                <dt>Status</dt>
                <dd className="flex"><StatusBadge color={statusColor[order.status]} label={statusLabel(order.status)} /></dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd className="mt-2.5 text-fg-black">{order.date}</dd>
              </div>
              <div>
                <dt>Invoice</dt>
                <dd className="mt-2.5 text-fg-black">{invoiceIdFor(order)}</dd>
              </div>
              <div>
                <dt>Items</dt>
                <dd className="mt-2.5 text-fg-black">{lineItems.length}</dd>
              </div>
            </dl>
          </Panel>

          {/* Order items */}
          <Panel variant="template" title="Order Items">
            {lineItems.map(item => (
              <div key={item.key} className="grid grid-cols-2 items-center gap-4 text-sm font-medium sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-6">
                <div className="col-span-2 flex min-w-0 items-center gap-3 sm:col-span-1">
                  <img src={item.imageUrl} alt="" className="size-14 shrink-0 rounded-xl object-cover bg-fg-grey-100" />
                  <p className="break-words text-fg-black">{item.name}</p>
                </div>
                <div>
                  <p className="text-xs text-fg-grey-700">Price</p>
                  <p className="mt-1 text-fg-grey-900">{item.priceLine}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-fg-grey-700">Total</p>
                  <p className="mt-1 text-fg-black">{item.total}</p>
                </div>
              </div>
            ))}
          </Panel>

          {/* Order summary */}
          <Panel variant="template" title="Order Summary">
            <div className="flex flex-col gap-4">
              {summaryLines.map((row) => (
                <div key={row.label} className="flex items-center gap-2 text-sm">
                  <span className="flex-1 text-fg-grey-700 font-medium">{row.label}</span>
                  <span className="font-semibold text-fg-black whitespace-nowrap">{row.value}</span>
                </div>
              ))}
              <div className="h-px bg-fg-grey-200" />
              <div className="flex items-center gap-2 text-base font-semibold text-fg-black">
                <span className="flex-1">Total</span>
                <span className="whitespace-nowrap">{formatMoney(order.total)}</span>
              </div>
            </div>
          </Panel>
        </div>

        {/* Right sidebar */}
        <div className="min-w-0 grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
          {/* General Information */}
          <Panel variant="template" title="General Information">
            <div className="flex flex-col gap-5">
              <InfoRow icon={<UserBoldDuotone size={20} />} label="Customer">
                {order.customer}
              </InfoRow>
              <InfoRow icon={<LetterBoldDuotone size={20} />} label="Email">
                <span className="break-all">{order.email}</span>
              </InfoRow>
              <InfoRow icon={<PhoneBoldDuotone size={20} />} label="Phone Number">
                {order.phone ?? NOT_PROVIDED}
              </InfoRow>
              <InfoRow icon={<CardBoldDuotone size={20} />} label="Payment Method">
                {order.payment}
              </InfoRow>
              <InfoRow icon={<BoxBoldDuotone size={20} />} label="Shipping Method">
                {order.shippingMethod ?? NOT_PROVIDED}
              </InfoRow>
            </div>
          </Panel>

          {/* Address */}
          <Panel variant="template" title="Address">
            <div className="flex flex-col gap-5">
              <InfoRow icon={<MapPointBoldDuotone size={20} />} label="Shipping Address">
                <p>{order.customer}</p>
                <p className="whitespace-pre-line break-words">{order.shippingAddress ?? NOT_PROVIDED}</p>
              </InfoRow>
              <InfoRow icon={<DocumentBoldDuotone size={20} />} label="Billing Address">
                <p>{order.customer}</p>
                <p>{NOT_PROVIDED}</p>
              </InfoRow>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
