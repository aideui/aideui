"use client";

import { PreviewCard } from "@base-ui/react/preview-card";
import type { ReactElement, ReactNode } from "react";
import type { MotionPreference } from "../../lib/motion";
import { floatingSurfaceClass } from "../../internal/floating";
import { cn } from "../../lib/utils";

export interface HoverCardProps {
  /** A focusable link that forwards its ref and DOM props. */
  trigger: ReactElement;
  children: ReactNode;
  delay?: number;
  closeDelay?: number;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  onOpenChange?: (open: boolean) => void;
  className?: string;
  motion?: MotionPreference;
}

/** The trigger should still lead to the full detail on touch devices. */
export function HoverCard({ trigger, children, delay = 350, closeDelay = 200, side = "bottom", align = "center", onOpenChange, className, motion = "auto" }: HoverCardProps) {
  return <PreviewCard.Root onOpenChange={onOpenChange}>
    <PreviewCard.Trigger render={trigger} delay={delay} closeDelay={closeDelay} />
    <PreviewCard.Portal>
      <PreviewCard.Positioner side={side} align={align} sideOffset={8} collisionPadding={8} className="z-50">
        <PreviewCard.Popup data-motion={motion} className={cn(
          floatingSurfaceClass,
          "forge-popup max-h-(--available-height) w-72 max-w-[min(var(--available-width),calc(100vw-16px))] overflow-auto p-4 text-sm text-fg-black",
          className,
        )}>
          {children}
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>;
}
