"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { CloseCircleLinear } from "../../icons";
import type { MotionPreference } from "../../lib/motion";
import { cn } from "../../lib/utils";

export type StackNotice = {
  id: string;
  title: string;
  description: ReactNode;
  badge?: ReactNode;
  action?: ReactNode;
};

export interface NotificationStackProps {
  /** The first item is the current notification. */
  items: readonly StackNotice[];
  onDismiss: (id: string) => void;
  empty?: ReactNode;
  locale?: "zh" | "en";
  motion?: MotionPreference;
  className?: string;
}

export function NotificationStack({ items, onDismiss, empty, locale = "zh", motion = "auto", className }: NotificationStackProps) {
  const first = items[0];
  const close = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLElement>(null);
  const leaving = useRef<HTMLElement | null>(null);
  const dismissed = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (dismissed.current === null || dismissed.current === first?.id) return;
    const previous = leaving.current;
    leaving.current = null;
    dismissed.current = null;
    if (previous && root.current && !previous.isConnected) {
      // Animate a visual snapshot without delaying the controlled update or moving focus twice.
      const ghost = previous.cloneNode(true) as HTMLElement;
      ghost.inert = true;
      ghost.setAttribute("aria-hidden", "true");
      ghost.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"));
      ghost.classList.remove("forge-notice-front");
      ghost.classList.add("forge-notice-exit");
      root.current.appendChild(ghost);
      const remove = () => ghost.remove();
      ghost.addEventListener("animationend", remove, { once: true });
      window.setTimeout(remove, 400);
    }
    (close.current ?? root.current)?.focus({ preventScroll: true });
  }, [first?.id]);
  return <div ref={root} tabIndex={-1} role="region" aria-label={locale === "en" ? "Notifications" : "通知"}
    className={cn("relative isolate w-full text-sm text-fg-black", className)}>
    {items.slice(1, 3).map((notice, i) =>
      <div key={notice.id} aria-hidden className={cn("pointer-events-none absolute top-0 -z-10 rounded-2xl border border-fg-grey-200 bg-background shadow-sm",
        i ? "inset-x-4 bottom-0 -z-20" : items.length > 2 ? "inset-x-2 bottom-2.5" : "inset-x-2 bottom-0", motion === "auto" && "motion-safe:transition-all")} />)}
    <div aria-live="polite" aria-atomic="true" style={{ paddingBottom: Math.min(2, Math.max(0, items.length - 1)) * 10 }}>
      {first ? <article ref={front} key={first.id} className={cn("rounded-2xl border border-fg-grey-200 bg-background p-5 shadow-sm", motion === "auto" && "forge-notice-front")}>
        <div className="mb-2 flex items-center justify-between gap-2 text-xs text-fg-grey-800">
          <span>{first.badge}</span>
          <span className="ml-auto">{locale === "en" ? items.length + " left" : "剩余 " + items.length + " 条"}</span>
          <button ref={close} type="button" className="cursor-pointer rounded-full p-1 hover:bg-fg-grey-100" aria-label={(locale === "en" ? "Dismiss " : "关闭 ") + first.title}
            onClick={() => {
              leaving.current = motion === "auto" && window.matchMedia?.("(prefers-reduced-motion: no-preference)").matches ? front.current : null;
              dismissed.current = first.id;
              onDismiss(first.id);
            }}>
            <CloseCircleLinear size={18} />
          </button>
        </div>
        <h3 className="text-base font-semibold wrap-anywhere">{first.title}</h3>
        <div className="mt-1 leading-5 text-fg-grey-800 wrap-anywhere">{first.description}</div>
        {first.action && <div className="mt-4">{first.action}</div>}
      </article> : empty}
    </div>
  </div>;
}
