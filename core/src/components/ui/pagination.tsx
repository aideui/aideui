"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { motion as animated } from "motion/react";
import { cn } from "../../lib/utils";
import type { MotionPreference } from "../../lib/motion";
import { useMovingIndicator, useReducedMotion } from "../../internal/motion";
import { getForwardPageWindow, normalizeCurrentPage, normalizeTotalPages, pagingLabels } from "../../internal/table-state";
import { AltArrowLeftLinear, AltArrowRightLinear } from "../../icons";
import { PageDot, type PageDotColor } from "./page-dot";

// ============================================================
// Pagination - 分页器
// 复合组件：prev/next + PageDot 数字 + ellipsis
// color: purple, blue, black（继承自 PageDot）
// Figma pattern: active 起头向后展开 5 个页码窗口，左右按需 ellipsis，不强制 first/last
// ============================================================

export type PaginationColor = PageDotColor;

const activeColors = { purple: "bg-fg-violet", blue: "bg-fg-blue", black: "bg-fg-black" } as const;

function pageWindow(total: number, page: number, count: number, boundaries: boolean) {
  if (!boundaries) return getForwardPageWindow(total, page, count);
  if (!total) return [];
  if (count === 1) return [page];
  const start = Math.max(1, Math.min(page - Math.floor(count / 2), total - count + 1));
  const end = Math.min(total, start + count - 1);
  const result: (number | "...")[] = [];
  if (start > 1) result.push(1);
  if (start > 2) result.push(start === 3 ? 2 : "...");
  for (let offset = 0; offset <= end - start; offset++) result.push(start + offset);
  if (end < total - 1) result.push(end === total - 2 ? total - 1 : "...");
  if (end < total) result.push(total);
  return result;
}

export function Pagination({
  totalPages: rawTotalPages,
  currentPage: rawCurrentPage,
  onPageChange,
  boundaries = false,
  color = "blue",
  className,
  locale = "zh",
  motion = "auto",
}: {
  totalPages: number;
  currentPage: number;
  onPageChange?: (page: number) => void;
  /** Keep first and last pages when space allows. */
  boundaries?: boolean;
  color?: PaginationColor;
  className?: string;
  /** 无障碍标签的语言，默认中文。 */
  locale?: "zh" | "en";
  /** auto 跟随系统的减弱动效设置。 */
  motion?: MotionPreference;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(5);
  const reduced = useReducedMotion(motion);
  const totalPages = normalizeTotalPages(rawTotalPages);
  const currentPage = normalizeCurrentPage(rawCurrentPage, totalPages);
  const pages = pageWindow(totalPages, currentPage, visible, boundaries);
  const indicator = useMovingIndicator(root, "[aria-current='page']", `${totalPages}:${currentPage}:${visible}:${boundaries}`);
  const text = pagingLabels(locale);
  const activeIndex = pages.indexOf(currentPage);
  const pendingFocus = useRef<number | null>(null);
  function navigate(page: number) {
    pendingFocus.current = page === currentPage ? null : page;
    onPageChange?.(page);
  }
  useLayoutEffect(() => {
    if (pendingFocus.current === currentPage && root.current?.contains(document.activeElement)) {
      root.current.querySelector<HTMLButtonElement>("[aria-current=page]")?.focus({ preventScroll: true });
    }
    pendingFocus.current = null;
  }, [currentPage]);
  const canGoPrevious = Boolean(onPageChange) && currentPage > 1;
  const canGoNext = Boolean(onPageChange) && currentPage < totalPages;

  useLayoutEffect(() => {
    const parent = root.current?.parentElement;
    if (!parent) return;
    function fit() {
      if (!parent) return;
      const style = window.getComputedStyle(parent);
      const available = parent.clientWidth - (Number.parseFloat(style.paddingLeft) || 0) - (Number.parseFloat(style.paddingRight) || 0);
      if (available <= 0) return;
      let count = 5;
      // Keep PageDot's 40px hit area and 8px spacing. Observe the parent so
      // changing the number of pages cannot trigger a resize feedback loop.
      while (count > 1) {
        const slots = pageWindow(totalPages, currentPage, count, boundaries).length + 2;
        if (slots * 40 + (slots - 1) * 8 <= available) break;
        count--;
      }
      setVisible(previous => previous === count ? previous : count);
    }
    fit();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
    observer?.observe(parent);
    window.addEventListener("resize", fit);
    return () => { observer?.disconnect(); window.removeEventListener("resize", fit); };
  }, [totalPages, currentPage, boundaries]);

  return (
    <div ref={root} role="navigation" aria-label={text.navigation} data-motion={reduced ? "none" : motion}
      className={cn("relative isolate tabular-nums flex w-full min-w-0 max-w-full items-center gap-2 overflow-x-auto", className)}>
      <span ref={indicator} aria-hidden className={cn("forge-moving-indicator rounded-full", activeColors[color])}
        style={{
          // A deterministic server fallback keeps the active page visible before hydration.
          // The shared observer then measures the actual button, including custom layout.
          "--forge-indicator-x": `${(activeIndex + 1) * 48}px`,
          "--forge-indicator-y": "0px",
          "--forge-indicator-width": "40px",
          "--forge-indicator-height": "40px",
          visibility: activeIndex < 0 ? "hidden" : "visible",
          transition: reduced ? "none" : "translate 420ms cubic-bezier(.22, 1, .36, 1)",
        } as CSSProperties} />
      <animated.button
        type="button"
        aria-label={text.previousPage}
        onClick={() => { if (canGoPrevious) navigate(currentPage - 1); }}
        disabled={!canGoPrevious}
        whileTap={reduced || !canGoPrevious ? undefined : { scale: .94 }}
        className="relative shrink-0 p-2.5 rounded-full outline outline-1 outline-offset-[-1px] outline-fg-grey-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed text-fg-grey-700"
      >
        <AltArrowLeftLinear size={20} />
      </animated.button>

      {pages.map((page, i) =>
        page === "..." ? (
          <PageDot key={`ellipsis-${i}`} color={color} className="relative shrink-0">
            ...
          </PageDot>
        ) : (
          <animated.button
            key={page}
            type="button"
            aria-current={page === currentPage ? "page" : undefined}
            aria-label={text.page(page)}
            onClick={() => navigate(page)}
            disabled={!onPageChange}
            whileTap={reduced || !onPageChange ? undefined : { scale: .94 }}
            className={cn("relative z-[1] w-10 h-10 p-2 rounded-full shrink-0 inline-flex items-center justify-center text-sm font-medium cursor-pointer disabled:cursor-default",
              page === currentPage ? "text-white" : "outline outline-1 outline-offset-[-1px] outline-fg-grey-200 text-fg-grey-700")}
          >
            {page}
          </animated.button>
        )
      )}

      <animated.button
        type="button"
        aria-label={text.nextPage}
        onClick={() => { if (canGoNext) navigate(currentPage + 1); }}
        disabled={!canGoNext}
        whileTap={reduced || !canGoNext ? undefined : { scale: .94 }}
        className="relative shrink-0 p-2.5 rounded-full outline outline-1 outline-offset-[-1px] outline-fg-grey-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed text-fg-grey-700"
      >
        <AltArrowRightLinear size={20} />
      </animated.button>
    </div>
  );
}
