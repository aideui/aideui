"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { MotionPreference } from "../../lib/motion";
import { useMovingIndicator, useReducedMotion } from "../../internal/motion";

import { cn } from "../../lib/utils";

// ============================================================
// ButtonGroup - 分段控制器
// color: purple, blue, black
// shape: rounded, pill
// ============================================================

const activeItemColors = {
  purple: "bg-fg-violet-100 text-fg-violet",
  blue: "bg-fg-blue-100 text-fg-blue",
  black: "bg-fg-grey-200 text-fg-black",
} as const;

export type ButtonGroupColor = keyof typeof activeItemColors;
export type ButtonGroupShape = "rounded" | "pill";

export interface ButtonGroupItem {
  label: string;
  icon?: ReactNode;
  count?: number;
  badge?: string;
}

export function ButtonGroup({
  items,
  activeIndex = 0,
  color = "blue",
  shape = "rounded",
  onChange,
  draggable = false,
  variant = "default",
  className,
  motion = "auto",
  ariaLabel = "选项组",
}: {
  items: ButtonGroupItem[];
  activeIndex?: number;
  color?: ButtonGroupColor;
  shape?: ButtonGroupShape;
  draggable?: boolean;
  variant?: "default" | "raised" | "underline";
  onChange?: (index: number) => void;
  className?: string;
  motion?: MotionPreference;
  ariaLabel?: string;
}) {
  const isPill = shape === "pill";

  const rootRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; start: number; target?: number } | null>(null);
  const suppressClick = useRef(false);
  const [preview, setPreview] = useState<number | null>(null);
  const selected = preview ?? activeIndex;
  const indicator = useMovingIndicator(rootRef, "[data-indicated]", selected);
  const previous = useRef(selected);
  const reduced = useReducedMotion(motion);
  useLayoutEffect(() => {
    const changed = previous.current !== selected;
    previous.current = selected;
    if (!changed || reduced || !draggable) return;
    const animation = indicator.current?.animate?.([{ scale: "1 1" }, { scale: "1.1 1", offset: 0.38 }, { scale: "1 1" }], { duration: 240, easing: "ease-out" });
    return () => animation?.cancel();
  }, [selected, reduced, draggable, indicator]);
  const underline = variant === "underline";
  const compact = draggable || variant !== "default";
  const selectedText = variant !== "default" ? "text-fg-black"
    : activeItemColors[color].split(" ").filter(value => !value.startsWith("bg-")).join(" ");
  return (
    <ToggleGroupPrimitive
      ref={rootRef}
      data-motion={motion}
      aria-label={ariaLabel}
      value={[String(activeIndex)]}
      // Pressing the active segment reports it again (hosts may treat that as "clear"), as before.
      onValueChange={(next) => onChange?.(next[0] !== undefined ? Number(next[0]) : activeIndex)}
      loopFocus
      onPointerDownCapture={event => {
        if (!draggable || !onChange || !event.isPrimary || event.button !== 0) return;
        suppressClick.current = false;
        const button = (event.target as Element).closest("button");
        if (!button) return;
        drag.current = { id: event.pointerId, start: event.clientX };
        if (button.setPointerCapture) {
          try { button.setPointerCapture(event.pointerId); } catch { /* Pointer already released. */ }
        }
      }}
      onPointerMove={event => {
        const state = drag.current;
        if (!state || event.pointerId !== state.id || (state.target === undefined && Math.abs(event.clientX - state.start) < 4)) return;
        const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
        const distances = buttons.map(button => {
          const box = button.getBoundingClientRect();
          return Math.abs(event.clientX - box.left - box.width / 2);
        });
        state.target = distances.indexOf(Math.min(...distances));
        setPreview(state.target);
      }}
      onPointerUpCapture={event => {
        const state = drag.current;
        if (!state || event.pointerId !== state.id) return;
        drag.current = null;
        setPreview(null);
        if (state.target !== undefined) {
          suppressClick.current = true;
          if (state.target !== activeIndex) onChange?.(state.target);
          event.currentTarget.querySelectorAll("button")[state.target]?.focus({ preventScroll: true });
        }
      }}
      onLostPointerCapture={() => { drag.current = null; setPreview(null); }}
      onPointerCancel={() => { drag.current = null; setPreview(null); }}
      onClickCapture={event => {
        if (suppressClick.current && event.detail > 0) {
          event.preventDefault();
          event.stopPropagation();
        }
        suppressClick.current = false;
      }}
      className={cn(
        "relative isolate p-1 inline-flex",
        variant === "default" && "bg-background outline outline-1 outline-offset-[-1px] outline-fg-grey-200",
        isPill ? "rounded-full" : "rounded-xl",
        draggable && "touch-pan-y select-none",
        variant === "raised" && "bg-fg-grey-100 outline-none",
        underline && "bg-transparent outline-none",
        className
      )}
    >
      <span aria-hidden ref={indicator} className={cn(
        "forge-moving-indicator",
        underline ? "forge-tab-indicator rounded-full bg-current text-fg-black" : cn(
          "forge-pill-indicator",
          variant === "raised" ? "bg-background shadow-sm" : activeItemColors[color],
          isPill ? "rounded-full" : "rounded-lg",
        ),
      )} />
      {items.map((item, index) => (
        <TogglePrimitive
          key={index}
          value={String(index)}
          data-indicated={index === selected || undefined}
          // Like a segmented control, arrow keys select as focus moves (Base UI moves the focus).
          onKeyDown={event => {
            const next = event.key === "ArrowRight" || event.key === "ArrowDown" ? (index + 1) % items.length : event.key === "ArrowLeft" || event.key === "ArrowUp" ? (index - 1 + items.length) % items.length : event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : -1;
            if (next >= 0) onChange?.(next);
          }}
          className={cn(
            "relative z-[1] py-2 leading-5 cursor-pointer whitespace-nowrap",
            isPill ? "rounded-full" : "rounded-lg",
            compact ? "inline-flex items-center justify-center gap-1 px-2 text-xs" : "px-4 text-sm",
            index === selected ? cn(selectedText, "font-semibold")
              : cn(compact ? "text-fg-grey-800" : "text-fg-grey-700", "font-medium")
          )}
        >
          {item.icon && <span aria-hidden className="inline-flex">{item.icon}</span>}
          {item.label}
          {item.count !== undefined && <span className="ml-1 rounded-full bg-fg-grey-100 px-1.5 text-xs text-fg-grey-800">{item.count}</span>}
          {item.badge && <span className="ml-1 rounded-md bg-fg-blue-100 px-1.5 text-xs text-fg-blue-800">{item.badge}</span>}
        </TogglePrimitive>
      ))}
    </ToggleGroupPrimitive>
  );
}
