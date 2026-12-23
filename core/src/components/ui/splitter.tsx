"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "../../internal/motion";
import { cn } from "../../lib/utils";

export interface SplitterProps {
  /** Exactly two panes: list and detail, editor and preview. */
  children: [ReactNode, ReactNode];
  orientation?: "horizontal" | "vertical";
  /** First pane size in percent. */
  size?: number;
  defaultSize?: number;
  /** Arrow key increment in percentage points. Defaults to 2. */
  keyboardStep?: number;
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
/** The same curve as `--forge-motion-feedback-ease`, for motion drawn frame by frame during a drag. */
const EASE_POINTS = [0.2, 0.8, 0.2, 1] as const;
/** Key and prop toggles run a third longer than the layout duration; a drag's own motion runs at it. */
const TOGGLE_DURATION = "calc(var(--forge-motion-layout-duration, 200ms) * 1.3)";
const CONTENT_FADE = "var(--forge-motion-exit-duration, 120ms)";
/** Share of the pointer's travel past a threshold the pane shows: enough to feel, not enough to read as a resize. */
const RESISTANCE = 0.3;

/**
 * Where the divider goes for a pointer at `pointer` percent. `size` is the size to keep, `shown` the
 * position to draw. Inside the limits both follow the pointer. Past the collapsible pane's minimum it
 * gives way only a little; past half of that minimum the pane collapses. Collapsed, pulling back shows
 * a sliver that grows with the pull, and at the minimum it reopens, so jitter around one threshold
 * never flickers.
 */
export function resolveSplitterDrag({ pointer, min, max, collapsible, collapsed }: { pointer: number; min: number; max: number; collapsible?: "start" | "end"; collapsed: boolean }) {
  const clamped = Math.min(max, Math.max(min, pointer));
  if (!collapsible) return { size: clamped, collapsed: false, shown: clamped };
  const paneMin = collapsible === "end" ? 100 - max : min;
  const paneSize = collapsible === "end" ? 100 - pointer : pointer;
  const position = (pane: number) => (collapsible === "end" ? 100 - pane : pane);
  if (paneSize >= paneMin) return { size: clamped, collapsed: false, shown: clamped };
  if (paneSize < paneMin / 2) return { size: clamped, collapsed: true, shown: position(0) };
  const shownPane = collapsed ? (paneSize - paneMin / 2) * RESISTANCE : paneMin - (paneMin - paneSize) * RESISTANCE;
  return { size: clamped, collapsed, shown: position(shownPane) };
}

/** A cubic-bezier easing at linear progress `t`. */
export function cubicBezierAt(t: number, [x1, y1, x2, y2]: readonly [number, number, number, number]) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const curve = (a: number, b: number, u: number) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
  let u = t;
  for (let step = 0; step < 6; step++) {
    const slope = 3 * x1 * (1 - u) ** 2 + 6 * (x2 - x1) * u * (1 - u) + 3 * (1 - x2) * u * u;
    if (slope < 1e-6) break;
    u = Math.min(1, Math.max(0, u - (curve(x1, x2, u) - t) / slope));
  }
  return curve(y1, y2, u);
}

function layoutDurationMs(element: Element) {
  const value = getComputedStyle(element).getPropertyValue("--forge-motion-layout-duration").trim();
  const parsed = parseFloat(value);
  if (!Number.isFinite(parsed)) return 200;
  return value.endsWith("ms") ? parsed : parsed * 1000;
}

interface DragGesture {
  pointerId: number;
  sizeAtStart: number;
  collapsed: boolean;
  target: number;
  shown: number;
  tween: { from: number; start: number } | null;
  frame: number;
  durationMs: number;
  released: boolean;
}

/** Two panes with a draggable divider. Arrow keys resize by 2% by default, Home/End jump to the limits, Enter collapses the collapsible pane. */
export function Splitter({ children, orientation = "horizontal", size, defaultSize = 50, keyboardStep = 2, onSizeChange, min = 15, max = 85, collapsible, collapsed, defaultCollapsed = false, onCollapsedChange, handleLabel = "调整面板大小", className }: SplitterProps) {
  const startId = useId();
  const reduced = useReducedMotion();
  const [inner, setInner] = useState(defaultSize);
  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed);
  const current = Math.min(max, Math.max(min, size ?? inner));
  const isCollapsed = Boolean(collapsible) && (collapsed ?? innerCollapsed);
  const rootRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  // Where a drag draws the divider; null outside a drag. Following is immediate, and every open,
  // close and settle is a short tween from wherever the divider is, landing exactly on the pointer.
  const [livePosition, setLivePosition] = useState<number | null>(null);
  const gesture = useRef<DragGesture | null>(null);
  const horizontal = orientation === "horizontal";
  useEffect(() => () => { if (gesture.current) cancelAnimationFrame(gesture.current.frame); }, []);

  function set(next: number) {
    const clamped = Math.round(Math.min(max, Math.max(min, next)) * 10) / 10;
    if (clamped === current) return;
    if (size === undefined) setInner(clamped);
    onSizeChange?.(clamped);
  }

  function setCollapsed(next: boolean) {
    if (!collapsible || next === isCollapsed) return;
    if (collapsed === undefined) setInnerCollapsed(next);
    onCollapsedChange?.(next);
  }

  function tick(time: number) {
    const drag = gesture.current;
    if (!drag?.tween) return;
    const elapsed = time - drag.tween.start;
    drag.shown = drag.tween.from + (drag.target - drag.tween.from) * cubicBezierAt(elapsed / drag.durationMs, EASE_POINTS);
    setLivePosition(drag.shown);
    if (elapsed < drag.durationMs) {
      drag.frame = requestAnimationFrame(tick);
      return;
    }
    drag.tween = null;
    drag.frame = 0;
    if (drag.released) finishDrag();
  }

  function animate(drag: DragGesture) {
    if (reduced) {
      if (drag.released) finishDrag();
      return;
    }
    drag.tween = { from: drag.shown, start: performance.now() };
    if (!drag.frame) drag.frame = requestAnimationFrame(tick);
  }

  function finishDrag() {
    const drag = gesture.current;
    if (!drag) return;
    cancelAnimationFrame(drag.frame);
    gesture.current = null;
    setLivePosition(null);
  }

  function fromPointer(event: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current;
    if (!drag || drag.released || event.pointerId !== drag.pointerId) return;
    const rect = rootRef.current!.getBoundingClientRect();
    const ratio = horizontal ? (event.clientX - rect.left) / rect.width : (event.clientY - rect.top) / rect.height;
    const next = resolveSplitterDrag({ pointer: ratio * 100, min, max, collapsible, collapsed: drag.collapsed });
    if (next.collapsed !== drag.collapsed) {
      drag.collapsed = next.collapsed;
      setCollapsed(next.collapsed);
      animate(drag);
    }
    if (!next.collapsed) set(next.size);
    drag.target = next.shown;
    if (!drag.tween) {
      drag.shown = drag.target;
      setLivePosition(drag.shown);
    }
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button > 0 || (gesture.current && !gesture.current.released)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    if (gesture.current) cancelAnimationFrame(gesture.current.frame);
    const position = isCollapsed ? (collapsible === "end" ? 100 : 0) : current;
    gesture.current = { pointerId: event.pointerId, sizeAtStart: current, collapsed: isCollapsed, target: position, shown: position, tween: null, frame: 0, durationMs: layoutDurationMs(event.currentTarget), released: false };
    setLivePosition(position);
    setDragging(true);
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current;
    if (!drag || drag.released || event.pointerId !== drag.pointerId) return;
    drag.released = true;
    setDragging(false);
    // A pane the drag closed reopens later at its pre-drag size, not at the limit it was squeezed to.
    if (drag.collapsed) set(drag.sizeAtStart);
    // Whatever the resistance showed settles onto what is kept.
    drag.target = drag.collapsed ? (collapsible === "end" ? 100 : 0) : current;
    if (drag.shown === drag.target && !drag.tween) finishDrag();
    else animate(drag);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" && collapsible) {
      event.preventDefault();
      setCollapsed(!isCollapsed);
      return;
    }
    const grow = horizontal ? "ArrowRight" : "ArrowDown";
    const shrink = horizontal ? "ArrowLeft" : "ArrowUp";
    const step = Number.isFinite(keyboardStep) && keyboardStep >= 0.1 ? keyboardStep : 2;
    const next = event.key === grow ? current + step : event.key === shrink ? current - step : event.key === "Home" ? min : event.key === "End" ? max : null;
    if (next === null) return;
    event.preventDefault();
    setCollapsed(false);
    set(next);
  }

  const position = isCollapsed ? (collapsible === "end" ? 100 : 0) : current;
  const firstStyle: CSSProperties = {
    flexBasis: `${livePosition ?? position}%`,
    flexShrink: 1,
    transition: !reduced && livePosition === null && collapsible ? `flex-basis ${TOGGLE_DURATION} ${EASE}` : undefined,
  };
  // Content leaves before the pane narrows and returns once it has room, so text never reflows mid-motion.
  const paneContentStyle = (pane: "start" | "end"): CSSProperties | undefined => {
    if (collapsible !== pane) return undefined;
    return {
      opacity: isCollapsed ? 0 : 1,
      transition: reduced ? undefined : isCollapsed ? `opacity ${CONTENT_FADE} ease-out` : `opacity ${CONTENT_FADE} ease-out ${livePosition === null ? `calc(${TOGGLE_DURATION} - ${CONTENT_FADE})` : "60ms"}`,
    };
  };

  return (
    <div ref={rootRef} className={cn("flex h-full w-full min-h-0 min-w-0", horizontal ? "flex-row" : "flex-col", dragging && "select-none", className)}>
      <div id={startId} className="min-h-0 min-w-0 overflow-auto" style={firstStyle} data-collapsed={collapsible === "start" && isCollapsed ? "" : undefined} inert={collapsible === "start" && isCollapsed ? true : undefined} aria-hidden={collapsible === "start" && isCollapsed ? true : undefined}>
        {collapsible === "start" ? <div className="min-h-full" style={paneContentStyle("start")}>{children[0]}</div> : children[0]}
      </div>
      <div
        role="separator"
        tabIndex={0}
        aria-label={handleLabel}
        aria-controls={startId}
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
        onDoubleClick={() => { setCollapsed(false); set(defaultSize); }}
        className={cn(
          "group relative z-[1] flex shrink-0 touch-none items-center justify-center outline-none before:absolute before:inset-0",
          horizontal ? "w-px cursor-col-resize before:-inset-x-1.5" : "h-px cursor-row-resize before:-inset-y-1.5",
        )}
      >
        <span aria-hidden className={cn("shrink-0 bg-fg-grey-200 motion-safe:transition-colors group-hover:bg-fg-grey-500 group-focus-visible:bg-foreground group-data-dragging:bg-foreground", horizontal ? "h-full w-px" : "h-px w-full")} />
        <span aria-hidden className={cn("absolute rounded-sm bg-background ring-1 ring-inset ring-fg-grey-300 group-hover:ring-fg-grey-500 group-focus-visible:ring-foreground group-data-dragging:ring-foreground", horizontal ? "h-6 w-1.5" : "h-1.5 w-6")} />
      </div>
      <div className="min-h-0 min-w-0 flex-1 overflow-auto" data-collapsed={collapsible === "end" && isCollapsed ? "" : undefined} inert={collapsible === "end" && isCollapsed ? true : undefined} aria-hidden={collapsible === "end" && isCollapsed ? true : undefined}>
        {collapsible === "end" ? <div className="min-h-full" style={paneContentStyle("end")}>{children[1]}</div> : children[1]}
      </div>
    </div>
  );
}
