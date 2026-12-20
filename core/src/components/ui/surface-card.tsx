"use client";
import { type ReactNode, type HTMLAttributes } from "react";
import { cn } from "../../lib/utils";
import { useReducedMotion } from "../../internal/motion";
import type { MotionPreference } from "../../lib/motion";

export type SurfaceCardPadding = "none" | "sm" | "md" | "lg";

const paddingClasses: Record<SurfaceCardPadding, string> = {
  none: "p-0",
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
};

export function SurfaceCard({
  activation,
  title,
  subtitle,
  action,
  children,
  footer,
  padding = "md",
  className,
  headerClassName,
  contentClassName,
  footerClassName,
  effect, motion = "auto", ...props
}: {
  /** Whole-card action. Set selected for a toggle, omit for a one-off action. */
  activation?: { label: string; onPress: () => void; selected?: boolean };
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  padding?: SurfaceCardPadding;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
  footerClassName?: string;
  effect?: "tilt" | "layered";
  motion?: MotionPreference;
} & Omit<HTMLAttributes<HTMLElement>, "title">) {
  const hasHeader = title || subtitle || action;
  const reduced = useReducedMotion(motion);

  return (
    <section
      {...props}
      data-effect={effect}
      data-motion={motion}
      onPointerMove={(event) => {
        props.onPointerMove?.(event);
        if (!effect || reduced || event.pointerType === "touch") return;
        const rect = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - rect.left) / Math.max(1, rect.width) - .5;
        const y = (event.clientY - rect.top) / Math.max(1, rect.height) - .5;
        event.currentTarget.style.setProperty("--forge-tilt-x", `${-y * 8}deg`);
        event.currentTarget.style.setProperty("--forge-tilt-y", `${x * 8}deg`);
        event.currentTarget.style.setProperty("--forge-pointer-x", `${(x + .5) * 100}%`);
        event.currentTarget.style.setProperty("--forge-pointer-y", `${(y + .5) * 100}%`);
      }}
      onPointerLeave={(event) => {
        props.onPointerLeave?.(event);
        event.currentTarget.style.setProperty("--forge-tilt-x", "0deg");
        event.currentTarget.style.setProperty("--forge-tilt-y", "0deg");
      }}
      className={cn(
        "forge-surface-card rounded-card outline outline-1 outline-offset-[-1px] outline-fg-grey-200",
        activation?.selected ? "bg-fg-grey-100" : "bg-background",
        activation && "relative isolate [&_a]:relative [&_a]:z-10 [&_button:not([data-card-trigger])]:relative [&_button:not([data-card-trigger])]:z-10",
        className
      )}
    >
      {activation && <button type="button" data-card-trigger="" aria-label={activation.label}
        aria-pressed={activation.selected} onClick={activation.onPress}
        className="absolute inset-0 rounded-card focus-visible:outline-2 focus-visible:outline-fg-blue" />}
      {hasHeader && (
        <div
          className={cn(
            "flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-fg-grey-200 px-5 py-4",
            headerClassName
          )}
        >
          <div className="flex-[1_1_10rem] min-w-0 wrap-anywhere">
            {title && (
              <h2 className="text-sm font-semibold leading-5 tracking-fg text-fg-black">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-1 text-xs font-normal leading-4.5 tracking-fg text-fg-grey-700">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="ml-auto shrink-0 max-w-full">{action}</div>}
        </div>
      )}

      <div className={cn(paddingClasses[padding], contentClassName)}>
        {children}
      </div>

      {footer && (
        <div className={cn("border-t border-fg-grey-200 px-5 py-4", footerClassName)}>
          {footer}
        </div>
      )}
    </section>
  );
}
