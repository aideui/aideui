import { cn } from "../../../lib/utils";

/** Small pixel identicon shared by the run log and timeline. */
export function AgentMark({ className }: { className?: string }) {
  return <svg viewBox="0 0 12 12" aria-hidden="true" className={cn("inline-block size-3 shrink-0 align-[-1px] fill-current", className)}>
    <path d="M0 0h3v3H0zM5 0h2v3H5zM9 0h3v3H9zM4 4h4v4H4zM0 9h3v3H0zM9 9h3v3H9z" />
  </svg>;
}
