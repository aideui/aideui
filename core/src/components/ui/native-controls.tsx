"use client";

import type { ComponentProps, ReactNode } from "react";
import { useInheritedDisabled } from "../../internal/disabled-scope";
import { cn } from "../../lib/utils";

// For custom layouts that need browser events, FormData and native option children.
const focus = "focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed";

export function NativeInput({ disabled, className, ...props }: ComponentProps<"input">) {
  const inactive = useInheritedDisabled(disabled);
  return <input {...props} disabled={inactive} className={cn(focus, className)} />;
}

export function NativeSelect({ disabled, className, ...props }: ComponentProps<"select">) {
  const inactive = useInheritedDisabled(disabled);
  return <select {...props} disabled={inactive} className={cn(focus, className)} />;
}

export function NativeTextArea({ disabled, className, ...props }: ComponentProps<"textarea">) {
  const inactive = useInheritedDisabled(disabled);
  return <textarea {...props} disabled={inactive} className={cn(focus, className)} />;
}

/** Keep the caller's scroll container and column geometry. */
export function NativeTable({ caption, children, ...props }: ComponentProps<"table"> & { caption?: ReactNode }) {
  return (
    <table {...props}>
      {caption != null && <caption className="sr-only">{caption}</caption>}
      {children}
    </table>
  );
}
