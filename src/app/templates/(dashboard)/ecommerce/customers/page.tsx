"use client";

import { FileInput } from "@aideui/core";
import { useState, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  CellImageText,
  CellText,
  CellMuted,
  StatusBadge,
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
  PhoneCallingLinear,
  TrashBinMinimalisticLinear,
  DownloadMinimalisticLinear,
  PenLinear,
} from "@aideui/core/icons";
import { PlusIcon } from "@aideui/core";
import { Modal } from "@/app/templates/_shared";
import { downloadCsv } from "@/app/templates/_shared/download-csv";
import { ResponsiveTable } from "@/app/templates/_shared/responsive-table";
import { useLocalList } from "@/app/templates/_shared/use-local-list";

import { createShopId, useShopRecords, type CustomerItem } from "../_shop-records";

interface AddCustomerFormValue {
  name: string;
  email: string;
  phone: string;
  address: string;
}

const defaultAvatarUrl =
  "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&h=80&fit=crop&crop=face";
const moneyValue = (text: string) => Number(text.replace(/[^\d.-]/g, "")) || 0;
const customerHref = (row: CustomerItem) => `/templates/ecommerce/customers/${row.id}`;

export default function CustomersPage() {
  const router = useRouter();
  const { customerList, setCustomerList } = useShopRecords();
  const { table, filtered, selectedItems, size, setSize } = useLocalList(customerList, {
    initialSize: 5,
    sortBy: {
      name: (row) => row.name,
      orders: (row) => row.orders,
      balance: (row) => moneyValue(row.balance),
      status: (row) => row.status,
    },
  });
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<CustomerItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerItem | null>(null);
  const [uploadedProfileImageUrl, setUploadedProfileImageUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [addCustomerFormValue, setAddCustomerFormValue] =
    useState<AddCustomerFormValue>({
      name: "",
      email: "",
      phone: "",
      address: "",
    });
  const [editCustomerFormValue, setEditCustomerFormValue] =
    useState<AddCustomerFormValue>({
      name: "",
      email: "",
      phone: "",
      address: "",
    });

  const updateFormField = useCallback(
    (field: keyof AddCustomerFormValue, value: string) => {
      setAddCustomerFormValue((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const handleOpenDeleteModal = useCallback((record: CustomerItem) => {
    setDeleteTarget(record);
    setIsDeleteModalOpen(true);
  }, []);

  const handleCloseDeleteModal = useCallback(() => {
    setDeleteTarget(null);
    setIsDeleteModalOpen(false);
  }, []);

  const handleDeleteCustomer = useCallback((customerId: string) => {
    setCustomerList((prev) => prev.filter((item) => item.id !== customerId));
  }, [setCustomerList]);

  const resetAddModal = useCallback(() => {
    setIsAddModalOpen(false);
    setUploadedProfileImageUrl("");
    setAddCustomerFormValue({ name: "", email: "", phone: "", address: "" });
  }, []);

  const handleCloseAddModal = useCallback(() => {
    if (uploadedProfileImageUrl) URL.revokeObjectURL(uploadedProfileImageUrl);
    resetAddModal();
  }, [uploadedProfileImageUrl, resetAddModal]);

  const handleSubmitAddCustomer = useCallback(() => {
    const newItem: CustomerItem = {
      id: createShopId(),
      name: addCustomerFormValue.name.trim() || "New customer",
      email: addCustomerFormValue.email.trim(),
      address: addCustomerFormValue.address.trim(),
      avatarUrl: uploadedProfileImageUrl || defaultAvatarUrl,
      phone: addCustomerFormValue.phone.trim(),
      orders: 0,
      balance: "$0.00",
      status: "offline",
      created: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
    };
    setCustomerList((prev) => [newItem, ...prev]);
    // The new row now displays the uploaded image, so its object URL must stay alive.
    resetAddModal();
  }, [addCustomerFormValue, uploadedProfileImageUrl, resetAddModal, setCustomerList]);

  const handleOpenEditModal = useCallback((record: CustomerItem) => {
    setEditTarget(record);
    setEditCustomerFormValue({
      name: record.name,
      email: record.email,
      phone: record.phone,
      address: record.address ?? "",
    });
  }, []);

  const handleCloseEditModal = useCallback(() => {
    setEditTarget(null);
  }, []);

  const updateEditFormField = useCallback(
    (field: keyof AddCustomerFormValue, value: string) => {
      setEditCustomerFormValue((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const handleSubmitEditCustomer = useCallback(() => {
    if (!editTarget) return;
    setCustomerList((prev) =>
      prev.map((item) =>
        item.id === editTarget.id
          ? {
              ...item,
              name: editCustomerFormValue.name.trim(),
              email: editCustomerFormValue.email.trim(),
              phone: editCustomerFormValue.phone.trim(),
              address: editCustomerFormValue.address.trim(),
            }
          : item
      )
    );
    handleCloseEditModal();
  }, [editTarget, editCustomerFormValue, handleCloseEditModal, setCustomerList]);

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

  const columns = useMemo<ColumnDef<CustomerItem>[]>(
    () => [
      {
        key: "name",
        header: "Customer Name",
        sortable: true,
        width: "w-60",
        render: (row) => (
          <div
            className="cursor-pointer"
            onClick={() => router.push(customerHref(row))}
          >
            <CellImageText
              src={row.avatarUrl}
              title={row.name}
              subtitle={row.email}
              rounded="full"
            />
          </div>
        ),
      },
      {
        key: "phone",
        header: "Phone",
        sortable: false,
        width: "w-40",
        render: (row) => <CellMuted>{row.phone || "—"}</CellMuted>,
      },
      {
        key: "orders",
        header: "Orders",
        sortable: true,
        width: "w-28",
        render: (row) => <CellText>{row.orders.toLocaleString()}</CellText>,
      },
      {
        key: "balance",
        header: "Balance",
        sortable: true,
        width: "w-28",
        render: (row) => <CellText>{row.balance}</CellText>,
      },
      {
        key: "status",
        header: "Status",
        sortable: true,
        width: "w-28",
        render: (row) => (
          <StatusBadge
            label={row.status === "online" ? "Online" : "Offline"}
            color={row.status === "online" ? "green" : "red"}
          />
        ),
      },
      {
        key: "created",
        header: "Created",
        sortable: false,
        width: "w-32",
        render: (row) => <CellMuted>{row.created}</CellMuted>,
      },
      {
        key: "actions",
        header: "",
        width: "w-36",
        render: (row) => (
          <div className="flex items-center justify-end gap-2 h-10">
            <IconButton variant="ghost" shape="square" size="sm" disabled={!row.email} onClick={() => { if (row.email) window.location.href = `mailto:${encodeURIComponent(row.email)}`; }} aria-label={`Email ${row.name}`}>
              <LetterLinear size={16} />
            </IconButton>
            <IconButton variant="ghost" shape="square" size="sm" disabled={!/\d/.test(row.phone)} onClick={() => { window.location.href = `tel:${row.phone.replace(/[^+0-9]/g, "")}`; }} aria-label={`Call ${row.name}`}>
              <PhoneCallingLinear size={16} />
            </IconButton>
            <IconButton
              variant="ghost"
              shape="square"
              size="sm"
              aria-label={`Edit ${row.name}`}
              onClick={() => handleOpenEditModal(row)}
            >
              <PenLinear size={16} />
            </IconButton>
            <IconButton
              variant="ghost"
              shape="square"
              size="sm"
              aria-label={`Delete ${row.name}`}
              onClick={() => handleOpenDeleteModal(row)}
            >
              <TrashBinMinimalisticLinear size={16} />
            </IconButton>
          </div>
        ),
      },
    ],
    [handleOpenDeleteModal, handleOpenEditModal, router]
  );

  const summary = useCallback(
    (row: CustomerItem) => {
      const href = customerHref(row);
      return {
        title: row.name,
        subtitle: row.email || row.phone,
        value: row.balance,
        meta: `${row.orders.toLocaleString("en")} orders · ${row.phone || "—"} · Created ${row.created}`,
        href,
        ariaLabel: `Customer ${row.name}`,
        actions: [
          { label: "View details", onSelect: () => router.push(href) },
          { label: "Edit", onSelect: () => handleOpenEditModal(row) },
          { label: "Delete", danger: true, onSelect: () => handleOpenDeleteModal(row) },
        ],
      };
    },
    [handleOpenDeleteModal, handleOpenEditModal, router]
  );

  return (
    <div className="space-y-6">
      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <ConfirmationDialog
            title="Delete Customer?"
            description="Do you want to delete this customer? This action can't be undone"
            color="red"
            icon={<TrashBinMinimalisticLinear size={32} color={"var(--fg-red-600)"} />}
            confirmLabel="Delete"
            cancelLabel="Cancel"
            onCancel={handleCloseDeleteModal}
            onConfirm={() => {
              if (!deleteTarget) return;
              handleDeleteCustomer(deleteTarget.id);
              handleCloseDeleteModal();
            }}
          />
        </div>
      )}

      {/* Add Customer Modal */}
      <Modal
        open={isAddModalOpen}
        onClose={handleCloseAddModal}
        title="Add Customer"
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
              label="Name"
              placeholder="Type name here..."
              value={addCustomerFormValue.name}
              shape="pill"
              onChange={(val) => updateFormField("name", val)}
            />
            <TextField
              label="Email"
              placeholder="Type email here..."
              value={addCustomerFormValue.email}
              shape="pill"
              onChange={(val) => updateFormField("email", val)}
            />
            <TextField
              label="Phone"
              placeholder="Type phone here..."
              value={addCustomerFormValue.phone}
              shape="pill"
              onChange={(val) => updateFormField("phone", val)}
            />
            <TextArea
              label="Address"
              placeholder="Type address here..."
              value={addCustomerFormValue.address}
              rows={4}
              onChange={(val) => updateFormField("address", val)}
            />
          </div>
        </div>
        <div className="px-6 pb-6 flex items-center justify-between">
          <Button variant="tertiary" onClick={handleCloseAddModal}>
            Cancel
          </Button>
          <Button disabled={!addCustomerFormValue.name.trim()} onClick={handleSubmitAddCustomer}>Submit</Button>
        </div>
      </Modal>

      {/* Edit Customer Modal */}
      <Modal
        open={editTarget !== null}
        onClose={handleCloseEditModal}
        title="Edit Customer"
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
                  src={editTarget?.avatarUrl}
                  initials={editTarget?.name?.[0] ?? "?"}
                  size="lg"
                />
              </div>
            </div>
            <TextField
              label="Name"
              value={editCustomerFormValue.name}
              shape="pill"
              onChange={(val) => updateEditFormField("name", val)}
            />
            <TextField
              label="Email"
              value={editCustomerFormValue.email}
              shape="pill"
              onChange={(val) => updateEditFormField("email", val)}
            />
            <TextField
              label="Phone"
              value={editCustomerFormValue.phone}
              shape="pill"
              onChange={(val) => updateEditFormField("phone", val)}
            />
            <TextArea
              label="Address"
              value={editCustomerFormValue.address}
              rows={4}
              onChange={(val) => updateEditFormField("address", val)}
            />
          </div>
        </div>
        <div className="px-6 pb-6 flex items-center justify-between">
          <Button variant="tertiary" onClick={handleCloseEditModal}>
            Cancel
          </Button>
          <Button disabled={!editCustomerFormValue.name.trim()} onClick={handleSubmitEditCustomer}>Save</Button>
        </div>
      </Modal>

      {/* Header */}
      <div className="flex items-start justify-between max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:[&>div]:min-w-0 max-sm:[&>div]:max-w-full max-sm:[&>div]:flex-wrap">
        <div className="flex flex-col gap-1">
          <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">Customers</h1>
          <Breadcrumbs
            items={[
              { label: "Dashboard", href: "/templates/ecommerce" },
              { label: "Customers" },
            ]}
          />
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="tertiary"
            disabled={!filtered.length}
            iconLeft={<DownloadMinimalisticLinear size={16} />}
            onClick={() => downloadCsv("customers.csv", filtered)}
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
      <ResponsiveTable<CustomerItem>
        columns={columns}
        {...table}
        label="Customers"
        exportName="customers"
        selectedItems={selectedItems}
        pageSize={size}
        pageSizeOptions={[5, 10, 25]}
        onPageSizeChange={setSize}
        summary={summary}
      />
    </div>
  );
}
