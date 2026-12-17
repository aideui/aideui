"use client";

import type { ReactNode } from "react";

import { Modal } from "../../../_shared/modal";

export type RecordDetail = { label: string; value: ReactNode };

export function RecordDetailsModal({ open, onClose, title, details, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  details: RecordDetail[];
  children?: ReactNode;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <dl className="flex flex-col gap-3 text-sm">
        {details.map(({ label, value }) => (
          <div key={label} className="flex items-start justify-between gap-4">
            <dt className="text-fg-grey-500">{label}</dt>
            <dd className="text-right text-fg-black">{value}</dd>
          </div>
        ))}
      </dl>
      {children}
    </Modal>
  );
}
