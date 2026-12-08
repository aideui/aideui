"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "../../lib/utils";

export interface SplitterProps {
  /** Exactly two panes: list and detail, editor and preview. */
  children: [ReactNode, ReactNode];
  orientation?: "horizontal" | "vertical";
  /** First pane size in percent. */
  size?: number;
  defaultSize?: number;
  onSizeChange?: (size: number) => void;
  min?: number;
  max?: number;
  /** The pane that closes when dragged past half of its minimum size. Dragging back to the minimum reopens it while the pointer is still down. */
  collapsible?: "start" | "end";
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Accessible name of the drag handle. */
  handleLabel?: string;
  className?: string;
}

const EASE = "var(--forge-motion-feedback-ease, cubic-bezier(0.2, 0.8, 0.2, 1))";
/** A collapse the drag triggered runs at the layout duration so the pane keeps up with the hand; one from a key or button runs a third longer. */
const DURATION = {
  drag: "var(--forge-motion-layout-duration, 200ms)",
  toggle: "calc(var(--forge-motion-layout-duration, 200ms) * 1.3)",
} as const;
const CONTENT_FADE = "var(--forge-motion-exit-duration, 120ms)";
/** Longer than either duration, so the transition is never removed mid-motion. */
const MOTION_SETTLE_MS = 320;

/**
 * Where the divider goes for a pointer at `pointer` percent. Inside the limits it follows the pointer.
 * Past the collapsible pane's minimum it holds; past half of that minimum the pane collapses, and it
 * reopens only once the pointer is back at the minimum, so jitter around one threshold never flickers.
 */
export function resolveSplitterDrag({ pointer, min, max, collapsible, collapsed }: { pointer: number; min: number; max: number; collapsible?: "start" | "end"; collapsed: boolean }) {
  const clamped = Math.min(max, Math.max(min, pointer));
  if (!collapsible) return { size: clamped, collapsed: false };
  const paneMin = collapsible === "end" ? 100 - max : min;
  const paneSize = collapsible === "end" ? 100 - pointer : pointer;
  if (paneSize >= paneMin) return { size: clamped, collapsed: false };
  if (paneSize < paneMin / 2) return { size: clamped, collapsed: true };
  return { size: clamped, collapsed };
}

/** Two panes with a draggable divider. Arrow keys resize by 2%, Home/End jump to the limits, Enter collapses the collapsible pane. */
export function Splitter({ children, orientation = "horizontal", size, defaultSize = 50, onSizeChange, min = 15, max = 85, collapsible, collapsed, defaultCollapsed = false, onCollapsedChange, handleLabel = "调整面板大小", className }: SplitterProps) {
  const [inner, setInner] = useState(defaultSize);
  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed);
  const current = Math.min(max, Math.max(min, size ?? inner));
  const isCollapsed = Boolean(collapsible) && (collapsed ?? innerCollapsed);
  const rootRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  // Size before the gesture: a pane the drag closed reopens here, not at the limit it was squeezed to.
  const sizeAtDragStart = useRef(current);
  // Last collapse state this gesture asked for, so a slow or refusing controlled parent is asked once per crossing.
  const requestedCollapse = useRef(isCollapsed);
  const horizontal = orientation === "horizontal";

  const [pendingSource, setPendingSource] = useState<keyof typeof DURATION>("toggle");
  const [shownCollapsed, setShownCollapsed] = useState(isCollapsed);
  const [motion, setMotion] = useState<keyof typeof DURATION | null>(null);
  if (shownCollapsed !== isCollapsed) {
    setShownCollapsed(isCollapsed);
    setMotion(pendingSource);
    setPendingSource("toggle");
  }
  useEffect(() => {
    if (!motion) return;
    const timer = setTimeout(() => setMotion(null), MOTION_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [motion, shownCollapsed]);

  function set(next: number) {
    const clamped = Math.round(Math.min(max, Math.max(min, next)) * 10) / 10;
    if (clamped === current) return;
    if (size === undefined) setInner(clamped);
    onSizeChange?.(clamped);
  }

  function setCollapsed(next: boolean, source: keyof typeof DURATION) {
    if (!collapsible || next === isCollapsed) return;
    setPendingSource(source);
    if (collapsed === undefined) setInnerCollapsed(next);
    onCollapsedChange?.(next);
  }

  function fromPointer(event: PointerEvent<HTMLDivElement>) {
    const rect = rootRef.current!.getBoundingClientRect();
    const ratio = horizontal ? (event.clientX - rect.left) / rect.width : (event.clientY - rect.top) / rect.height;
    const next = resolveSplitterDrag({ pointer: ratio * 100, min, max, collapsible, collapsed: requestedCollapse.current });
    if (next.collapsed !== requestedCollapse.current) {
      requestedCollapse.current = next.collapsed;
      setCollapsed(next.collapsed, "drag");
    }
    if (!next.collapsed) set(next.size);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    sizeAtDragStart.current = current;
    requestedCollapse.current = isCollapsed;
    setDragging(true);
  }

  function endDrag() {
    if (!dragging) return;
    setDragging(false);
    setPendingSource("toggle");
    if (isCollapsed && requestedCollapse.current) set(sizeAtDragStart.current);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" && collapsible) {
      event.preventDefault();
      setCollapsed(!isCollapsed, "toggle");
      return;
    }
    const grow = horizontal ? "ArrowRight" : "ArrowDown";
    const shrink = horizontal ? "ArrowLeft" : "ArrowUp";
    const next = event.key === grow ? current + 2 : event.key === shrink ? current - 2 : event.key === "Home" ? min : event.key === "End" ? max : null;
    if (next === null) return;
    event.preventDefault();
    setCollapsed(false, "toggle");
    set(next);
  }

  const position = isCollapsed ? (collapsible === "end" ? 100 : 0) : current;
  const firstStyle: CSSProperties = {
    flexBasis: `${position}%`,
    flexShrink: 1,
    transition: motion ? `flex-basis ${DURATION[motion]} ${EASE}` : undefined,
  };
  // Content leaves before the pane narrows and returns once it has room, so text never reflows mid-motion.
  const paneContentStyle = (pane: "start" | "end"): CSSProperties | undefined => {
    if (collapsible !== pane) return undefined;
    return {
      opacity: isCollapsed ? 0 : 1,
      transition: isCollapsed || !motion ? `opacity ${CONTENT_FADE} ease-out` : `opacity ${CONTENT_FADE} ease-out calc(${DURATION[motion]} - ${CONTENT_FADE})`,
    };
  };

  return (
    <div ref={rootRef} className={cn("flex h-full w-full min-h-0 min-w-0", horizontal ? "flex-row" : "flex-col", dragging && "select-none", className)}>
      <div className="min-h-0 min-w-0 overflow-auto" style={firstStyle} data-collapsed={collapsible === "start" && isCollapsed ? "" : undefined} inert={collapsible === "start" && isCollapsed ? true : undefined} aria-hidden={collapsible === "start" && isCollapsed ? true : undefined}>
        {collapsible === "start" ? <div className="min-h-full" style={paneContentStyle("start")}>{children[0]}</div> : children[0]}
      </div>
      <div
        role="separator"
        tabIndex={0}
        aria-label={handleLabel}
        aria-orientation={horizontal ? "vertical" : "horizontal"}
        aria-valuenow={position}
        aria-valuemin={collapsible === "start" ? 0 : min}
        aria-valuemax={collapsible === "end" ? 100 : max}
        data-dragging={dragging || undefined}
        data-collapsed={isCollapsed || undefined}
        onKeyDown={onKeyDown}
        onPointerDown={startDrag}
        onPointerMove={event => { if (dragging) fromPointer(event); }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onDoubleClick={() => { setCollapsed(false, "toggle"); set(defaultSize); }}
        className={cn(
          "group relative flex shrink-0 items-center justify-center outline-none touch-none",
          horizontal ? "w-3 cursor-col-resize" : "h-3 cursor-row-resize",
        )}
      >
        <span aria-hidden className={cn("bg-fg-grey-200 transition-colors group-hover:bg-fg-blue-300 group-focus-visible:bg-fg-blue group-data-dragging:bg-fg-blue", horizontal ? "h-full w-px" : "h-px w-full")} />
        <span aria-hidden className={cn("absolute rounded-full bg-background outline outline-1 outline-fg-grey-300 group-focus-visible:outline-fg-blue group-data-dragging:outline-fg-blue", horizontal ? "h-8 w-1.5" : "h-1.5 w-8")} />
      </div>
      <div className="min-h-0 min-w-0 flex-1 overflow-auto" data-collapsed={collapsible === "end" && isCollapsed ? "" : undefined} inert={collapsible === "end" && isCollapsed ? true : undefined} aria-hidden={collapsible === "end" && isCollapsed ? true : undefined}>
        {collapsible === "end" ? <div className="min-h-full" style={paneContentStyle("end")}>{children[1]}</div> : children[1]}
      </div>
    </div>
  );
}
