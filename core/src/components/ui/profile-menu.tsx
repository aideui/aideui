"use client";

import { useEffect, useRef, type ReactNode, type ReactElement } from "react";
import { ArrowRightLinear, UserLinear } from "../../icons";
import { Popover } from "./popover";
import { useReducedMotion } from "../../internal/motion";
import type { MotionPreference } from "../../lib/motion";
import { cn } from "../../lib/utils";

export interface ProfileMenuProps {
  name: string;
  email: string;
  trigger?: ReactElement;
  motion?: MotionPreference;
  avatar?: ReactNode;
  items: readonly {
    label: string;
    icon?: ReactNode;
    badge?: string;
    onSelect: () => void;
  }[];
  setup?: {
    completed: number;
    total: number;
    next?: { label: string; onSelect: () => void };
  };
  locale?: "zh" | "en";
  className?: string;
}

export function ProfileMenu({ trigger, motion = "auto", name, email, avatar, items, setup, locale = "zh", className }: ProfileMenuProps) {
  const en = locale === "en";
  const total = setup && Number.isFinite(setup.total) ? Math.floor(setup.total) : 0;
  const done = setup && Number.isFinite(setup.completed) ? Math.min(total, Math.max(0, Math.floor(setup.completed))) : 0;
  const title = en ? "Profile setup" : "完善个人资料";
  const row = "flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-left hover:bg-fg-grey-100 focus-visible:bg-fg-grey-100";
  const menu = <section aria-label={en ? "Profile menu" : "个人菜单"} className={cn("w-full max-w-72 rounded-2xl border border-fg-grey-200 bg-background text-sm text-fg-black shadow-card", className)}>
    <div className="flex items-center gap-3 border-b border-fg-grey-200 p-4">
      <span aria-hidden className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-fg-grey-100 text-fg-blue">{avatar ?? <UserLinear size={20} />}</span>
      <div className="min-w-0 wrap-anywhere">
        <div className="font-semibold">{name}</div>
        <div className="text-xs text-fg-grey-800">{email}</div>
      </div>
    </div>
    <div className="p-2" role="group" aria-label={en ? "Account actions" : "账户操作"}
      onKeyDown={event => {
        const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
        const i = buttons.indexOf(event.target as HTMLButtonElement);
        if (i < 0) return;
        const targets: Record<string, number> = {
          ArrowDown: (i + 1) % buttons.length, ArrowUp: (i + buttons.length - 1) % buttons.length,
          Home: 0, End: buttons.length - 1,
        };
        if (buttons[targets[event.key]]) {
          event.preventDefault();
          buttons[targets[event.key]].focus();
        }
      }}>
      {items.map(item => <button key={item.label} type="button" className={row} onClick={item.onSelect}>
        {item.icon && <span aria-hidden className="shrink-0 text-fg-grey-800">{item.icon}</span>}
        <span className="flex-1 wrap-anywhere">{item.label}</span>
        {item.badge && <span className="rounded-md bg-(--status-red-bg) px-1.5 text-xs text-(--status-red-fg)">{item.badge}</span>}
      </button>)}
    </div>
    {setup && total > 0 && <div className="border-t border-fg-grey-200 p-2 text-xs">
      <div className="flex justify-between gap-2 px-2 py-1"><span>{title}</span><span>{done}/{total}</span></div>
      <div role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} className="mx-2 my-1 h-1.5 overflow-hidden rounded-full bg-fg-grey-200">
        <SetupFill percent={done / total * 100} motion={motion} />
      </div>
      {done < total && setup.next && <button type="button" className={row} onClick={setup.next.onSelect}>
        <span className="text-fg-grey-800">{en ? "Next" : "下一步"}</span>
        <span className="flex-1 wrap-anywhere">{setup.next.label}</span><ArrowRightLinear size={16} />
      </button>}
    </div>}
  </section>;
  return trigger ? <Popover trigger={trigger} align="end" width="288px" className="gap-0 border-0 p-0" motion={motion}
    title={<span className="sr-only">{en ? "Profile menu" : "个人菜单"}</span>}>{menu}</Popover> : menu;
}

function SetupFill({ percent, motion }: { percent: number; motion: MotionPreference }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(motion);
  useEffect(() => {
    const bar = ref.current;
    if (!bar || reduced || !bar.animate || typeof IntersectionObserver === "undefined") return;
    let animation: Animation | undefined;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      animation = bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 480, easing: "ease-out" });
    });
    observer.observe(bar);
    return () => { observer.disconnect(); animation?.cancel(); };
  }, [reduced]);
  return <div ref={ref} className={cn("h-full origin-left rounded-full bg-fg-blue", !reduced && "transition-[width]")}
    style={{ width: percent + "%" }} />;
}
