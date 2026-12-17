"use client";

import { useState } from "react";
import { FilterGroup, FilterPanel, ToolbarFilterButton } from "@aideui/core";

export type FacetMap = Record<string, string[]>;
type FacetGroup = { title: string; options: readonly string[] };

export function uniqueValues(values: readonly string[]) {
  return [...new Set(values.filter(Boolean))];
}

export function matchesSelected(value: string, selected: readonly string[] | undefined) {
  return !selected?.length || selected.includes(value);
}

function activeFacetCount(value: FacetMap) {
  return Object.values(value).reduce((sum, items) => sum + items.length, 0);
}

function FacetPanel({
  groups,
  value,
  onApply,
  close,
}: {
  groups: readonly FacetGroup[];
  value: FacetMap;
  onApply: (next: FacetMap) => void;
  close: () => void;
}) {
  const [draft, setDraft] = useState<FacetMap>(value);
  return (
    <FilterPanel
      title="Filters"
      resetLabel="Reset"
      cancelLabel="Cancel"
      applyLabel="Apply"
      onReset={() => setDraft({})}
      onCancel={close}
      onApply={() => {
        onApply(draft);
        close();
      }}
    >
      <div className="max-h-[min(50vh,380px)] overflow-y-auto">
        {groups.map((group) => {
          const selected = draft[group.title] ?? [];
          return (
            <FilterGroup
              key={group.title}
              title={group.title}
              defaultOpen
              hasSelection={selected.length > 0}
              content={{
                type: "checkbox",
                options: group.options.map((option) => ({
                  label: option,
                  value: option,
                  checked: selected.includes(option),
                })),
                onToggle: (option, checked) =>
                  setDraft((current) => {
                    const items = current[group.title] ?? [];
                    return {
                      ...current,
                      [group.title]: checked ? [...new Set([...items, option])] : items.filter((item) => item !== option),
                    };
                  }),
              }}
            />
          );
        })}
      </div>
    </FilterPanel>
  );
}

export function ProjectFacetButton({
  groups,
  value,
  onApply,
}: {
  groups: readonly FacetGroup[];
  value: FacetMap;
  onApply: (next: FacetMap) => void;
}) {
  const count = activeFacetCount(value);
  const available = groups.filter(group => group.options.length > 1 || value[group.title]?.length);
  if (!available.length) return null;
  return (
    <ToolbarFilterButton
      label={count ? `Filters (${count})` : "Filters"}
      panel={(close) => <FacetPanel groups={available} value={value} onApply={onApply} close={close} />}
    />
  );
}
