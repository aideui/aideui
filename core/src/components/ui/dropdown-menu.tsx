"use client";

import { ContextMenu as ContextMenuPrimitive } from "@base-ui/react/context-menu";
import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { useLayoutEffect, useRef, type ReactElement, type ReactNode } from "react";
import type { MotionPreference } from "../../lib/motion";
import { cn } from "../../lib/utils";
import { useControllableOpen } from "../../internal/floating";
import { MenuEntries, popupClass } from "../../internal/menu-entries";
import type { AccentColor } from "./accent-utils";

export type DropdownMenuAccent = AccentColor;
export type DropdownMenuSide = "top" | "bottom" | "left" | "right";
export type DropdownMenuAlign = "start" | "center" | "end";

type EntryBase = { key?: string; disabled?: boolean };

export type DropdownMenuActionEntry = EntryBase & {
  type?: "item";
  label: ReactNode;
  icon?: ReactNode;
  description?: ReactNode;
  /** Shortcut hint shown on the right, e.g. "⌘K". Display only. */
  shortcut?: string;
  danger?: boolean;
  /** Renders the item as a link. */
  href?: string;
  onSelect?: () => void;
};
export type DropdownMenuCheckboxEntry = EntryBase & {
  type: "checkbox";
  label: ReactNode;
  icon?: ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};
export type DropdownMenuSubmenuEntry = EntryBase & {
  type: "submenu";
  label: ReactNode;
  icon?: ReactNode;
  items: DropdownMenuEntry[];
};
export type DropdownMenuGroupEntry = { type: "group"; key?: string; label: ReactNode; items: DropdownMenuEntry[] };
export type DropdownMenuDividerEntry = { type: "divider"; key?: string };

export type DropdownMenuEntry =
  | DropdownMenuActionEntry
  | DropdownMenuCheckboxEntry
  | DropdownMenuSubmenuEntry
  | DropdownMenuGroupEntry
  | DropdownMenuDividerEntry;

type SharedMenuProps = {
  items: DropdownMenuEntry[];
  /** Highlight color for checked entries. */
  accent?: DropdownMenuAccent;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  motion?: MotionPreference;
};

export type DropdownMenuProps = SharedMenuProps & {
  /** Element that opens the menu. It must forward `ref` and spread props onto a DOM element (Button, IconTrigger, native button). */
  trigger: ReactElement;
  side?: DropdownMenuSide;
  align?: DropdownMenuAlign;
  /** Open on hover as well as click. */
  openOnHover?: boolean;
  /** Animate the active row between keyboard and pointer targets. */
  glide?: boolean;
};

function MenuHighlight({ motion }: { motion: MotionPreference }) {
  const marker = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const bar = marker.current;
    const menu = bar?.parentElement;
    if (!bar || !menu) return;
    let previous: HTMLElement | null = null;
    const sync = () => {
      const row = menu.querySelector<HTMLElement>("[data-highlighted]");
      bar.hidden = !row;
      if (!row) { previous = null; return; }
      const offset = row.getBoundingClientRect().top - menu.getBoundingClientRect().top + menu.scrollTop;
      bar.style.transitionDuration = previous && motion !== "none" ? "140ms" : "0ms";
      bar.style.transform = "translateY(" + offset + "px)";
      bar.style.height = row.offsetHeight + "px";
      previous = row;
    };
    const changes = new MutationObserver(sync);
    changes.observe(menu, { subtree: true, attributeFilter: ["data-highlighted"], childList: true });
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(sync);
    resize?.observe(menu);
    sync();
    return () => { changes.disconnect(); resize?.disconnect(); };
  }, [motion]);
  return <span hidden aria-hidden ref={marker} className="pointer-events-none absolute inset-x-2 top-0 rounded-full bg-fg-grey-100 motion-safe:transition-transform motion-reduce:transition-none" />;
}

export function DropdownMenu({
  trigger,
  items,
  accent = "blue",
  side = "bottom",
  align = "start",
  openOnHover = false,
  glide = false,
  open: openProp,
  defaultOpen,
  onOpenChange,
  className,
  motion = "auto",
}: DropdownMenuProps) {
  const [open, setOpen] = useControllableOpen(openProp, onOpenChange, defaultOpen);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  return (
    <MenuPrimitive.Root open={open} onOpenChange={next => setOpen(next)} modal={false}>
      <MenuPrimitive.Trigger ref={triggerRef} render={trigger} openOnHover={openOnHover} />
      <MenuPrimitive.Portal>
        <MenuPrimitive.Positioner side={side} align={align} sideOffset={4} collisionPadding={8} className="z-50">
          <MenuPrimitive.Popup data-motion={motion} className={cn(popupClass, glide && "relative [&_[data-highlighted]]:bg-transparent", className)}>
            {glide && <MenuHighlight motion={motion} />}
            <MenuEntries entries={items} accent={accent} motion={motion} />
          </MenuPrimitive.Popup>
        </MenuPrimitive.Positioner>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}

export type ContextMenuEntry = DropdownMenuEntry;

export type ContextMenuProps = SharedMenuProps & {
  /** Area that opens the menu on right click or long press. */
  children: ReactNode;
  /** Class for the trigger area. */
  areaClassName?: string;
  areaLabel?: string;
};

export function ContextMenu({
  children,
  items,
  accent = "blue",
  open: openProp,
  defaultOpen,
  onOpenChange,
  className,
  areaClassName,
  areaLabel,
  motion = "auto",
}: ContextMenuProps) {
  const [open, setOpen] = useControllableOpen(openProp, onOpenChange, defaultOpen);
  const areaRef = useRef<HTMLDivElement | null>(null);

  return (
    <ContextMenuPrimitive.Root open={open} onOpenChange={next => setOpen(next)}>
      <ContextMenuPrimitive.Trigger ref={areaRef} className={areaClassName} tabIndex={0} role="group"
        aria-label={areaLabel} aria-keyshortcuts="Shift+F10 ContextMenu"
        onKeyDown={event => {
          if (event.defaultPrevented || event.repeat || !(event.key === "ContextMenu" || (event.shiftKey && event.key === "F10"))) return;
          const target = event.target as HTMLElement;
          if (target.closest("input, textarea, [contenteditable=true]")) return;
          event.preventDefault();
          event.stopPropagation();
          const bounds = target.getBoundingClientRect();
          // Reuse the pointer path so collision detection and nested menus share one anchor.
          target.dispatchEvent(new MouseEvent("contextmenu", {
            bubbles: true, cancelable: true, clientX: bounds.left + 12, clientY: bounds.top + bounds.height / 2,
          }));
        }}>
        {children}
      </ContextMenuPrimitive.Trigger>
      <ContextMenuPrimitive.Portal>
        <ContextMenuPrimitive.Positioner collisionPadding={8} className="z-50">
          <ContextMenuPrimitive.Popup finalFocus={areaRef} data-motion={motion} className={cn(popupClass, className)}>
            <MenuEntries entries={items} accent={accent} motion={motion} />
          </ContextMenuPrimitive.Popup>
        </ContextMenuPrimitive.Positioner>
      </ContextMenuPrimitive.Portal>
    </ContextMenuPrimitive.Root>
  );
}
