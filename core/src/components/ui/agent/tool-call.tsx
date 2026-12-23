"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AltArrowDownLinear, CheckCircleLinear, ClockCircleLinear, CloseCircleLinear, CopyLinear, DangerTriangleLinear, RefreshLinear } from "../../../icons";
import { Disclosure, DisclosurePanel, DisclosureTrigger, Spinner } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { Button } from "../button";
import { formatDuration, labelTracking, pick, useElapsed, type AgentLocale } from "./agent-utils";

export type ToolCallStatus = "pending" | "running" | "awaiting-approval" | "success" | "error" | "denied";

export type ToolCallProps = {
  /** Tool name as the model calls it, e.g. "search_orders". */
  name: string;
  /** Human label shown instead of the name, e.g. "查询订单". */
  title?: ReactNode;
  /** Short summary after the label, e.g. the main argument or "12 条结果". */
  summary?: ReactNode;
  status: ToolCallStatus;
  args?: unknown;
  result?: unknown;
  error?: string;
  /** Start time, for the live timer while running. */
  startedAt?: number | Date;
  /** Final duration in milliseconds. */
  duration?: number;
  /** Tool icon in the card header. In rows it replaces the success check. */
  icon?: ReactNode;
  /** Custom body shown when the row opens, instead of the argument and result blocks. */
  details?: ReactNode;
  /** Shown on errors. */
  onRetry?: () => void;
  /** Why the agent wants to run this; shown while awaiting approval. */
  approvalReason?: ReactNode;
  /** A decision has been sent. Keep its arguments visible while waiting for the host. */
  approvalBusy?: boolean;
  onApprove?: () => void;
  onDeny?: () => void;
  defaultOpen?: boolean;
  /** Open by itself when the call fails, so the error shows. */
  openOnError?: boolean;
  /** row: one line, as listed inside a ToolCallGroup; card: on its own with an outline. */
  variant?: "card" | "row";
  locale?: AgentLocale;
  motion?: MotionPreference;
  size?: "md" | "sm";
  className?: string;
};

const isIdentifier = (name: string) => /^[\w.:/-]+$/.test(name);
const pretty = (value: unknown) => (typeof value === "string" ? (() => { try { return JSON.stringify(JSON.parse(value), null, 2); } catch { return value; } })() : JSON.stringify(value, null, 2) ?? String(value));

function highlighted(value: string) {
  if (!/^[\s]*[\[{]/.test(value)) return value;
  return value.split(/("(?:[^"\\]|\\.)*"\s*:?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g).map((token, index) =>
    index % 2 ? <span key={index} className={token.endsWith(":") ? "font-medium text-fg-black" : token.startsWith('"') ? "text-fg-grey-700" : "font-semibold text-fg-black"}>{token}</span> : token);
}

function CopyValue({ value, label, locale }: { value: string; label: string; locale: AgentLocale }) {
  const [copied, setCopied] = useState<string>();
  const [failed, setFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      setFailed(false);
      setCopied(value);
    } catch {
      setFailed(true);
      setCopied(undefined);
    }
    timer.current = setTimeout(() => { setFailed(false); setCopied(undefined); }, 1400);
  };
  const feedback = failed ? pick(locale, "复制失败", "Copy failed") : copied === value ? pick(locale, "已复制", "Copied") : undefined;
  const caption = feedback ?? pick(locale, `复制${label}`, `Copy ${label}`);
  return <button type="button" aria-label={caption} title={caption} onClick={() => void copy()}
    className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md bg-background text-foreground/55 shadow-xs ring-1 ring-inset ring-foreground/10 hover:bg-fg-grey-100 hover:text-foreground focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[160ms]">
    <span className="sr-only" role="status">{feedback}</span>
    {failed ? <DangerTriangleLinear size={16} className="text-fg-red" /> : copied === value ? <CheckCircleLinear size={16} className="text-fg-black" /> : <CopyLinear size={16} />}
  </button>;
}

function Payload({ label, value, locale, tone }: { label: string; value: string; locale: AgentLocale; tone?: "error" }) {
  const [expanded, setExpanded] = useState(false);
  const lines = value.split("\n");
  const long = lines.length > 8 || value.length > 800;
  const visible = long && !expanded ? lines.slice(0, 8).join("\n").slice(0, 800) + "…" : value;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 text-xs leading-[18px] font-medium text-foreground/60">
        <span className={locale === "zh" ? labelTracking(label) : "tracking-[.06em] uppercase"}>{label}</span>
        <CopyValue value={value} label={label} locale={locale} />
      </div>
      <pre className={cn("overflow-auto rounded-lg px-3 py-2.5 font-mono text-xs leading-5 motion-safe:transition-[max-height] motion-safe:duration-[420ms]",
        expanded ? "max-h-96" : "max-h-[220px]", long && !expanded && "min-h-[220px]", tone === "error" ? "bg-fg-red-50 text-fg-red" : "bg-foreground/[.025] text-foreground/60 dark:bg-foreground/[.04]")}>
        <code>{tone === "error" ? visible : highlighted(visible)}</code>
      </pre>
      {long && <button type="button" aria-expanded={expanded} className="-ml-1 cursor-pointer self-start rounded-md px-1 py-0.5 text-xs leading-4 text-foreground/65 hover:bg-fg-grey-100 hover:text-foreground focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[160ms]" onClick={() => setExpanded(!expanded)}>
        {expanded ? pick(locale, "收起", "Show less") : pick(locale, "显示全部", "Show all")}
      </button>}
    </div>
  );
}

const panelMotion = "data-[motion=auto]:[transition:height_380ms_cubic-bezier(.22,1,.36,1),opacity_240ms_ease]!";
const arrowMotion = "motion-safe:transition-transform motion-safe:duration-[360ms] motion-safe:ease-[cubic-bezier(.22,1,.36,1)]";

function CallStatus({ status, motion, children }: { status: string; motion: MotionPreference; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion(motion);
  useEffect(() => {
    const node = ref.current;
    if (!node?.animate || reduced) return;
    const easing = "cubic-bezier(.22,1,.36,1)";
    const enter = node.animate([{ opacity: 0, transform: "translateY(3px)", filter: "blur(2px)" },
      { opacity: 1, transform: "none", filter: "none" }], { duration: 360, easing });
    const mark = node.querySelector("[data-success]");
    const pop = mark?.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "none" }], { duration: 460, easing });
    const draw = mark?.querySelector("path")?.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
      { duration: 360, delay: 160, easing, fill: "backwards" });
    return () => { enter.cancel(); pop?.cancel(); draw?.cancel(); };
  }, [status, reduced]);
  return <span ref={ref} className="inline-flex min-w-0 items-center gap-1.5">{children}</span>;
}

function StatusIcon({ status, icon, card = false, motion }: { status: ToolCallStatus; icon?: ReactNode; card?: boolean; motion?: MotionPreference }) {
  if (card && status === "success") return <svg data-success viewBox="0 0 16 16" aria-hidden className="size-3.5 shrink-0">
    <circle cx="8" cy="8" r="7" className="fill-foreground" />
    <path d="M5 8l2.1 2.1L11 6" pathLength="1" strokeDasharray="1" fill="none" className="stroke-background" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
  if (status === "running") return <span className="flex size-4 shrink-0 items-center justify-center"><Spinner size={13} className={motion === "none" ? "animate-none!" : "motion-reduce:animate-none! [animation-duration:800ms]!"} /></span>;
  if (status === "pending" || status === "awaiting-approval") return <ClockCircleLinear size={16} color={status === "pending" ? "var(--fg-grey-500)" : "var(--fg-yellow-700)"} className="shrink-0" />;
  if (status === "error") return <DangerTriangleLinear size={16} color="var(--fg-red)" className="shrink-0" />;
  if (status === "denied") return <CloseCircleLinear size={16} color="var(--fg-grey-500)" className="shrink-0" />;
  return icon ? <span className="flex size-4 shrink-0 items-center justify-center">{icon}</span> : <CheckCircleLinear size={16} color="var(--fg-green-500)" className="shrink-0" />;
}

/**
 * One tool call as one line, in ToolChips' style: status, name, argument chip and a live timer. It
 * opens to the arguments and the result (or the error with a retry); a call that needs approval asks
 * in a card with allow and deny.
 */
export function ToolCall({ name, title, summary, status, args, result, error, startedAt, duration, icon, details, onRetry, approvalReason, approvalBusy = false, onApprove, onDeny, defaultOpen = false, openOnError = true, variant = "card", locale = "zh", motion = "auto", size = "md", className }: ToolCallProps) {
  const running = status === "running" || status === "pending";
  const elapsed = useElapsed(startedAt, running);
  const [toggled, setToggled] = useState<{ status: ToolCallStatus; open: boolean }>();
  // Errors open themselves so the message is visible, until the reader folds it.
  const open = toggled?.status === status ? toggled.open : defaultOpen || (openOnError && status === "error");
  const asking = status === "awaiting-approval";
  const time = duration ?? elapsed;
  const hasBody = details !== undefined || args !== undefined || result !== undefined || Boolean(error);
  const label = title ?? name;
  const card = variant === "card";
  const statusText = {
    running: pick(locale, "执行中", "Running"), pending: pick(locale, "等待", "Queued"), success: pick(locale, "已完成", "Finished"),
    error: pick(locale, "失败", "Failed"), denied: pick(locale, "已拒绝", "Denied"), "awaiting-approval": pick(locale, "待确认", "Needs approval"),
  }[status];
  const trailing = status === "error" ? pick(locale, "失败", "Failed")
    : status === "denied" ? pick(locale, "已拒绝", "Denied")
      : status === "pending" ? pick(locale, "等待", "Queued")
        : time !== undefined ? (card && !running && time < 1000 ? Math.round(time) + pick(locale, " 毫秒", "ms") : formatDuration(time, locale)) : undefined;

  if (asking) {
    const named = typeof label === "string" ? label : name;
    const fields = args && typeof args === "object" && !Array.isArray(args) ? Object.entries(args) : [];
    const decision = cn("inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-2 rounded-[10px] px-3 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed",
      locale === "zh" && "tracking-[0.04em]", motion !== "none" && "motion-safe:transition-[background-color,opacity,scale] motion-safe:duration-[160ms] motion-safe:enabled:active:scale-[.97]");
    const keycap = "hidden h-5 min-w-5 items-center justify-center rounded-md bg-current/10 px-[5px] font-sans text-[11px] leading-none font-normal tracking-normal @[340px]:inline-flex";
    return (
      <section data-status={status} data-motion={motion} data-state={approvalBusy ? "working" : "pending"}
        aria-label={pick(locale, `允许执行「${named}」吗？`, `Allow ${named}?`)}
        aria-busy={approvalBusy || undefined}
        tabIndex={onApprove || onDeny ? 0 : undefined}
        className={cn("forge-surface-card @container w-full min-w-0 rounded-2xl bg-background text-[13px] leading-[1.45] text-foreground shadow-xs outline outline-1 outline-foreground/[.08] focus-visible:outline-2 focus-visible:outline-foreground",
          size === "sm" ? "p-3" : "p-4", className)}
        onKeyDown={event => {
          if (approvalBusy || event.defaultPrevented || event.repeat || event.nativeEvent.isComposing || event.shiftKey || event.altKey) return;
          if (event.target !== event.currentTarget && !(event.target as HTMLElement).closest("[data-tool-decision]")) return;
          if (event.key === "Escape" && !event.ctrlKey && !event.metaKey && onDeny) { event.preventDefault(); event.stopPropagation(); onDeny(); }
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && onApprove) {
            event.preventDefault();
            event.stopPropagation();
            onApprove();
          }
        }}>
        <header className="flex items-start gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-background text-foreground/80 shadow-xs ring-1 ring-inset ring-foreground/10">
            {icon ?? <ClockCircleLinear size={17} aria-hidden />}
          </span>
          <div className="min-w-0 flex-1 pt-px wrap-anywhere">
            <h3 dir="auto" className={cn("text-sm leading-5 font-medium", labelTracking(label))}>{label}</h3>
            {approvalReason && <div dir="auto" className="mt-px text-[13px] leading-[18px] text-foreground/60">{approvalReason}</div>}
          </div>
          <span className={cn("mt-px inline-flex min-h-[22px] max-w-[40%] items-center gap-1.5 rounded-md bg-foreground/[.06] px-[7px] text-xs leading-[18px] font-medium text-foreground/80", locale === "zh" && "tracking-[0.04em]")}>
            <i aria-hidden className="size-1.5 shrink-0 rounded-full bg-current" />
            {approvalBusy ? pick(locale,"处理中","Working") : statusText}
          </span>
        </header>
        {(args !== undefined || summary != null) && <div className="mt-3.5 flex min-w-0 flex-col gap-3 border-t border-foreground/[.08] pt-3.5">
          {summary != null && <div className="text-foreground/65 wrap-anywhere">{summary}</div>}
          {fields.length ? <dl className="grid grid-cols-[fit-content(36%)_minmax(0,1fr)] gap-x-4 gap-y-1.5 pt-0.5 wrap-anywhere">
            {fields.map(([key, value]) => <div key={key} className="contents">
              <dt className={cn("text-foreground/60",labelTracking(key))}>{key}</dt>
              <dd dir="auto" className="whitespace-pre-wrap tabular-nums">{typeof value === "string" ? value : pretty(value)}</dd>
            </div>)}
          </dl> : args !== undefined && <pre className="overflow-x-auto rounded-md bg-foreground/[.04] p-2 font-mono">{pretty(args)}</pre>}
        </div>}
        <footer className="mt-4 flex flex-wrap items-center justify-end gap-1 border-t border-foreground/[.08] pt-3.5">
          {onDeny && <button type="button" data-tool-decision="" disabled={approvalBusy} aria-keyshortcuts="Escape" className={cn(decision, "pr-2 hover:bg-foreground/[.05] disabled:opacity-50")} onClick={onDeny}>
            {pick(locale, "拒绝", "Deny")}<kbd aria-hidden className={cn(keycap,"text-foreground/60")}>Esc</kbd>
          </button>}
          {onApprove && <button type="button" data-tool-decision="" disabled={approvalBusy} aria-keyshortcuts="Meta+Enter Control+Enter" className={cn(decision, "bg-foreground pr-2 text-background hover:bg-foreground/90")} onClick={onApprove}>
            {approvalBusy ? <><span aria-hidden className={cn("size-3.5 rounded-full border-2 border-current/25 border-t-current", motion !== "none" && "motion-safe:animate-[spin_800ms_linear_infinite]")} />{pick(locale,"处理中…","Working…")}</>
              : <>{pick(locale, "允许", "Allow")}<kbd aria-hidden className={keycap}>⌘ ↵</kbd></>}
          </button>}
          {!onApprove && !onDeny && <p role="status" className="text-foreground/60">{pick(locale, "等待确认", "Waiting for approval")}</p>}
        </footer>
      </section>
    );
  }

  return (
    <Disclosure data-status={status} open={open && hasBody} onOpenChange={next => setToggled({ status, open: next })} disabled={!hasBody}
      className={cn("flex min-w-0 flex-col", card && "@container rounded-[10px] bg-background shadow-xs ring-1 ring-inset ring-foreground/10", className)}>
      {card && <span role="status" className="sr-only">{name} · {statusText}</span>}
      <DisclosureTrigger
        className={cn("flex w-full min-w-0 items-center rounded-lg text-left text-sm focus-visible:outline-2 focus-visible:-outline-offset-2",
          hasBody && "cursor-pointer hover:bg-fg-grey-50", card ? "min-h-11 gap-2.5 rounded-[10px] px-3.5 text-[13px] leading-5 aria-expanded:rounded-b-none @max-[340px]:gap-1.5 @max-[340px]:px-2" : "min-h-8 gap-2 px-1.5",
          !card && size === "sm" && "-ml-1.5 min-h-7", motion !== "none" && "motion-safe:transition-colors motion-safe:duration-[160ms]")}
      >
        {card && icon ? <span aria-hidden className="shrink-0 text-fg-grey-700">{icon}</span> : <StatusIcon status={status} icon={icon} card={card} motion={motion} />}
        <span className={cn("flex min-w-0 flex-1 items-center gap-2", card && "@max-[340px]:flex-col @max-[340px]:items-start @max-[340px]:gap-0.5 @max-[340px]:py-2")}>
          <span title={name} className={cn("max-w-full truncate font-medium text-fg-black", card && "shrink-0", labelTracking(label), !title && isIdentifier(name) && "font-mono text-xs")}>{label}</span>
          {summary && <span dir="auto" className={cn("min-w-0 flex-1 truncate text-[13px] text-fg-grey-700", card && "@max-[340px]:max-w-full @max-[340px]:flex-none @max-[340px]:text-xs @max-[340px]:leading-[18px]")} title={typeof summary === "string" ? summary : undefined}>{summary}</span>}
        </span>
        {card ? <span className="inline-flex shrink-0 text-xs leading-4 tabular-nums">
          <CallStatus status={status} motion={motion}>
            {icon && <StatusIcon status={status} card motion={motion} />}
            {trailing && <span className={status === "error" ? "text-fg-red" : "text-foreground/55"}>{trailing}</span>}
          </CallStatus>
        </span> : trailing && <span className={cn("shrink-0 text-xs tabular-nums", status === "error" ? "text-fg-red" : "text-fg-grey-700")}>{trailing}</span>}
        {hasBody && <AltArrowDownLinear size={12} className={cn("shrink-0 text-fg-grey-700", motion !== "none" && arrowMotion, open && "rotate-180")} />}
      </DisclosureTrigger>
      <DisclosurePanel motion={motion} className={card ? panelMotion : undefined}>
        <div className={cn("flex min-w-0 flex-col", card ? "gap-3.5 border-t border-foreground/10 px-3.5 pt-3 pb-3.5" : "mt-1 ml-[22px] gap-2 border-l border-fg-grey-200 pb-1 pl-3")}>
          {card && error && <div className="flex flex-wrap items-center gap-2 rounded-lg bg-fg-red/10 p-2 text-[13px] leading-5 text-fg-red">
            <span className="flex min-w-24 flex-1 items-start gap-2 whitespace-pre-wrap wrap-anywhere">
              <DangerTriangleLinear size={16} className="mt-0.5 shrink-0" />{error}
            </span>
            <CopyValue value={error} label={pick(locale, "错误", "Error")} locale={locale} />
            {status === "error" && onRetry && <Button size="sm" variant="secondary" color="grey" iconLeft={<RefreshLinear size={14} />} onClick={onRetry} motion={motion}>{pick(locale, "重试", "Retry")}</Button>}
          </div>}
          {details}
          {args !== undefined && <Payload label={pick(locale, "参数", "Arguments")} value={pretty(args)} locale={locale} />}
          {result !== undefined && <Payload label={pick(locale, "结果", "Result")} value={pretty(result)} locale={locale} />}
          {result === undefined && running && <p className={cn("text-xs leading-[18px] text-fg-grey-700", motion !== "none" && "forge-text-shimmer [animation-duration:1800ms]!")}>{pick(locale, "等待结果…", "Waiting for result…")}</p>}
          {!card && error && <Payload label={pick(locale, "错误", "Error")} value={error} locale={locale} tone="error" />}
          {(!card || !error) && status === "error" && onRetry && <Button size="sm" variant="tertiary" color="grey" iconLeft={<RefreshLinear size={14} />} onClick={onRetry} className="self-start">{pick(locale, "重试", "Retry")}</Button>}
        </div>
      </DisclosurePanel>
    </Disclosure>
  );
}

export type ToolCallGroupProps = {
  children: ReactNode;
  /** e.g. "调用了 3 次工具"; defaults from `count`. */
  label?: ReactNode;
  count?: number;
  status?: "idle" | "running" | "success" | "error" | "cancelled";
  /** Space outlined ToolCall cards apart, or keep plain rows together. */
  variant?: "rows" | "cards";
  /** Replaces the status word after the label, e.g. "执行失败". */
  statusLabel?: ReactNode;
  /** Uncontrolled default; the group opens itself unless everything succeeded. */
  defaultOpen?: boolean;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

/** Several tool calls of one turn behind one line, so the answer is not buried under them. */
export function ToolCallGroup({ children, label, count, variant = "rows", status = "success", statusLabel, defaultOpen, locale = "zh", motion = "auto", className }: ToolCallGroupProps) {
  // A toggle holds until the status changes; then the group follows the status again.
  const [toggled, setToggled] = useState<{ status: string; open: boolean }>();
  const cards = variant === "cards";
  const open = toggled && (toggled.status === status || (cards && status === "success")) ? toggled.open : defaultOpen ?? status !== "success";
  const text = label ?? (count !== undefined ? pick(locale, `调用了 ${count} 次工具`, `Called ${count} tools`) : pick(locale, "工具调用", "Tool calls"));
  const state = statusLabel ?? (status === "running" ? pick(locale, "正在执行", "Running") : status === "error" ? pick(locale, "有失败", "Failed") : status === "cancelled" ? pick(locale, "已停止", "Stopped") : undefined);
  return (
    <Disclosure data-tool-group={status} open={open} onOpenChange={next => setToggled({ status, open: next })}
      className={cn("flex min-w-0 flex-col text-[13px]", !cards && "gap-1", className)}>
      <DisclosureTrigger className={cn("flex w-fit max-w-full cursor-pointer items-center gap-1.5 rounded-lg py-1 text-left text-fg-black hover:bg-fg-grey-50 focus-visible:outline-2",
        cards ? "-ml-1.5 min-h-8 pr-2.5 pl-1.5" : "-ml-1.5 px-1.5", motion !== "none" && "motion-safe:transition-colors motion-safe:duration-[160ms]")}>
        {cards ? <CallStatus status={status} motion={motion}>{text}
          {state && <span role="status" className={cn("shrink-0 tabular-nums", status === "error" ? "text-fg-red" : "text-foreground/55")}>{state}</span>}
        </CallStatus> : <>{text}
          {state && <span role="status" className={cn("shrink-0 tabular-nums", status === "error" ? "text-fg-red" : "text-fg-grey-700")}>{state}</span>}
        </>}
        <AltArrowDownLinear size={12} className={cn("shrink-0 text-fg-grey-700", motion !== "none" && arrowMotion, open && "rotate-180")} />
      </DisclosureTrigger>
      <DisclosurePanel motion={motion} className={cards ? panelMotion : undefined}>
        <div className={cn("flex min-w-0 flex-col", cards && "gap-2 pt-1.5 pb-0.5")}>{children}</div>
      </DisclosurePanel>
    </Disclosure>
  );
}
