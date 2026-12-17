"use client";

import { useState, type ReactNode } from "react";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { Pen2Linear } from "@aideui/core/icons";
import { Button, EmptyState, Modal, type PageTitleToolbarAction } from "@aideui/core";
import { CrmSurface } from "@/blocks/crm-summary/crm-summary";
import { normalizeProtaskActivityDialogId } from "../_shared/protask-actions";
import { CrmPageHeader, CrmTemplateShell } from "./_chrome";
import type { CrmKind } from "./_records";
import { crmListHref, crmEditHref } from "./_routes";

const kindCopy: Record<CrmKind, { list: string; detail: string; singular: string }> = {
  customers: { list: "Customer", detail: "Customer Details", singular: "customer" },
  leads: { list: "Leads", detail: "Leads Details", singular: "lead" },
  sales: { list: "Sales", detail: "Sales Details", singular: "sale" },
};

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Resolves the record for the current `[id]` segment. Never falls back to another row. */
export function useCrmRecord<T extends { id: string }>(rows: readonly T[]) {
  const params = useParams<{ id: string }>();
  const id = safeDecode(params.id ?? "");
  const record = rows.find((row) => row.id === id);
  return { id, record };
}

/**
 * Tab / dialog / variant state kept in the URL. Every navigation copies the current query,
 * so `variant` / `view` (layout) survive tab switches and the tab survives opening/closing dialogs.
 */
export function useDetailQuery<T extends string>(tabs: readonly [T, ...T[]], aliases: Record<string, T>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeTab = aliases[(searchParams.get("tab") ?? "").toLowerCase()] ?? tabs[0];
  const dialogId = normalizeProtaskActivityDialogId(searchParams.get("dialog"));
  const variant = (searchParams.get("variant") ?? searchParams.get("view") ?? "").toLowerCase();

  const navigate = (mode: "push" | "replace", update: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(searchParams.toString());
    update(next);
    const query = next.toString();
    const href = query ? `${pathname}?${query}` : pathname;
    if (mode === "push") router.push(href, { scroll: false });
    else router.replace(href, { scroll: false });
  };

  return {
    activeTab,
    dialogId,
    variant,
    setTab: (tab: T) =>
      navigate("replace", (next) => {
        next.set("tab", tab.toLowerCase());
        next.delete("dialog");
      }),
    openDialog: (id: string) =>
      navigate("push", (next) => {
        next.set("tab", activeTab.toLowerCase());
        next.set("dialog", id);
      }),
    closeDialog: () =>
      navigate("replace", (next) => {
        next.set("tab", activeTab.toLowerCase());
        next.delete("dialog");
      }),
  };
}

export function RecordDetailHeader({
  kind,
  id,
  editLabel,
  onDelete,
  primaryAction,
}: {
  kind: CrmKind;
  id: string;
  editLabel: string;
  onDelete: () => void;
  /** When omitted, Edit becomes the primary action. */
  primaryAction?: PageTitleToolbarAction;
}) {
  const router = useRouter();
  const copy = kindCopy[kind];
  const listPath = crmListHref(kind);
  const edit: PageTitleToolbarAction = { label: editLabel, icon: <Pen2Linear size={18} />, onClick: () => router.push(crmEditHref(kind, id)) };

  return (
    <CrmPageHeader
      variant="detail"
      title={copy.detail}
      current={copy.detail}
      parents={[{ label: copy.list, href: listPath }]}
      menuAction={{ ariaLabel: `Delete ${copy.singular}`, onClick: onDelete }}
      secondaryAction={primaryAction ? edit : undefined}
      primaryAction={primaryAction ?? edit}
    />
  );
}

const layoutClasses = {
  "side-start": "grid grid-cols-1 items-start gap-4 xl:grid-cols-[300px_minmax(0,1fr)]",
  "side-end": "grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]",
  "side-end-wide": "grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]",
} as const;

export type RecordDetailLayoutVariant = keyof typeof layoutClasses;

export function RecordDetailLayout({
  header,
  side,
  children,
  layout = "side-start",
  dialogs,
}: {
  header: ReactNode;
  side: ReactNode;
  children: ReactNode;
  layout?: RecordDetailLayoutVariant;
  dialogs?: ReactNode;
}) {
  const sideFirst = layout === "side-start";
  return (
    <CrmTemplateShell>
      <div className="flex flex-col gap-5">
        {header}
        <div className={layoutClasses[layout]}>
          {sideFirst ? side : null}
          <div className="flex min-w-0 flex-col gap-5">{children}</div>
          {sideFirst ? null : side}
        </div>
        {dialogs}
      </div>
    </CrmTemplateShell>
  );
}

export function RecordNotFound({ kind, id }: { kind: CrmKind; id: string }) {
  const router = useRouter();
  const copy = kindCopy[kind];
  const listPath = crmListHref(kind);

  return (
    <CrmTemplateShell>
      <div className="flex flex-col gap-5">
        <CrmPageHeader variant="detail" title={copy.detail} current={copy.detail} parents={[{ label: copy.list, href: listPath }]} />
        <CrmSurface>
          <EmptyState
            title={`This ${copy.singular} could not be found`}
            description={
              <>
                No {copy.singular} matches ID <span className="break-all font-medium text-fg-black">{id || "(empty)"}</span>. It may have been deleted.
              </>
            }
            action={<Button onClick={() => router.push(listPath)}>Back to {copy.list}</Button>}
          />
        </CrmSurface>
      </div>
    </CrmTemplateShell>
  );
}

export function RecordNotes({ notes, className }: { notes?: string; className?: string }) {
  const text = notes?.trim();
  return (
    <CrmSurface title="Notes" className={className}>
      <p className={`whitespace-pre-wrap break-words text-sm font-medium leading-5 tracking-fg ${text ? "text-fg-black" : "text-fg-grey-700"}`}>
        {text || "No notes yet."}
      </p>
    </CrmSurface>
  );
}

/** Confirm-then-remove flow behind the header menu action. Leaves the page before removing to avoid a not-found flash. */
export function useRecordDeletion(kind: CrmKind, id: string, name: string, remove: (id: string) => void) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const copy = kindCopy[kind];

  const confirm = () => {
    setOpen(false);
    router.replace(crmListHref(kind));
    remove(id);
  };

  const dialog = (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title={`Delete ${copy.singular}`}
      locale="en"
      footer={
        <div className="flex flex-wrap justify-end gap-3">
          <Button color="grey" variant="tertiary" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={confirm}>Delete</Button>
        </div>
      }
    >
      <p className="break-words p-6 text-sm font-medium leading-5 tracking-fg text-fg-grey-700">
        <span className="text-fg-black">{name}</span> will be removed from {copy.list}. This cannot be undone.
      </p>
    </Modal>
  );

  return { request: () => setOpen(true), dialog };
}
