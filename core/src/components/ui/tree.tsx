"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AltArrowRightLinear } from "../../icons";
import { MotionPresence } from "../../internal/motion";
import type { MotionPreference } from "../../lib/motion";
import { cn } from "../../lib/utils";
import { CheckboxVisual } from "./checkbox";

export interface TreeNode {
  id: string;
  label: ReactNode;
  /** Searchable label for custom node content. */
  textValue?: string;
  icon?: ReactNode;
  /** Optional replacement for the icon while the folder is open. */
  expandedIcon?: ReactNode;
  /** Extra text on the right, e.g. a count. */
  meta?: ReactNode;
  children?: TreeNode[];
  /** Expand an empty children array to show this non-selectable message. */
  emptyContent?: ReactNode;
  disabled?: boolean;
}

export interface TreeProps {
  nodes: TreeNode[];
  /** Accessible name, e.g. "组织架构". */
  ariaLabel: string;
  /** Draw indentation guides for expanded groups. */
  guides?: boolean;
  /** Use compact 28px rows for a file navigator. */
  size?: "sm" | "md";
  expandedIds?: string[];
  defaultExpandedIds?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** Single selection (click a row). */
  selectedId?: string | null;
  onSelect?: (id: string, node: TreeNode) => void;
  /** Adds checkboxes. Checking a parent checks every enabled descendant; parents show a partial state. */
  checkable?: boolean;
  checkedIds?: string[];
  defaultCheckedIds?: string[];
  /** Receives checked leaf and parent ids. */
  onCheckedChange?: (ids: string[]) => void;
  motion?: MotionPreference;
  className?: string;
}

type Row = { node: TreeNode; depth: number; parentId: string | null; expanded: boolean; hasChildren: boolean };

function useControlled<T>(value: T | undefined, fallback: T, onChange?: (next: T) => void) {
  const [inner, setInner] = useState(fallback);
  const current = value ?? inner;
  const set = (next: T) => { if (value === undefined) setInner(next); onChange?.(next); };
  return [current, set] as const;
}

function enabledLeaves(node: TreeNode): string[] {
  if (node.disabled) return [];
  if (!node.children?.length) return [node.id];
  return node.children.flatMap(enabledLeaves);
}

function isBranch(node: TreeNode) {
  return Boolean(node.children && (node.children.length || node.emptyContent != null));
}

// Defer recursion until the presence layer actually mounts the branch.
function TreeGroup({ render }: { render: () => ReactNode }) {
  return <ul role="group" className="relative m-0 list-none p-0">{render()}</ul>;
}

/** Hierarchical list: departments, categories, permissions, folders. Arrow keys follow the WAI-ARIA tree pattern. */
export function Tree({ nodes, ariaLabel, guides = false, size = "md", expandedIds, defaultExpandedIds = [], onExpandedChange, selectedId, onSelect, checkable = false, checkedIds, defaultCheckedIds = [], onCheckedChange, motion = "auto", className }: TreeProps) {
  const compact = size === "sm";
  const treeId = useId();
  const indent = compact ? 16 : 20;
  const [expanded, setExpanded] = useControlled(expandedIds, defaultExpandedIds, onExpandedChange);
  const [checked, setChecked] = useControlled(checkedIds, defaultCheckedIds, onCheckedChange);
  const [activeId, setActiveId] = useState<string | null>(null);
  const search = useRef({ prefix: "", at: 0 });
  const listRef = useRef<HTMLUListElement>(null);
  const expandedSet = useMemo(() => new Set(expanded), [expanded]);
  const checkedSet = useMemo(() => new Set(checked), [checked]);

  const rows = useMemo(() => {
    const out: Row[] = [];
    const walk = (list: TreeNode[], depth: number, parentId: string | null) => {
      for (const node of list) {
        const hasChildren = isBranch(node);
        const open = hasChildren && expandedSet.has(node.id);
        out.push({ node, depth, parentId, expanded: open, hasChildren });
        if (open) walk(node.children!, depth + 1, node.id);
      }
    };
    walk(nodes, 0, null);
    return out;
  }, [nodes, expandedSet]);

  const focusId = activeId && rows.some(row => row.node.id === activeId) ? activeId : selectedId && rows.some(row => row.node.id === selectedId) ? selectedId : rows[0]?.node.id ?? null;

  function checkState(node: TreeNode): { on: boolean; partial: boolean } {
    const leaves = enabledLeaves(node);
    if (!node.children?.length) return { on: checkedSet.has(node.id), partial: false };
    const count = leaves.filter(id => checkedSet.has(id)).length;
    return { on: leaves.length > 0 && count === leaves.length, partial: count > 0 && count < leaves.length };
  }

  function toggleCheck(node: TreeNode) {
    if (node.disabled) return;
    const leaves = enabledLeaves(node);
    const { on } = checkState(node);
    const next = new Set(checkedSet);
    for (const id of leaves) { if (on) next.delete(id); else next.add(id); }
    // Recompute parents so the reported ids include fully checked branches.
    const withParents = new Set([...next].filter(id => !isParent(id)));
    const addParents = (list: TreeNode[]) => {
      for (const item of list) {
        if (!item.children?.length) continue;
        addParents(item.children);
        const branch = enabledLeaves(item);
        if (branch.length && branch.every(id => withParents.has(id))) withParents.add(item.id);
      }
    };
    addParents(nodes);
    setChecked([...withParents]);
  }

  function isParent(id: string) {
    const find = (list: TreeNode[]): boolean => list.some(item => (item.id === id && Boolean(item.children?.length)) || (item.children ? find(item.children) : false));
    return find(nodes);
  }

  function toggleExpanded(id: string, open?: boolean) {
    const isOpen = expandedSet.has(id);
    const want = open ?? !isOpen;
    if (want === isOpen) return;
    setExpanded(want ? [...expanded, id] : expanded.filter(item => item !== id));
  }

  function focusRow(id: string | null | undefined) {
    if (!id) return;
    setActiveId(id);
    [...(listRef.current?.querySelectorAll<HTMLElement>("[data-tree-id]") ?? [])].find(item => item.dataset.treeId === id)?.focus();
  }

  function activate(row: Row) {
    if (row.node.disabled) return;
    if (checkable) toggleCheck(row.node);
    else if (row.hasChildren && !onSelect) toggleExpanded(row.node.id);
    else onSelect?.(row.node.id, row.node);
  }

  function onKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const index = rows.findIndex(row => row.node.id === focusId);
    const row = rows[index];
    if (!row) return;
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLocaleLowerCase();
    if (key === "*") {
      event.preventDefault();
      search.current.prefix = "";
      const siblings = rows.filter(item => item.parentId === row.parentId &&
        item.hasChildren && !item.node.disabled && !item.expanded);
      if (siblings.length) setExpanded([...expanded, ...siblings.map(item => item.node.id)]);
      return;
    }
    if (key.length === 1 && key !== " ") {
      const time = event.timeStamp;
      const previous = time - search.current.at < 650 ? search.current.prefix : "";
      const prefix = previous === key ? key : previous + key;
      search.current = { prefix, at: time };
      const start = prefix.length === 1 ? index + 1 : index;
      const hit = [...rows.slice(start), ...rows.slice(0, start)].find(({ node }) => {
        const text = node.textValue ?? (typeof node.label === "string" ? node.label : "");
        return !node.disabled && text.trimStart().toLocaleLowerCase().startsWith(prefix);
      });
      if (hit) focusRow(hit.node.id);
      event.preventDefault();
      return;
    }
    search.current.prefix = "";
    let handled = true;
    switch (event.key) {
      case "ArrowDown": focusRow(rows[index + 1]?.node.id); break;
      case "ArrowUp": focusRow(rows[index - 1]?.node.id); break;
      case "Home": focusRow(rows[0]?.node.id); break;
      case "End": focusRow(rows.at(-1)?.node.id); break;
      case "ArrowRight":
        if (row.node.disabled) break;
        if (row.hasChildren && !row.expanded) toggleExpanded(row.node.id, true);
        else if (row.expanded && row.node.children?.length) focusRow(row.node.children[0].id);
        break;
      case "ArrowLeft":
        if (row.expanded && !row.node.disabled) toggleExpanded(row.node.id, false);
        else focusRow(row.parentId);
        break;
      case "Enter":
      case " ":
        activate(row);
        break;
      default: handled = false;
    }
    if (handled) event.preventDefault();
  }

  const renderRows = (list: TreeNode[], depth: number, parent = treeId): ReactNode => list.map((node, index) => {
    const rowId = parent + "-" + index;
    const hasMeta = node.meta != null && typeof node.meta !== "boolean";
    const title = node.textValue ?? (typeof node.label === "string" ? node.label : undefined);
    const hasChildren = isBranch(node);
    const open = hasChildren && expandedSet.has(node.id);
    const icon = open ? node.expandedIcon ?? node.icon : node.icon;
    const state = checkable ? checkState(node) : null;
    const selected = !checkable && selectedId === node.id;
    return (
      <li
        key={node.id}
        role="treeitem"
        data-tree-id={node.id}
        aria-level={depth + 1}
        aria-posinset={index + 1}
        aria-setsize={list.length}
        aria-label={node.textValue}
        aria-labelledby={node.textValue ? undefined : rowId + "-label"}
        aria-describedby={[hasMeta && rowId + "-meta", open && !node.children?.length && rowId + "-empty"].filter(Boolean).join(" ") || undefined}
        aria-expanded={hasChildren ? open : undefined}
        aria-selected={checkable ? undefined : selected}
        aria-checked={state ? (state.partial ? "mixed" : state.on) : undefined}
        aria-disabled={node.disabled || undefined}
        tabIndex={node.id === focusId ? 0 : -1}
        onFocus={event => { if (event.target === event.currentTarget) setActiveId(node.id); }}
        className={compact
          ? "outline-none [&:focus-visible>div:first-child]:outline-2 [&:focus-visible>div:first-child]:-outline-offset-2 [&:focus-visible>div:first-child]:outline-foreground"
          : "outline-none [&:focus-visible>div]:outline-2 [&:focus-visible>div]:outline-offset-[-2px] [&:focus-visible>div]:outline-fg-blue"}
      >
        <div
          onClick={() => { if (node.disabled) return; setActiveId(node.id); activate({ node, depth, parentId: null, expanded: open, hasChildren }); }}
          className={cn(
            "flex cursor-pointer items-center leading-5 transition-colors",
            compact ? "h-7 gap-1 rounded-md pr-1.5 text-[13px] duration-[90ms] ease-[ease] motion-reduce:transition-none" : "h-9 gap-1.5 rounded-xl pr-3 text-sm tracking-fg",
            compact ? "text-foreground/[.88]" : "text-fg-black",
            selected ? (compact ? "bg-foreground/[.06] dark:bg-foreground/[.08]" :
              guides ? "bg-fg-grey-100 font-medium" : "bg-accent-soft font-medium text-accent")
              : compact ? "hover:bg-foreground/[.04]" : "hover:bg-fg-grey-100",
            compact && motion === "none" && "transition-none",
            node.disabled && "cursor-not-allowed opacity-50 hover:bg-transparent",
          )}
          style={{ paddingLeft: (compact ? 6 : 4) + depth * indent }}
        >
          <span
            aria-hidden
            onClick={event => { if (hasChildren && !node.disabled) { event.stopPropagation(); if (compact) focusRow(node.id); toggleExpanded(node.id); } }}
            className={cn("flex shrink-0 items-center justify-center rounded-md text-fg-grey-500", compact ? "size-4 text-foreground/[.27]" : "size-6", hasChildren && !node.disabled && "hover:bg-fg-grey-200 hover:text-fg-black")}
          >
            {hasChildren && <span data-open={open || undefined} data-motion={motion}
              className={cn("forge-tree-chevron flex", compact && motion === "auto" && "motion-safe:[transition:transform_200ms_cubic-bezier(.25,.9,.3,1)]!")}
              style={compact ? { rotate: "none", transform: open ? "rotate(90deg)" : "none" } : undefined}>
              <AltArrowRightLinear size={compact ? 12 : 14} />
            </span>}
          </span>
          {state && <span aria-hidden className="relative size-5 shrink-0"><CheckboxVisual checked={state.on} indeterminate={state.partial} motion={motion} /></span>}
          {icon && <span aria-hidden className={cn("flex shrink-0", compact ? "mr-1 text-foreground/45" : "text-fg-grey-700", compact && selected && "text-foreground/[.88]")}>{icon}</span>}
          <span id={rowId + "-label"} dir="auto" title={title} className="min-w-0 flex-1 truncate">{node.label}</span>
          {hasMeta && <span id={rowId + "-meta"} dir="auto" title={typeof node.meta === "string" ? node.meta : undefined}
            className={cn("shrink-0 text-xs tabular-nums", compact ? "max-w-[42%] truncate leading-[18px] text-foreground/50" : guides ? "text-fg-grey-800" : "text-fg-grey-500")}>{node.meta}</span>}
        </div>
        {hasChildren && <MotionPresence open={open} motion={motion} className={cn("forge-tree-branch",
          compact && "grid animate-none! grid-rows-[1fr] overflow-hidden data-[state=closed]:grid-rows-[0fr] [&>ul]:min-h-0",
          compact && motion === "auto" && "motion-safe:starting:grid-rows-[0fr] motion-safe:transition-[grid-template-rows] motion-safe:duration-[220ms] motion-safe:ease-[cubic-bezier(.25,.9,.3,1)]",
        )}>
          <TreeGroup render={() => <>
            {guides && <li role="presentation" aria-hidden style={{ left: (compact ? 14 : 16) + depth * indent }}
              className={cn("pointer-events-none absolute inset-y-0 w-px", !compact && "bg-fg-grey-200",
                compact && (!checkable && node.children!.some(child => child.id === selectedId) ? "bg-foreground/20 dark:bg-foreground/[.24]" : "bg-foreground/[.08]"),
                compact && motion === "auto" && "motion-safe:transition-colors motion-safe:duration-[160ms] motion-safe:ease-[ease]")} />}
            {node.children!.length ? renderRows(node.children!, depth + 1, rowId) : (
              <li id={rowId + "-empty"} role="none" className={cn("flex items-center text-xs leading-[18px] text-foreground/50", compact ? "min-h-7" : "min-h-9")}
                style={{ paddingLeft: (compact ? 26 : 34) + (depth + 1) * indent }}>
                {node.emptyContent}
              </li>
            )}
          </>} />
        </MotionPresence>}
      </li>
    );
  });

  return (
    <ul ref={listRef} role="tree" aria-label={ariaLabel} aria-multiselectable={checkable || undefined} onKeyDown={onKeyDown} className={cn("m-0 flex list-none flex-col p-0", className)}>
      {renderRows(nodes, 0)}
    </ul>
  );
}
