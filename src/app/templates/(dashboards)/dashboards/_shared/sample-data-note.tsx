import { cn } from "@aideui/core";

export function SampleDataNote({ className }: { className?: string }) {
  return (
    <span
      data-testid="sample-data-note"
      className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full bg-fg-grey-100 px-2.5 py-1 text-xs text-fg-grey-500", className)}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-fg-grey-400" />
      Sample data
    </span>
  );
}
