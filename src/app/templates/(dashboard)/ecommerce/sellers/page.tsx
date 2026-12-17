"use client";

import { FileInput } from "@aideui/core";
import { useState, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  CellImageText,
  CellText,
  Button,
  IconButton,
  Breadcrumbs,
  TextField,
  TextArea,
  ConfirmationDialog,
  Avatar,
} from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import {
  LetterLinear,
  EyeLinear,
  TrashBinMinimalisticLinear,
  DownloadMinimalisticLinear,
  StarBold,
} from "@aideui/core/icons";
import { PlusIcon } from "@aideui/core";
import { Modal } from "@/app/templates/_shared";
import { downloadCsv } from "@/app/templates/_shared/download-csv";
import { ResponsiveTable } from "@/app/templates/_shared/responsive-table";
import { useLocalList } from "@/app/templates/_shared/use-local-list";

import { createShopId, useShopRecords, type SellerItem } from "../_shop-records";

interface AddSellerFormValue {
  ownerName: string;
  storeName: string;
  email: string;
  phone: string;
  address: string;
}

const moneyValue = (text: string) => Number(text.replace(/[^\d.-]/g, "")) || 0;
const sellerHref = (row: SellerItem) => `/templates/ecommerce/sellers/${row.id}`;

export default function SellersPage() {
  const router = useRouter();
  const { sellerList, setSellerList } = useShopRecords();
  const { table, filtered, selectedItems, size, setSize } = useLocalList(sellerList, {
    initialSize: 5,
    sortBy: {
      storeName: (row) => row.storeName,
      rating: (row) => row.rating,
      productCount: (row) => row.productCount,
      earning: (row) => moneyValue(row.earning),
      balance: (row) => moneyValue(row.balance),
      added: (row) => Date.parse(row.added) || 0,
    },
  });
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SellerItem | null>(null);
  const [uploadedProfileImageUrl, setUploadedProfileImageUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [addSellerFormValue, setAddSellerFormValue] =
    useState<AddSellerFormValue>({
      ownerName: "",
      storeName: "",
      email: "",
      phone: "",
      address: "",
    });

  const updateFormField = useCallback(
    (field: keyof AddSellerFormValue, value: string) => {
      setAddSellerFormValue((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const handleOpenDeleteModal = useCallback((record: SellerItem) => {
    setDeleteTarget(record);
    setIsDeleteModalOpen(true);
  }, []);

  const handleCloseDeleteModal = useCallback(() => {
    setDeleteTarget(null);
    setIsDeleteModalOpen(false);
  }, []);

  const handleDeleteSeller = useCallback((sellerId: string) => {
    setSellerList((prev) => prev.filter((item) => item.id !== sellerId));
  }, [setSellerList]);

  const resetAddModal = useCallback(() => {
    setIsAddModalOpen(false);
    setUploadedProfileImageUrl("");
    setAddSellerFormValue({
      ownerName: "",
      storeName: "",
      email: "",
      phone: "",
      address: "",
    });
  }, []);

  const handleCloseAddModal = useCallback(() => {
    if (uploadedProfileImageUrl) URL.revokeObjectURL(uploadedProfileImageUrl);
    resetAddModal();
  }, [uploadedProfileImageUrl, resetAddModal]);

  const handleSubmitAddSeller = useCallback(() => {
    const ownerDisplay =
      addSellerFormValue.ownerName.trim() ||
      addSellerFormValue.email.trim() ||
      "—";
    const nextStoreName = addSellerFormValue.storeName.trim() || "New store";
    const newItem: SellerItem = {
      id: createShopId(),
      storeName: nextStoreName,
      ownerLabel: ownerDisplay,
      avatarUrl: uploadedProfileImageUrl || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&h=80&fit=crop&crop=face",
      rating: 0,
      productCount: 0,
      earning: "$0",
      balance: "$0",
      added: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
      email: addSellerFormValue.email.trim(),
      phone: addSellerFormValue.phone.trim(),
      address: addSellerFormValue.address.trim(),
    };
    setSellerList((prev) => [newItem, ...prev]);
    // The new row now displays the uploaded image, so its object URL must stay alive.
    resetAddModal();
  }, [addSellerFormValue, uploadedProfileImageUrl, resetAddModal, setSellerList]);

  const handleUploadProfileImage = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !file.type.startsWith("image/")) return;
      const objectUrl = URL.createObjectURL(file);
      setUploadedProfileImageUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return objectUrl;
      });
    },
    []
  );

  const columns = useMemo<ColumnDef<SellerItem>[]>(
    () => [
      {
        key: "storeName",
        header: "Store Name",
        sortable: true,
        width: "w-60",
        render: (row) => (
          <CellImageText
            src={row.avatarUrl}
            title={row.storeName}
            subtitle={row.ownerLabel}
            rounded="full"
          />
        ),
      },
      {
        key: "rating",
        header: "Ratings",
        sortable: true,
        width: "w-28",
        render: (row) => (
          <div className="flex items-center gap-1 h-10">
            <StarBold size={16} color={"var(--fg-yellow-600)"} />
            <span className="text-sm font-medium text-fg-grey-700">
              {row.rating.toFixed(1)}
            </span>
          </div>
        ),
      },
      {
        key: "productCount",
        header: "Product",
        sortable: true,
        width: "w-24",
        render: (row) => <CellText>{row.productCount.toLocaleString()}</CellText>,
      },
      {
        key: "earning",
        header: "Earning",
        sortable: true,
        width: "w-28",
        render: (row) => <CellText>{row.earning}</CellText>,
      },
      {
        key: "balance",
        header: "Balance",
        sortable: true,
        width: "w-28",
        render: (row) => <CellText>{row.balance}</CellText>,
      },
      {
        key: "added",
        header: "Added",
        sortable: true,
        width: "w-24",
        render: (row) => <CellText>{row.added}</CellText>,
      },
      {
        key: "actions",
        header: "",
        width: "w-36",
        render: (row) => (
          <div className="flex items-center justify-end gap-2 h-10">
            <IconButton variant="ghost" shape="square" size="sm" disabled={!row.email} onClick={() => { if (row.email) window.location.href = `mailto:${encodeURIComponent(row.email)}`; }} aria-label={`Email ${row.storeName}`}>
              <LetterLinear size={16} />
            </IconButton>
            <IconButton
              variant="ghost"
              shape="square"
              size="sm"
              aria-label={`View ${row.storeName}`}
              onClick={() => router.push(sellerHref(row))}
            >
              <EyeLinear size={16} />
            </IconButton>
            <IconButton
              variant="ghost"
              shape="square"
              size="sm"
              aria-label={`Delete ${row.storeName}`}
              onClick={() => handleOpenDeleteModal(row)}
            >
              <TrashBinMinimalisticLinear size={16} />
            </IconButton>
          </div>
        ),
      },
    ],
    [handleOpenDeleteModal, router]
  );

  const summary = useCallback(
    (row: SellerItem) => {
      const href = sellerHref(row);
      return {
        title: row.storeName,
        subtitle: row.ownerLabel,
        value: row.earning,
        meta: `★ ${row.rating.toFixed(1)} · ${row.productCount.toLocaleString("en")} products · Balance ${row.balance}`,
        href,
        ariaLabel: `Seller ${row.storeName}, ${row.ownerLabel}`,
        actions: [
          { label: "View details", onSelect: () => router.push(href) },
          { label: "Delete", danger: true, onSelect: () => handleOpenDeleteModal(row) },
        ],
      };
    },
    [handleOpenDeleteModal, router]
  );

  return (
    <div className="space-y-6">
      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <ConfirmationDialog
            title="Delete Seller?"
            description="Do you want to delete this seller? This action can't be undone"
            color="red"
            icon={<TrashBinMinimalisticLinear size={32} color={"var(--fg-red-600)"} />}
            confirmLabel="Delete"
            cancelLabel="Cancel"
            onCancel={handleCloseDeleteModal}
            onConfirm={() => {
              if (!deleteTarget) return;
              handleDeleteSeller(deleteTarget.id);
              handleCloseDeleteModal();
            }}
          />
        </div>
      )}

      {/* Add Seller Modal */}
      <Modal
        open={isAddModalOpen}
        onClose={handleCloseAddModal}
        title="Add Seller"
        width="w-[640px]"
      >
        <div className="px-6 py-6">
          <div className="space-y-4">
            <div>
              <p className="mb-1 text-sm font-medium text-fg-grey-700">
                Profile Image
              </p>
              <div className="flex items-center gap-3">
                <Avatar
                  src={uploadedProfileImageUrl || undefined}
                  initials="N"
                  size="lg"
                />
                <FileInput
                  ref={fileInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={handleUploadProfileImage}
                />
                <Button
                  variant="tertiary"
                  size="sm"
                  iconLeft={<PlusIcon size={16} />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Upload
                </Button>
              </div>
            </div>
            <TextField
              label="Owner Name"
              placeholder="Type name here..."
              value={addSellerFormValue.ownerName}
              shape="pill"
              onChange={(val) => updateFormField("ownerName", val)}
            />
            <TextField
              label="Store Name"
              placeholder="Type name here..."
              value={addSellerFormValue.storeName}
              shape="pill"
              onChange={(val) => updateFormField("storeName", val)}
            />
            <TextField
              label="Email"
              placeholder="Type email here..."
              value={addSellerFormValue.email}
              shape="pill"
              onChange={(val) => updateFormField("email", val)}
            />
            <TextField
              label="Phone"
              placeholder="Type phone here..."
              value={addSellerFormValue.phone}
              shape="pill"
              onChange={(val) => updateFormField("phone", val)}
            />
            <TextArea
              label="Address"
              placeholder="Type address here..."
              value={addSellerFormValue.address}
              rows={4}
              onChange={(val) => updateFormField("address", val)}
            />
          </div>
        </div>
        <div className="px-6 pb-6 flex items-center justify-between">
          <Button variant="tertiary" onClick={handleCloseAddModal}>
            Cancel
          </Button>
          <Button disabled={!addSellerFormValue.storeName.trim()} onClick={handleSubmitAddSeller}>Submit</Button>
        </div>
      </Modal>

      {/* Header */}
      <div className="flex items-start justify-between max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:[&>div]:min-w-0 max-sm:[&>div]:max-w-full max-sm:[&>div]:flex-wrap">
        <div className="flex flex-col gap-1">
          <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">Seller</h1>
          <Breadcrumbs
            items={[
              { label: "Dashboard", href: "/templates/ecommerce" },
              { label: "Seller" },
            ]}
          />
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="tertiary"
            disabled={!filtered.length}
            iconLeft={<DownloadMinimalisticLinear size={16} />}
            onClick={() => downloadCsv("sellers.csv", filtered)}
          >
            Export all
          </Button>
          <Button
            iconLeft={<PlusIcon size={16} />}
            onClick={() => setIsAddModalOpen(true)}
          >
            Add New
          </Button>
        </div>
      </div>

      {/* Table */}
      <ResponsiveTable<SellerItem>
        columns={columns}
        {...table}
        label="Sellers"
        exportName="sellers"
        selectedItems={selectedItems}
        pageSize={size}
        pageSizeOptions={[5, 10, 25]}
        onPageSizeChange={setSize}
        summary={summary}
      />
    </div>
  );
}
