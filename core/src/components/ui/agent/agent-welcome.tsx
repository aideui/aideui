"use client";

import type { ReactNode } from "react";
import { WidgetLinear } from "../../../icons";
import { cn } from "../../../lib/utils";

export type AgentWelcomeProps = {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  /** An optional primary action in the greeting, such as opening a new chat. */
  action?: ReactNode;
  /** Anything under the greeting, e.g. recent conversations. Starter tasks belong in ChatInputBar's quickActions. */
  footer?: ReactNode;
  size?: "md" | "sm";
  className?: string;
};

/** The empty conversation: who the agent is and what it does. Pair it with ChatInputBar quick-action cards. */
export function AgentWelcome({ title, description, icon, action, footer, size = "md", className }: AgentWelcomeProps) {
  const small = size === "sm";
  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-3 text-[13px] leading-5 [overflow-wrap:anywhere]", className)}>
      <div className={cn("flex min-w-0 flex-col items-center justify-center text-center",
        small ? "min-h-[132px] px-3 py-2" : "rounded-xl bg-foreground/[0.02] px-6 pt-12 pb-[52px] ring-1 ring-inset ring-foreground/[0.04]")}>
        <span className="mb-4 grid size-[42px] shrink-0 place-items-center rounded-[11px] bg-foreground/[0.04] text-foreground/45">
          {icon ?? <WidgetLinear aria-hidden size={18} />}
        </span>
        <h2 className="max-w-full text-balance font-medium text-foreground">{title}</h2>
        {description && <p className="mt-1 max-w-full text-balance text-foreground/60">{description}</p>}
        {action && <div className="mt-[18px] flex max-w-full flex-wrap items-center justify-center gap-2">{action}</div>}
      </div>
      {footer}
    </div>
  );
}
