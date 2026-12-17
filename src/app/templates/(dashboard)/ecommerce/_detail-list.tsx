"use client";

import { useState } from "react";
import {
  Button,
  ConfirmationDialog,
  FilterGroup,
  FilterPanel,
  TextArea,
  TextField,
  ToolbarFilterButton,
  ToolbarSearchInput,
} from "@aideui/core";
import { TrashBinMinimalisticLinear } from "@aideui/core/icons";
import { Modal } from "@/app/templates/_shared";
import { useLocalList } from "@/app/templates/_shared/use-local-list";

export interface FilterOption {
  label: string;
  value: string;
}

type SortReaders<T> = Record<string, (row: T) => string | number>;

const noSorting: SortReaders<never> = {};

export const isNewShopRecord = (id: string) => id.startsWith("new-");

export const moneyValue = (text: string) => Number(text.replace(/[^\d.-]/g, "")) || 0;

export function matchesSearch(query: string, values: readonly (string | number | undefined)[]) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return values.some((value) => value !== undefined && String(value).toLowerCase().includes(needle));
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Search plus one option filter over a complete local list, with stable row IDs,
 * sorting and paging from useLocalList. Any query change returns to page 1.
 */
export function useDetailList<T extends { id: string }>(
  items: T[],
  options: {
    searchText: (row: T) => readonly (string | number | undefined)[];
    facet?: (row: T) => string;
    sortBy?: SortReaders<T>;
    pageSize?: number;
  },
) {
  const { searchText, facet, sortBy = noSorting as SortReaders<T>, pageSize = 5 } = options;
  const [query, setQueryState] = useState("");
  const [facets, setFacetsState] = useState<string[]>([]);
  const list = useLocalList(items, {
    initialSize: pageSize,
    sortBy,
    filter: (row) => matchesSearch(query, searchText(row)) && (!facet || !facets.length || facets.includes(facet(row))),
  });

  return {
    ...list,
    query,
    facets,
    isFiltered: query.trim() !== "" || facets.length > 0,
    setQuery(next: string) {
      setQueryState(next);
      list.resetFilters();
    },
    setFacets(next: string[]) {
      setFacetsState(next);
      list.resetFilters();
    },
  };
}

export function DetailSearchInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <ToolbarSearchInput placeholder={`Search ${label}...`} ariaLabel={`Search ${label}`} value={value} onChange={onChange} />;
}

export function DetailFilterButton({
  groupTitle,
  options,
  selected,
  onApply,
}: {
  groupTitle: string;
  options: FilterOption[];
  selected: string[];
  onApply: (values: string[]) => void;
}) {
  return (
    <ToolbarFilterButton
      label={selected.length ? `Filters (${selected.length})` : "Filters"}
      panel={(close) => (
        <OptionFilterPanel close={close} groupTitle={groupTitle} options={options} selected={selected} onApply={onApply} />
      )}
    />
  );
}

function OptionFilterPanel({
  close,
  groupTitle,
  options,
  selected,
  onApply,
}: {
  close: () => void;
  groupTitle: string;
  options: FilterOption[];
  selected: string[];
  onApply: (values: string[]) => void;
}) {
  const [draft, setDraft] = useState(selected);
  return (
    <FilterPanel
      title="Filters"
      applyLabel="Apply"
      cancelLabel="Cancel"
      resetLabel="Reset"
      onReset={() => setDraft([])}
      onCancel={close}
      onApply={() => {
        onApply(options.map((option) => option.value).filter((value) => draft.includes(value)));
        close();
      }}
    >
      <FilterGroup
        title={groupTitle}
        defaultOpen
        hasSelection={draft.length > 0}
        content={{
          type: "checkbox",
          options: options.map((option) => ({ ...option, checked: draft.includes(option.value) })),
          onToggle: (value, checked) =>
            setDraft((current) => (checked ? [...new Set([...current, value])] : current.filter((item) => item !== value))),
        }}
      />
    </FilterPanel>
  );
}

export function emptyListMessage(noun: string, hasRecords: boolean, isFiltered: boolean) {
  if (hasRecords && isFiltered) return `No ${noun} match your search or filters.`;
  return `No ${noun} yet.`;
}

export interface EditField<K extends string> {
  key: K;
  label: string;
  multiline?: boolean;
  required?: boolean;
}

/** Mount only while editing so the form starts from the current record. */
export function EditRecordModal<K extends string>({
  title,
  fields,
  initialValues,
  onCancel,
  onSave,
}: {
  title: string;
  fields: EditField<K>[];
  initialValues: Record<K, string>;
  onCancel: () => void;
  onSave: (values: Record<K, string>) => void;
}) {
  const [values, setValues] = useState(initialValues);
  const missingRequired = fields.some(field => field.required && !values[field.key].trim());
  return (
    <Modal open onClose={onCancel} title={title} width="w-[640px]">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!missingRequired) onSave(values);
        }}
      >
        <div className="space-y-4 px-6 py-6">
          {fields.map((field) =>
            field.multiline ? (
              <TextArea
                key={field.key}
                label={field.label}
                value={values[field.key]}
                rows={3}
                onChange={(value) => setValues((current) => ({ ...current, [field.key]: value }))}
              />
            ) : (
              <TextField
                key={field.key}
                label={field.label}
                value={values[field.key]}
                aria-required={field.required}
                shape="pill"
                onChange={(value) => setValues((current) => ({ ...current, [field.key]: value }))}
              />
            ),
          )}
        </div>
        <div className="flex items-center justify-between px-6 pb-6">
          <Button variant="tertiary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={missingRequired}>Save</Button>
        </div>
      </form>
    </Modal>
  );
}

export function DeleteRecordDialog({
  open,
  noun,
  name,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  noun: string;
  name: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <ConfirmationDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
      title={`Delete ${noun}?`}
      description={`Delete ${name}? This removes the ${noun} from this demo and can't be undone.`}
      color="red"
      icon={<TrashBinMinimalisticLinear size={32} color="var(--fg-red-600)" />}
      confirmLabel="Delete"
      cancelLabel="Cancel"
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
