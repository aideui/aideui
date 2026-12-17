"use client";

import { Panel } from "@aideui/core";
import { useState, useMemo, type Key } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  CellImageText,
  CellText,
  Checkbox,
  DataTable,
  DropdownMenu,
  StatusBadge,
  StatCard,
  Button,
  IconButton,
  Breadcrumbs,
  TabBar,
  ReviewItem,
  Grid,
  StyledLink,
} from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { Modal } from "@/app/templates/_shared";
import { useShopRecords, type SellerItem } from "../../_shop-records";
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
  StarBold,
} from "@aideui/core/icons";

// --- Types ---

interface OrderRowItem {
  id: string;
  productName: string;
  subText: string;
  imageUrl: string;
  grandTotal: string;
  status: "processing" | "canceled" | "shipped" | "delivered";
}

interface SellerProductRowItem {
  id: string;
  productName: string;
  variantLabel: string;
  imageUrl: string;
  stock: number;
  price: string;
  status: "low_stock" | "published" | "draft" | "sold_out";
}

interface SellerReviewItem {
  id: string;
  reviewerName: string;
  reviewedAt: string;
  avatarUrl: string;
  rating: number;
  comment: string;
  attachments?: string[];
  moreCount?: number;
}

type AttachmentKind = "image" | "wav" | "zip" | "pdf" | "mp4";

interface SellerAttachmentItem {
  id: string;
  fileName: string;
  fileSize: string;
  kind: AttachmentKind;
  previewUrl?: string;
}

type SellerEditKey = "storeName" | "ownerLabel" | "email" | "phone" | "address";

// --- Status maps ---

const orderStatusColorMap: Record<OrderRowItem["status"], "yellow" | "red" | "cyan" | "green"> = {
  processing: "yellow",
  canceled: "red",
  shipped: "cyan",
  delivered: "green",
};

const orderStatusLabelMap: Record<OrderRowItem["status"], string> = {
  processing: "Processing",
  canceled: "Canceled",
  shipped: "Shipped",
  delivered: "Delivered",
};

const productStatusColorMap: Record<SellerProductRowItem["status"], "yellow" | "green" | "grey" | "red"> = {
  low_stock: "yellow",
  published: "green",
  draft: "grey",
  sold_out: "red",
};

const productStatusLabelMap: Record<SellerProductRowItem["status"], string> = {
  low_stock: "Low Stock",
  published: "Published",
  draft: "Draft",
  sold_out: "Sold Out",
};

const attachmentKindLabelMap: Record<AttachmentKind, string> = {
  image: "Image",
  wav: "Audio",
  zip: "Archive",
  pdf: "PDF",
  mp4: "Video",
};

const toOptions = (labels: Record<string, string>): FilterOption[] =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

const orderStatusOptions = toOptions(orderStatusLabelMap);
const productStatusOptions = toOptions(productStatusLabelMap);
const attachmentKindOptions = toOptions(attachmentKindLabelMap);
const ratingOptions: FilterOption[] = [5, 4, 3, 2, 1].map((stars) => ({
  value: String(stars),
  label: `${stars} star${stars === 1 ? "" : "s"}`,
}));

// --- Demo data (shown only for the seeded sellers) ---

const productImages = [
  "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=64&h=64&fit=crop",
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=64&h=64&fit=crop",
  "https://images.unsplash.com/photo-1546868871-af0de0ae72be?w=64&h=64&fit=crop",
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=64&h=64&fit=crop",
  "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=64&h=64&fit=crop",
];

const orderRowsSource: OrderRowItem[] = [
  { id: "1", productName: "Handmade Pouch", subText: "+3 other products", imageUrl: productImages[0], grandTotal: "$121.00", status: "processing" },
  { id: "2", productName: "Smartwatch E2", subText: "+1 other products", imageUrl: productImages[1], grandTotal: "$590.00", status: "processing" },
  { id: "3", productName: "Smartwatch E1", subText: "", imageUrl: productImages[2], grandTotal: "$125.00", status: "canceled" },
  { id: "4", productName: "Headphone G1 Pro", subText: "+1 other products", imageUrl: productImages[3], grandTotal: "$348.00", status: "shipped" },
  { id: "5", productName: "Iphone X", subText: "", imageUrl: productImages[4], grandTotal: "$607.00", status: "delivered" },
];

const sellerProductRows: SellerProductRowItem[] = [
  { id: "p1", productName: "Handmade Pouch", variantLabel: "3 Variants", imageUrl: productImages[0], stock: 10, price: "$121.00", status: "low_stock" },
  { id: "p2", productName: "Smartwatch E2", variantLabel: "2 Variants", imageUrl: productImages[1], stock: 204, price: "$590.00", status: "published" },
  { id: "p3", productName: "Smartwatch E1", variantLabel: "3 Variants", imageUrl: productImages[2], stock: 48, price: "$125.00", status: "draft" },
  { id: "p4", productName: "Headphone G1 Pro", variantLabel: "1 Variant", imageUrl: productImages[3], stock: 401, price: "$348.00", status: "published" },
  { id: "p5", productName: "Iphone X", variantLabel: "4 Variants", imageUrl: productImages[4], stock: 0, price: "$607.00", status: "sold_out" },
];

const reviewComment = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Quisque nisl dui, fringilla ac venenatis ut, varius at arcu. Duis non mollis nisl.";

const reviewAvatars = [
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&h=80&fit=crop&crop=face",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80&h=80&fit=crop&crop=face",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=80&h=80&fit=crop&crop=face",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=80&h=80&fit=crop&crop=face",
];

const sellerReviews: SellerReviewItem[] = [
  { id: "r1", reviewerName: "Sin Tae", reviewedAt: "20 Dec 2022, 08:00", avatarUrl: reviewAvatars[0], rating: 5, comment: reviewComment, attachments: [productImages[0], productImages[1], productImages[2]], moreCount: 3 },
  { id: "r2", reviewerName: "Peg Legge", reviewedAt: "20 Dec 2022, 08:00", avatarUrl: reviewAvatars[1], rating: 2, comment: reviewComment },
  { id: "r3", reviewerName: "Jack Thompson", reviewedAt: "20 Dec 2022, 08:00", avatarUrl: reviewAvatars[2], rating: 4, comment: reviewComment, attachments: [productImages[0], productImages[1], productImages[2]], moreCount: 3 },
  { id: "r4", reviewerName: "Rita Book", reviewedAt: "20 Dec 2022, 08:00", avatarUrl: reviewAvatars[3], rating: 5, comment: reviewComment, attachments: [productImages[0], productImages[1], productImages[2]], moreCount: 3 },
];

const attachmentBadgeStyles: Record<Exclude<AttachmentKind, "image">, { wrapper: string; label: string }> = {
  wav: { wrapper: "bg-fg-blue-100", label: "bg-fg-blue-500 text-white" },
  zip: { wrapper: "bg-fg-yellow-100", label: "bg-fg-yellow-500 text-white" },
  pdf: { wrapper: "bg-fg-red-100", label: "bg-fg-red text-white" },
  mp4: { wrapper: "bg-fg-blue-100", label: "bg-fg-blue text-white" },
};

const sellerAttachments: SellerAttachmentItem[] = [
  { id: "a1", fileName: "Storefront banner.jpg", fileSize: "240 KB", kind: "image", previewUrl: productImages[0] },
  { id: "a2", fileName: "Welcome message.wav", fileSize: "1.2 MB", kind: "wav" },
  { id: "a3", fileName: "Headphone G1 Pro.jpg", fileSize: "180 KB", kind: "image", previewUrl: productImages[3] },
  { id: "a4", fileName: "Product photos.zip", fileSize: "8.4 MB", kind: "zip" },
  { id: "a5", fileName: "Iphone X.jpg", fileSize: "210 KB", kind: "image", previewUrl: productImages[4] },
  { id: "a6", fileName: "Seller agreement.pdf", fileSize: "320 KB", kind: "pdf" },
  { id: "a7", fileName: "Smartwatch E1.jpg", fileSize: "150 KB", kind: "image", previewUrl: productImages[2] },
  { id: "a8", fileName: "Unboxing video.mp4", fileSize: "24.6 MB", kind: "mp4" },
  { id: "a9", fileName: "Price list.zip", fileSize: "96 KB", kind: "zip" },
];

const sellerTabs = ["Orders", "Product", "Reviews", "Attachment"] as const;

const sellerEditFields: EditField<SellerEditKey>[] = [
  { key: "storeName", required: true, label: "Store Name" },
  { key: "ownerLabel", label: "Owner" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone Number" },
  { key: "address", label: "Address", multiline: true },
];

const sellersHref = "/templates/ecommerce/sellers";

// --- Component ---

export default function SellerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { sellerList } = useShopRecords();
  const seller = sellerList.find((item) => item.id === id);
  if (!seller) return <SellerNotFound id={id} />;
  return <SellerDetail key={seller.id} seller={seller} />;
}

function SellerNotFound({ id }: { id: string }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">Seller Not Found</h1>
        <Breadcrumbs
          items={[
            { label: "Dashboard", href: "/templates/ecommerce" },
            { label: "Seller", href: sellersHref },
            { label: "Not Found" },
          ]}
        />
      </div>
      <Panel variant="custom" role="alert" className="rounded-card border border-fg-grey-200 bg-background p-6">
        <h2 className="text-xl font-semibold text-fg-black">This seller does not exist</h2>
        <p className="mt-2 text-sm text-fg-grey-700 [overflow-wrap:anywhere]">
          No seller exists with ID &ldquo;{id}&rdquo;. It may have been deleted.
        </p>
        <div className="mt-4">
          <StyledLink color="blue" href={sellersHref}>Back to Sellers</StyledLink>
        </div>
      </Panel>
    </div>
  );
}

function SellerDetail({ seller }: { seller: SellerItem }) {
  const router = useRouter();
  const { setSellerList } = useShopRecords();
  const isNewSeller = isNewShopRecord(seller.id);
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const activeTab = sellerTabs[activeTabIndex];
  const [notice, setNotice] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [viewedOrder, setViewedOrder] = useState<OrderRowItem | null>(null);
  // Newly added sellers have no history, so they never borrow the sample rows.
  const [orders, setOrders] = useState(() => (isNewSeller ? [] : orderRowsSource));
  const [products, setProducts] = useState(() => (isNewSeller ? [] : sellerProductRows));
  const reviews = isNewSeller ? [] : sellerReviews;
  const [attachments, setAttachments] = useState(() => (isNewSeller ? [] : sellerAttachments));

  const orderList = useDetailList(orders, {
    searchText: (row) => [row.productName, row.subText, row.grandTotal, orderStatusLabelMap[row.status]],
    facet: (row) => row.status,
    sortBy: {
      product: (row) => row.productName,
      grandTotal: (row) => moneyValue(row.grandTotal),
      status: (row) => orderStatusLabelMap[row.status],
    },
  });
  const productList = useDetailList(products, {
    searchText: (row) => [row.productName, row.variantLabel, row.price, productStatusLabelMap[row.status]],
    facet: (row) => row.status,
    sortBy: {
      product: (row) => row.productName,
      stock: (row) => row.stock,
      price: (row) => moneyValue(row.price),
      status: (row) => productStatusLabelMap[row.status],
    },
  });
  const reviewList = useDetailList(reviews, {
    searchText: (row) => [row.reviewerName, row.comment, row.reviewedAt],
    facet: (row) => String(row.rating),
  });
  const attachmentList = useDetailList(attachments, {
    searchText: (row) => [row.fileName, row.fileSize, attachmentKindLabelMap[row.kind]],
    facet: (row) => row.kind,
  });
  const selectedAttachmentIds = attachmentList.table.selectedRowKeys;

  const contactFields = [
    { label: "Email", value: seller.email },
    { label: "Phone Number", value: seller.phone },
  ];

  const statCards = [
    { title: "Products", value: seller.productCount.toLocaleString("en-US"), theme: "white" as const },
    { title: "Earned", value: seller.earning, theme: "white" as const },
    { title: "Balance", value: seller.balance, theme: "white" as const },
  ];

  async function copyField(label: string, value: string, prefix = "") {
    const copied = await copyText(value);
    setNotice(copied ? `${prefix}${label} copied.` : `Couldn't copy the ${label.toLowerCase()}. Your browser blocked clipboard access.`);
  }

  const orderColumns = useMemo<ColumnDef<OrderRowItem>[]>(
    () => [
      {
        key: "product",
        header: "Product",
        sortable: true,
        width: "w-60",
        render: (row) => (
          <CellImageText
            src={row.imageUrl}
            title={row.productName}
            subtitle={row.subText || undefined}
          />
        ),
      },
      {
        key: "grandTotal",
        header: "Grand Total",
        sortable: true,
        width: "w-40",
        render: (row) => (
          <div className="flex items-center h-10">
            <span className="text-xl font-semibold text-fg-black">{row.grandTotal}</span>
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        sortable: true,
        width: "w-32",
        render: (row) => (
          <StatusBadge
            label={orderStatusLabelMap[row.status]}
            color={orderStatusColorMap[row.status]}
          />
        ),
      },
      {
        key: "actions",
        header: "",
        width: "w-24",
        render: (row) => (
          <div className="flex items-center justify-end gap-3 h-10">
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

  const productColumns = useMemo<ColumnDef<SellerProductRowItem>[]>(
    () => [
      {
        key: "product",
        header: "Product",
        sortable: true,
        width: "w-60",
        render: (row) => (
          <CellImageText
            src={row.imageUrl}
            title={row.productName}
            subtitle={row.variantLabel}
          />
        ),
      },
      {
        key: "stock",
        header: "Stock",
        sortable: true,
        width: "w-28",
        render: (row) => <CellText>{row.stock}</CellText>,
      },
      {
        key: "price",
        header: "Price",
        sortable: true,
        width: "w-28",
        render: (row) => <CellText>{row.price}</CellText>,
      },
      {
        key: "status",
        header: "Status",
        sortable: true,
        width: "w-28",
        render: (row) => (
          <StatusBadge
            label={productStatusLabelMap[row.status]}
            color={productStatusColorMap[row.status]}
          />
        ),
      },
      {
        key: "actions",
        header: "",
        width: "w-16",
        render: (row) => (
          <div className="flex items-center justify-center h-10">
            <DropdownMenu
              align="end"
              items={[
                {
                  label: "Remove from list",
                  danger: true,
                  icon: <TrashBinMinimalisticLinear size={16} />,
                  onSelect: () => {
                    setProducts((current) => current.filter((item) => item.id !== row.id));
                    setNotice(`Removed ${row.productName} from this demo list.`);
                  },
                },
              ]}
              trigger={
                <IconButton variant="ghost" shape="square" size="sm" className="rotate-90" aria-label={`Actions for ${row.productName}`}>
                  <MenuDotsBold size={16} />
                </IconButton>
              }
            />
          </div>
        ),
      },
    ],
    []
  );

  function toggleAttachment(attachmentId: string, checked: boolean) {
    const next = new Set(selectedAttachmentIds);
    if (checked) next.add(attachmentId);
    else next.delete(attachmentId);
    attachmentList.table.onSelectedRowKeysChange(next);
  }

  function removeAttachments(ids: ReadonlySet<Key>, message: string) {
    setAttachments((current) => current.filter((item) => !ids.has(item.id)));
    attachmentList.clearSelection();
    setNotice(message);
  }

  function saveSeller(values: Record<SellerEditKey, string>) {
    setSellerList((current) =>
      current.map((item) =>
        item.id === seller.id
          ? {
              ...item,
              storeName: values.storeName.trim() || item.storeName,
              ownerLabel: values.ownerLabel.trim() || item.ownerLabel,
              email: values.email.trim(),
              phone: values.phone.trim(),
              address: values.address.trim(),
            }
          : item
      )
    );
    setIsEditing(false);
    setNotice("Seller details saved.");
  }

  function deleteSeller() {
    router.push(sellersHref);
    setSellerList((current) => current.filter((item) => item.id !== seller.id));
  }

  const sampleNote = isNewSeller
    ? "This seller was just added, so there are no orders, products, reviews or attachments yet."
    : "Demo data · the orders, products, reviews and attachments below are static samples, not this seller's records.";

  return (
    <>
      {isEditing && (
        <EditRecordModal
          title="Edit Seller"
          fields={sellerEditFields}
          initialValues={{
            storeName: seller.storeName,
            ownerLabel: seller.ownerLabel,
            email: seller.email ?? "",
            phone: seller.phone ?? "",
            address: seller.address ?? "",
          }}
          onCancel={() => setIsEditing(false)}
          onSave={saveSeller}
        />
      )}
      <DeleteRecordDialog
        open={isDeleteOpen}
        noun="seller"
        name={seller.storeName}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={deleteSeller}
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
                  <StatusBadge label={orderStatusLabelMap[viewedOrder.status]} color={orderStatusColorMap[viewedOrder.status]} />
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

    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">
            Seller Details
          </h1>
          <Breadcrumbs
            items={[
              { label: "Dashboard", href: "/templates/ecommerce" },
              { label: "Seller", href: sellersHref },
              { label: seller.storeName },
            ]}
          />
        </div>
        <div className="flex items-center gap-3">
          <DropdownMenu
            align="end"
            items={[
              { label: "Copy seller ID", icon: <CopyLinear size={16} />, onSelect: () => void copyField("Seller ID", seller.id) },
              { type: "divider" },
              { label: "Delete seller", danger: true, icon: <TrashBinMinimalisticLinear size={16} />, onSelect: () => setIsDeleteOpen(true) },
            ]}
            trigger={
              <IconButton variant="tertiary" aria-label="More seller actions">
                <MenuDotsBold size={20} />
              </IconButton>
            }
          />
          <Button iconLeft={<PenLinear size={16} />} onClick={() => setIsEditing(true)}>Edit</Button>
        </div>
      </div>
      <p role="status" className="text-sm font-medium text-fg-grey-700 empty:hidden">{notice}</p>

      {/* Content */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[336px_minmax(0,1fr)]" data-testid="seller-layout">
        {/* Left Sidebar */}
        <Panel variant="custom" className="min-w-0 rounded-card border border-fg-grey-200 bg-background p-6 overflow-hidden relative break-words">
          <div className="absolute left-[7px] right-[7px] top-[7px] h-[109px] rounded-xl bg-gradient-to-r from-fg-blue via-purple-300 to-fg-yellow-100" />

          <div className="relative z-10 flex flex-col items-center gap-3 pt-10">
            <div className="relative">
              <img
                src={seller.avatarUrl}
                alt=""
                className="w-[100px] h-[100px] rounded-full object-cover bg-fg-grey-200 border-4 border-white"
              />
              <div className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center">
                <StarBold size={16} color={"var(--fg-yellow-600)"} />
              </div>
            </div>
            <div className="text-center">
              <h3 className="text-xl font-semibold text-fg-black">
                {seller.storeName}
              </h3>
              <p className="text-sm text-fg-grey-700">
                <span className="text-fg-black">Rating:</span>{" "}
                {seller.rating.toFixed(1)}
              </p>
            </div>
          </div>

          <Grid columns={{ base: 1, sm: 2 }} gap={12} className="relative z-10 mt-6">
            <Button
              variant="tertiary"
              iconLeft={<PhoneCallingLinear size={16} />}
              disabled={!seller.phone}
              aria-label={seller.phone ? "Call: copy phone number (demo, no call is placed)" : "Call: no phone number on file"}
              onClick={() => seller.phone && void copyField("Phone number", seller.phone, "Demo only, no call was placed. ")}
            >
              Call
            </Button>
            <Button
              iconLeft={<ChatRoundLinear size={16} />}
              disabled={!seller.email}
              aria-label={seller.email ? "Message: copy email address (demo, nothing is sent)" : "Message: no email address on file"}
              onClick={() => seller.email && void copyField("Email address", seller.email, "Demo only, no message was sent. ")}
            >
              Message
            </Button>
          </Grid>

          <div className="relative z-10 mt-5 space-y-4 border-t border-fg-grey-200 pt-5">
            <div>
              <p className="text-sm font-medium text-fg-grey-700">User ID</p>
              <p className="mt-1 text-sm font-medium text-fg-black">{seller.id}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-fg-grey-700">Owner</p>
              <p className="mt-1 text-sm font-medium text-fg-black">{seller.ownerLabel}</p>
            </div>
            {contactFields.map((field) => (
              <div key={field.label} className="flex gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-fg-grey-700">{field.label}</p>
                  <p className="mt-1 text-sm font-medium text-fg-black">{field.value || "Not provided"}</p>
                </div>
                {field.value && (
                  <Button variant="unstyled"
                    type="button"
                    aria-label={`Copy ${field.label.toLowerCase()}`}
                    className="mt-6 cursor-pointer border-none bg-transparent p-0 text-fg-grey-500 hover:text-fg-blue transition-colors"
                    onClick={() => void copyField(field.label, field.value!)}
                  >
                    <CopyLinear size={18} />
                  </Button>
                )}
              </div>
            ))}
            <div>
              <p className="text-sm font-medium text-fg-grey-700">Address</p>
              <p className="mt-1 text-sm font-medium text-fg-black">{seller.address || "Not provided"}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-fg-grey-700">Added</p>
              <p className="mt-1 text-sm font-medium text-fg-black">{seller.added}</p>
            </div>
          </div>
        </Panel>

        {/* Right Panel */}
        <div className="min-w-0">
          {/* Stat Cards */}
          <Grid columns={{ base: 1, sm: 3 }}>
            {statCards.map((card) => (
              <StatCard
                key={card.title}
                title={card.title}
                value={card.value}
                theme={card.theme}
                className="flex-1"
              />
            ))}
          </Grid>

          {/* Tabbed Content */}
          <Panel variant="custom" className="mt-4 rounded-card border border-fg-grey-200 bg-background overflow-hidden">
            <TabBar
              tabs={sellerTabs.map((tab, i) => ({
                label: tab,
                active: i === activeTabIndex,
              }))}
              onChange={setActiveTabIndex}
              className="w-full overflow-x-auto px-5"
            />
            <p className="px-5 pt-4 text-sm text-fg-grey-700">{sampleNote}</p>

            {/* Orders Tab */}
            {activeTab === "Orders" && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                  <DetailSearchInput label="orders" value={orderList.query} onChange={orderList.setQuery} />
                  <div className="flex items-center gap-3">
                    <DetailFilterButton groupTitle="Status" options={orderStatusOptions} selected={orderList.facets} onApply={orderList.setFacets} />
                  </div>
                </div>
                <DataTable<OrderRowItem>
                  {...orderList.table}
                  showCheckbox={false}
                  locale="en"
                  columns={orderColumns}
                  emptyState={emptyListMessage("orders", orders.length > 0, orderList.isFiltered)}
                />
              </div>
            )}

            {/* Product Tab */}
            {activeTab === "Product" && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                  <DetailSearchInput label="products" value={productList.query} onChange={productList.setQuery} />
                  <div className="flex items-center gap-3">
                    <DetailFilterButton groupTitle="Status" options={productStatusOptions} selected={productList.facets} onApply={productList.setFacets} />
                  </div>
                </div>
                <DataTable<SellerProductRowItem>
                  {...productList.table}
                  showCheckbox={false}
                  locale="en"
                  columns={productColumns}
                  emptyState={emptyListMessage("products", products.length > 0, productList.isFiltered)}
                />
              </div>
            )}

            {/* Reviews Tab */}
            {activeTab === "Reviews" && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                  <DetailSearchInput label="reviews" value={reviewList.query} onChange={reviewList.setQuery} />
                  <div className="flex items-center gap-3">
                    <DetailFilterButton groupTitle="Rating" options={ratingOptions} selected={reviewList.facets} onApply={reviewList.setFacets} />
                  </div>
                </div>
                <div className="flex flex-col gap-4 px-5 pb-5">
                  {reviewList.filtered.map((review) => (
                    <ReviewItem
                      key={review.id}
                      avatar={review.avatarUrl}
                      name={review.reviewerName}
                      date={review.reviewedAt}
                      rating={review.rating}
                      content={review.comment}
                      images={review.attachments}
                      overflowImageCount={review.moreCount}
                      variant="card"
                    />
                  ))}
                  {!reviewList.filtered.length && (
                    <p className="py-8 text-center text-sm text-fg-grey-700">
                      {emptyListMessage("reviews", reviews.length > 0, reviewList.isFiltered)}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Attachment Tab */}
            {activeTab === "Attachment" && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                  <DetailSearchInput label="attachments" value={attachmentList.query} onChange={attachmentList.setQuery} />
                  <div className="flex items-center gap-3">
                    <DetailFilterButton groupTitle="File type" options={attachmentKindOptions} selected={attachmentList.facets} onApply={attachmentList.setFacets} />
                  </div>
                </div>
                {selectedAttachmentIds.size > 0 && (
                  <div className="mx-5 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-fg-grey-50 px-4 py-2">
                    <p className="text-sm font-medium text-fg-black">{selectedAttachmentIds.size} selected</p>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="tertiary" onClick={attachmentList.clearSelection}>Clear</Button>
                      <Button
                        size="sm"
                        color="red"
                        iconLeft={<TrashBinMinimalisticLinear size={16} />}
                        onClick={() => removeAttachments(selectedAttachmentIds, `Removed ${selectedAttachmentIds.size} attachment${selectedAttachmentIds.size === 1 ? "" : "s"} from this demo list.`)}
                      >
                        Remove selected
                      </Button>
                    </div>
                  </div>
                )}
                {attachmentList.filtered.length ? (
                  <Grid columns={{ base: 1, sm: 2, xl: 3 }} className="px-5 pb-5">
                    {attachmentList.filtered.map((item) => (
                      <Panel variant="custom"
                        key={item.id}
                        className="relative rounded-2xl border border-fg-grey-200 bg-background p-1 pb-5"
                      >
                        <Checkbox
                          className="absolute left-4 top-4 z-10"
                          aria-label={`Select ${item.fileName}`}
                          checked={selectedAttachmentIds.has(item.id)}
                          onChange={(checked) => toggleAttachment(item.id, checked)}
                        />
                        <div className="absolute right-4 top-4 z-10">
                          <DropdownMenu
                            align="end"
                            items={[
                              {
                                label: "Remove",
                                danger: true,
                                icon: <TrashBinMinimalisticLinear size={16} />,
                                onSelect: () => removeAttachments(new Set([item.id]), `Removed ${item.fileName} from this demo list.`),
                              },
                            ]}
                            trigger={
                              <Button variant="unstyled"
                                type="button"
                                aria-label={`Actions for ${item.fileName}`}
                                className="flex h-6 w-6 items-center justify-center text-fg-grey-500 cursor-pointer rotate-90"
                              >
                                <MenuDotsBold size={16} />
                              </Button>
                            }
                          />
                        </div>
                        {/* Preview */}
                        <div className="h-44 w-full overflow-hidden rounded-t-xl bg-fg-grey-100">
                          {item.kind === "image" ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.previewUrl}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div
                              className={`flex h-full items-center justify-center ${attachmentBadgeStyles[item.kind].wrapper}`}
                            >
                              <div
                                className={`rounded-lg px-2.5 py-1 text-2xl font-bold ${attachmentBadgeStyles[item.kind].label}`}
                              >
                                {item.kind.toUpperCase()}
                              </div>
                            </div>
                          )}
                        </div>
                        {/* Info */}
                        <div className="mt-4 px-5 text-center">
                          <p className="truncate text-base font-semibold text-fg-black">
                            {item.fileName}
                          </p>
                          <p className="mt-1 text-sm text-fg-grey-700">
                            {item.fileSize}
                          </p>
                        </div>
                      </Panel>
                    ))}
                  </Grid>
                ) : (
                  <p className="px-5 pb-8 pt-4 text-center text-sm text-fg-grey-700">
                    {emptyListMessage("attachments", attachments.length > 0, attachmentList.isFiltered)}
                  </p>
                )}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
    </>
  );
}
