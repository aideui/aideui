"use client";

import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import { DropdownMenu, type DropdownMenuEntry } from "./dropdown-menu";

// ============================================================
// Breadcrumbs
// color: purple, blue, black
// maxItems folds the middle of a long path into a "…" menu.
// ============================================================

const breadcrumbColors = {
  purple: "text-fg-violet",
  blue: "text-fg-blue",
  black: "text-fg-black",
} as const;

const crumbAccent = { purple: "purple", blue: "blue", black: "black" } as const;

export type BreadcrumbColor = keyof typeof breadcrumbColors;

export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

export type BreadcrumbSegment =
  | { type: "item"; item: BreadcrumbItem; index: number }
  | { type: "collapsed"; items: BreadcrumbItem[] };

const wholeCount = (value: number | undefined, fallback: number, min: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(min, Math.floor(value)) : fallback;

/**
 * Splits items into what Breadcrumbs renders, with MUI semantics: `maxItems` is the threshold
 * that triggers folding, not a cap on visible crumbs. Once the path is longer than `maxItems`,
 * it shows `itemsBeforeCollapse` items, a "…" holding the middle, then `itemsAfterCollapse` items.
 * Invalid numbers (NaN, Infinity, negatives, fractions) are normalized, folding happens only when
 * it hides at least one item, and the current page (last item) always stays visible.
 */
export function getBreadcrumbSegments(
  items: BreadcrumbItem[],
  { maxItems, itemsBeforeCollapse, itemsAfterCollapse }: { maxItems?: number; itemsBeforeCollapse?: number; itemsAfterCollapse?: number } = {},
): BreadcrumbSegment[] {
  const all = items.map((item, index) => ({ type: "item" as const, item, index }));
  if (typeof maxItems !== "number" || !Number.isFinite(maxItems) || items.length <= Math.max(1, Math.floor(maxItems))) return all;
  const before = wholeCount(itemsBeforeCollapse, 1, 0);
  const after = wholeCount(itemsAfterCollapse, 1, 1);
  if (before + after >= items.length) return all;
  return [
    ...all.slice(0, before),
    { type: "collapsed", items: items.slice(before, items.length - after) },
    ...all.slice(items.length - after),
  ];
}

function Separator() {
  return (
    <span aria-hidden className="justify-start text-fg-grey-200 text-sm font-medium leading-5 tracking-fg">
      /
    </span>
  );
}

function Crumb({ item, isLast, color, maxWidth }: { maxWidth?: number; item: BreadcrumbItem; isLast: boolean; color: BreadcrumbColor }) {
  const truncate = maxWidth ? { title: item.label, style: { maxWidth } } : {};
  const linkClass = cn(!!maxWidth && "min-w-0 truncate", "justify-start text-sm font-medium leading-5 tracking-fg", breadcrumbColors[color]);
  if (isLast) {
    return (
      <span {...truncate} aria-current="page" className={cn("justify-start text-sm font-medium leading-5 tracking-fg", maxWidth ? "min-w-0 truncate text-fg-black" : "text-fg-grey-700")}>
        {item.label}
      </span>
    );
  }
  if (item.href) return <a {...truncate} href={item.href} onClick={item.onClick} className={cn(linkClass, "cursor-pointer")}>{item.label}</a>;
  if (item.onClick) return <button {...truncate} type="button" onClick={item.onClick} className={cn(linkClass, "cursor-pointer")}>{item.label}</button>;
  return <span {...truncate} className={linkClass}>{item.label}</span>;
}

export function Breadcrumbs({
  items,
  color = "blue",
  className,
  ariaLabel = "面包屑导航",
  maxItemWidth,
  maxItems,
  itemsBeforeCollapse,
  itemsAfterCollapse,
  expandLabel = "显示更多路径",
}: {
  items: BreadcrumbItem[];
  color?: BreadcrumbColor;
  className?: string;
  ariaLabel?: string;
  /** Truncate visible labels in pixels, retaining the complete accessible text. */
  maxItemWidth?: number;
  /**
   * Folding threshold, not a cap on visible crumbs: once there are more items than this, the middle
   * folds into a "…" menu and itemsBeforeCollapse + "…" + itemsAfterCollapse are shown.
   */
  maxItems?: number;
  /** Items kept before the "…" when collapsed. Default 1; invalid values fall back to 1, negatives to 0. */
  itemsBeforeCollapse?: number;
  /** Items kept after the "…" when collapsed. Default 1 and at least 1, so the current page stays visible. */
  itemsAfterCollapse?: number;
  /** Accessible name of the "…" button. */
  expandLabel?: string;
}) {
  const width = maxItemWidth && Number.isFinite(maxItemWidth) && maxItemWidth > 0 ? maxItemWidth : undefined;
  const segments = getBreadcrumbSegments(items, { maxItems, itemsBeforeCollapse, itemsAfterCollapse });

  return (
    <nav aria-label={ariaLabel} className={cn("inline-flex justify-start items-center gap-2", !!width && "max-w-full", className)}>
      {segments.map((segment, position) => {
        let content: ReactNode;
        let key: string | number;
        if (segment.type === "collapsed") {
          key = "collapsed";
          const entries: DropdownMenuEntry[] = segment.items.map((item, index) => ({
            key: `${index}-${item.label}`,
            label: item.label,
            href: item.href,
            onSelect: item.onClick,
            disabled: !item.href && !item.onClick,
          }));
          content = (
            <DropdownMenu
              items={entries}
              accent={crumbAccent[color]}
              className="min-w-44"
              trigger={
                <button
                  type="button"
                  aria-label={expandLabel}
                  className="forge-breadcrumb-more inline-flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-md px-1 text-sm font-medium leading-5 tracking-fg text-fg-grey-700 hover:bg-fg-grey-100 data-popup-open:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-fg-violet focus-visible:outline-offset-1"
                >
                  …
                </button>
              }
            />
          );
        } else {
          key = segment.index;
          content = <Crumb maxWidth={width} item={segment.item} isLast={segment.index === items.length - 1} color={color} />;
        }
        return (
          <span key={key} className={cn("inline-flex justify-start items-center gap-2", !!width && segment.type === "item" && "min-w-0", !!width && position === segments.length - 1 && "shrink-[1000]")}>
            {position > 0 && <Separator />}
            {content}
          </span>
        );
      })}
    </nav>
  );
}
