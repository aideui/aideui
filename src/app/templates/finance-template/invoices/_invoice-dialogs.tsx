"use client";

import { Button, ConfirmationDialog } from "@aideui/core";
import { FinanceSurface } from "@/blocks/finance-workspace/finance-workspace";
import { TrashBinMinimalisticLinear } from "@aideui/core/icons";
import { Modal } from "../../_shared/modal";

// Same visuals as ProtaskDeleteDialog / ProtaskSaveChangesDialog, but with a distinct confirm callback
// (the shared Protask dialogs route confirm to onClose, so they cannot tell confirm from cancel).
export function InvoiceDeleteConfirmDialog({
  open,
  title,
  description,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} width="w-[520px]">
      <ConfirmationDialog
        color="red"
        title={title}
        description={description}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        icon={<TrashBinMinimalisticLinear size={32} color="currentColor" />}
        layout="spread"
        onCancel={onCancel}
        onConfirm={onConfirm}
      />
    </Modal>
  );
}

export function InvoiceSaveConfirmDialog({ open, onCancel, onConfirm }: { open: boolean; onCancel: () => void; onConfirm: () => void }) {
  return (
    <Modal open={open} onClose={onCancel} width="w-[480px]">
      <ConfirmationDialog
        color="yellow"
        title="Save Changes?"
        description="Do you want to save changes? This action can't be undone"
        confirmLabel="Yes, Save"
        cancelLabel="Don't Save"
        icon={<span className="text-3xl font-semibold leading-none text-fg-yellow">!</span>}
        layout="spread"
        onCancel={onCancel}
        onConfirm={onConfirm}
      />
    </Modal>
  );
}

export function InvoiceUnavailable({ title, description, onBack }: { title: string; description: string; onBack: () => void }) {
  return (
    <FinanceSurface title={title}>
      <div role="alert" className="flex flex-col items-start gap-4">
        <p className="text-sm font-medium text-fg-grey-500">{description}</p>
        <Button color="blue" onClick={onBack}>Back to Invoices</Button>
      </div>
    </FinanceSurface>
  );
}
