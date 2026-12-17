"use client";

import { useState } from "react";
import { FilterGroup, FilterPanel } from "@aideui/core";

export function StatusFilter<T extends string>({ statuses, value, onApply, close }: {
  statuses: T[];
  value: T[];
  onApply: (next: T[]) => void;
  close: () => void;
}) {
  const [draft, setDraft] = useState(value);
  return (
    <FilterPanel title="Filters" resetLabel="Reset" cancelLabel="Cancel" applyLabel="Apply"
      onReset={() => setDraft([])} onCancel={close} onApply={() => { onApply(draft); close(); }}>
      <FilterGroup
        title="Status"
        defaultOpen
        content={{
          type: "checkbox",
          options: statuses.map((status) => ({ label: status, value: status, checked: draft.includes(status) })),
          onToggle: (status: string, checked: boolean) => setDraft((current) => {
            const next = current.filter((item) => item !== status);
            return checked ? [...next, status as T] : next;
          }),
        }}
      />
    </FilterPanel>
  );
}
