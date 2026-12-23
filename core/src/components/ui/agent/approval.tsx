"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ShieldCheckBold, PenLinear, ClockCircleLinear, CloseCircleLinear } from "../../../icons";
import { fieldInput } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ApprovalRisk = "low" | "medium" | "high";
export type ApprovalScope = "once" | "session" | "always";
export type ApprovalState = "pending" | "working" | "approved" | "denied" | "expired";
export type ApprovalField = { label: string; before?: string; after: string };

export type ApprovalProps = {
  /** What will happen, e.g. "把张三的角色改为管理员". */
  title: ReactNode;
  /** Why the agent wants it, or what else it affects. */
  description?: ReactNode;
  /** Who asks, e.g. the agent's name. */
  requester?: ReactNode;
  risk?: ApprovalRisk;
  /** Identifies the operation or tool being authorized. */
  icon?: ReactNode;
  /** Optional permission control. The caller owns its value and the offered scopes. */
  permission?: ReactNode;
  /** Field changes, shown as before → after. */
  fields?: ApprovalField[];
  /** Any preview: a diff, a draft, a record. */
  preview?: ReactNode;
  /**
   * Offer standing permission, e.g. ["once", "session", "always"]. Without it there is one approve
   * button and `onApprove` receives "once".
   */
  scopes?: ApprovalScope[];
  state?: ApprovalState;
  /** Shown once approved, e.g. the saved record from the receipt. */
  result?: ReactNode;
  /** Open the host editor before a decision. */
  onEdit?: () => void;
  onApprove?: (scope: ApprovalScope) => void;
  onDeny?: (reason?: string) => void;
  /** Lets the user say why when denying; the reason goes back to the agent. */
  askDenyReason?: boolean;
  /** Seconds until the request lapses; pauses while the pointer is on the card. */
  expiresIn?: number;
  onExpire?: () => void;
  approveLabel?: string;
  denyLabel?: string;
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};

const RISK: Record<ApprovalRisk, { zh: string; en: string; color: string }> = {
  low: { zh: "低风险", en: "Low risk", color: "bg-fg-green-50 text-fg-green-800" },
  medium: { zh: "中风险", en: "Medium risk", color: "bg-fg-yellow/15 text-fg-yellow-800 dark:text-fg-yellow-400" },
  high: { zh: "高风险", en: "High risk", color: "bg-fg-red-50 text-fg-red-700" },
};

const SCOPE_LABEL: Record<ApprovalScope, { zh: string; en: string }> = {
  once: { zh: "允许一次", en: "Allow once" },
  session: { zh: "本次对话都允许", en: "Allow for this chat" },
  always: { zh: "总是允许", en: "Always allow" },
};

/**
 * The agent asks before it acts: what changes, how risky it is, approve or deny,
 * optionally with standing permission and a lapse timer. Resolved, it shows the outcome.
 */
export function Approval({ title, description, requester, risk, icon, permission, fields = [], preview, scopes, state = "pending", result, onEdit, onApprove, onDeny, askDenyReason = false, expiresIn, onExpire, approveLabel, denyLabel, locale = "zh", size = "md", className }: ApprovalProps) {
  const id = useId();
  const pending = state === "pending";
  const duration = pending && expiresIn !== undefined ? (Number.isFinite(expiresIn) ? Math.max(0, Math.ceil(expiresIn)) : 0) : undefined;
  const [countdown, setCountdown] = useState({ duration, left: duration });
  const [paused, setPaused] = useState(false);
  const [denying, setDenying] = useState(false);
  const [reason, setReason] = useState("");
  const notified = useRef(false);
  const remaining = useRef(0);
  useEffect(() => {
    remaining.current = (duration ?? 0) * 1000;
  }, [duration]);
  if (countdown.duration !== duration) setCountdown({ duration, left: duration });
  const left = countdown.left;
  const expired = pending && left === 0;
  if (!pending || expired) {
    if (paused) setPaused(false);
    if (denying) setDenying(false);
    if (reason) setReason("");
  }

  useEffect(() => {
    if (!expired) {
      notified.current = false;
      return;
    }
    if (notified.current) return;
    notified.current = true;
    onExpire?.();
  }, [expired, onExpire]);

  useEffect(() => {
    if (!pending || paused || duration === undefined || duration <= 0) return;
    // Background tabs may skip ticks. Keep the remaining fraction across pauses.
    const deadline = Date.now() + remaining.current;
    let timer: ReturnType<typeof setTimeout>;
    // Schedule expiry directly. Chained display updates can be throttled separately.
    const expiry = remaining.current <= 2_147_483_647 ? setTimeout(() => {
      clearTimeout(timer);
      setCountdown({ duration, left: 0 });
    }, remaining.current) : undefined;
    function tick() {
      const ms = Math.max(0, deadline - Date.now());
      const seconds = Math.ceil(ms / 1000);
      setCountdown(prev => prev.left === seconds ? prev : { duration, left: seconds });
      if (ms > 0) timer = setTimeout(tick, ms - (seconds - 1) * 1000);
    }
    tick();
    return () => {
      clearTimeout(expiry);
      clearTimeout(timer);
      remaining.current = Math.max(0, deadline - Date.now());
    };
  }, [pending, paused, duration]);

  const outcome = expired ? "expired" : state;
  const resolved = outcome === "approved" || outcome === "denied" || outcome === "expired";
  const reduced = useReducedMotion();
  const card = useRef<HTMLElement>(null);
  const hadFocus = useRef(false);
  const previous = useRef<{ height: number; resolved: boolean } | null>(null);
  const transitions = useRef<Animation[]>([]);
  useLayoutEffect(() => () => transitions.current.forEach(animation => animation.cancel()), []);
  // Replace the controls immediately. Animate only the shell and the incoming receipt.
  useLayoutEffect(() => {
    const el = card.current;
    if (!el) return;
    const before = previous.current;
    if (!before || before.resolved === resolved) {
      if (!resolved || !before) previous.current = { height: el.offsetHeight, resolved };
      return;
    }
    transitions.current.forEach(animation => animation.cancel());
    const height = el.offsetHeight;
    previous.current = { height, resolved };
    if (hadFocus.current && (document.activeElement === document.body || el.contains(document.activeElement))) {
      el.focus({ preventScroll: true });
    }
    hadFocus.current = false;
    if (reduced || !el.animate) return;
    const easing = "cubic-bezier(.22,1,.36,1)";
    const play = (target: Element | null, frames: Keyframe[], duration: number, delay = 0) => {
      if (target) transitions.current.push(target.animate(frames, { duration, delay, easing, fill: "backwards" }));
    };
    transitions.current = [];
    if (before.height && height) play(el, [{ height: before.height + "px" }, { height: height + "px" }], 520);
    play(resolved ? el.firstElementChild : el,
      [{ opacity: 0, transform: "translateY(4px)", filter: "blur(2px)" }, { opacity: 1, transform: "none", filter: "none" }], 420, resolved ? 120 : 80);
    if (resolved) {
      const mark = el.querySelector("[data-approval-mark]");
      play(mark, [{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "none" }], 460, 140);
      play(mark?.querySelector("path[pathLength]") ?? null, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 420, 300);
    }
  });
  const surface = cn("forge-surface-card @container mx-auto w-full max-w-[420px] min-w-0 rounded-2xl bg-background text-[13px] leading-[1.45] text-fg-black shadow-xs outline outline-1 focus-visible:outline-2 focus-visible:outline-foreground",
    !resolved && risk === "high" ? "outline-fg-red-200" : "outline-foreground/[.08]", className);
  if (resolved) {
    const word = outcome === "approved" ? pick(locale, "已允许", "Approved") : outcome === "denied" ? pick(locale, "已拒绝", "Denied") : pick(locale, "已过期", "Expired");
    return (
      <section ref={card} data-ask-ai-response="compact" className={surface} data-state={outcome} tabIndex={-1} aria-labelledby={id}>
        <div role="status" className="flex min-h-12 items-center gap-2.5 px-3.5 py-3">
          <span data-approval-mark="" aria-hidden className={cn("grid size-[22px] shrink-0 place-items-center rounded-full",
            outcome === "approved" ? "bg-fg-green-500/10 text-fg-green-700 dark:text-fg-green-400" : "bg-foreground/[.06] text-foreground/60")}>
            {outcome === "approved" ? <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="m4 8 3 3 5-6" pathLength="1" strokeDasharray="1" />
            </svg> : outcome === "denied" ? <CloseCircleLinear size={16} /> : <ClockCircleLinear size={16} />}
          </span>
          <span id={id} dir="auto" title={typeof title === "string" ? title : undefined}
            className={cn("min-w-0 flex-1 text-[13.5px] font-medium wrap-anywhere", labelTracking(title))}>{title}</span>
          <span className="max-w-[58%] text-right text-foreground/70 wrap-anywhere">{word}{result && <span className="text-foreground/55"> · {result}</span>}</span>
        </div>
      </section>
    );
  }

  const offered = scopes?.length ? scopes : (["once"] as ApprovalScope[]);
  const approveOnce = pending && onApprove && offered.includes("once");
  const deny = () => askDenyReason ? setDenying(true) : onDeny?.();
  const shortcuts = pending && !denying ? [
    approveOnce && "Meta+Enter Control+Enter",
    onDeny && "Escape",
  ].filter(Boolean).join(" ") : "";
  const timer = left !== undefined && pending ? (paused ? pick(locale, "已暂停计时", "Timer paused") : pick(locale, `${left} 秒后过期`, `Expires in ${left}s`)) : undefined;
  const action = cn("inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-2 rounded-[10px] px-3 font-medium hover:bg-foreground/[.05] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
    !reduced && "transition-[background-color,transform] duration-[160ms] ease-[cubic-bezier(.22,1,.36,1)] enabled:active:scale-[.97]");
  const keycap = "hidden h-5 min-w-5 items-center justify-center rounded-md bg-current/10 px-[5px] text-[11px] font-normal tracking-normal after:content-[attr(data-key)] @[360px]:inline-flex";
  return (
    <section
      ref={card}
      className={cn(surface, size === "sm" ? "p-3" : "p-4")}
      data-ask-ai-response="compact"
      role="group"
      aria-labelledby={id}
      aria-describedby={description ? id + "-desc" : undefined}
      aria-busy={state === "working" || undefined}
      onFocusCapture={() => { hadFocus.current = true; }}
      onBlurCapture={event => { if (event.relatedTarget && (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget))) hadFocus.current = false; }}
      data-state={state}
      tabIndex={shortcuts ? 0 : denying ? -1 : undefined}
      aria-keyshortcuts={shortcuts || undefined}
      onKeyDown={event => {
        if (!pending || event.defaultPrevented || event.repeat || event.nativeEvent.isComposing || event.altKey || event.shiftKey) return;
        if (denying && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          setDenying(false);
          event.currentTarget.focus();
          return;
        }
        // Do not take shortcuts from editors, nested controls or other approval cards.
        if (event.target !== event.currentTarget || denying) return;
        if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && approveOnce) {
          event.preventDefault();
          event.stopPropagation();
          onApprove("once");
        } else if (event.key === "Escape" && !event.metaKey && !event.ctrlKey && onDeny) {
          event.preventDefault();
          event.stopPropagation();
          deny();
        }
      }}
      onPointerEnter={() => { if (pending) setPaused(true); }}
      onPointerLeave={() => setPaused(false)}
    >
      <header className="flex items-start gap-3">
        <span aria-hidden="true" className={cn("grid size-8 shrink-0 place-items-center rounded-[9px] bg-background text-foreground/80 shadow-xs ring-1 ring-inset ring-foreground/10", risk === "high" && "text-fg-red")}>
          {icon ?? <ShieldCheckBold size={17} />}
        </span>
        <div className="min-w-0 flex-1 space-y-0.5 wrap-anywhere">
          <h3 id={id} dir="auto" className={cn("text-sm leading-5 font-medium", labelTracking(title))}>{title}</h3>
          {requester && <div dir="auto" className="text-xs leading-[18px] text-foreground/65">{requester}</div>}
          {description && <div id={id + "-desc"} dir="auto" className="text-xs leading-[18px] text-foreground/65">{description}</div>}
        </div>
        {(risk || timer) && <div className="flex max-w-[40%] flex-col items-end">
          {risk && <span className={cn("inline-flex min-h-[22px] items-center gap-1.5 rounded-md px-[7px] text-xs leading-[18px] font-medium", RISK[risk].color, locale === "zh" && "tracking-[.04em]")}>
            <i aria-hidden className="size-1.5 shrink-0 rounded-full bg-current" />{pick(locale, RISK[risk].zh, RISK[risk].en)}
          </span>}
          {timer && <div role="timer" className="text-right text-xs leading-[18px] text-foreground/55 tabular-nums">{timer}</div>}
        </div>}
      </header>
      {(preview || fields.length > 0) && (
        <div className="mt-3.5 flex min-w-0 flex-col gap-3 border-t border-foreground/[.08] pt-3.5">
          {preview}
          {fields.length > 0 && <dl className="grid grid-cols-[fit-content(36%)_minmax(0,1fr)] gap-x-4 gap-y-1.5 pt-0.5 wrap-anywhere">
            {fields.map((field, index) => (
              <div key={index} className="contents">
                <dt className={cn("text-foreground/55", labelTracking(field.label))}>{field.label}</dt>
                <dd>{field.before !== undefined && field.before !== field.after && <><del className="text-fg-grey-700">{field.before || pick(locale, "空", "empty")}</del> → </>}{field.after || pick(locale, "空", "empty")}</dd>
              </div>
            ))}
          </dl>}
        </div>
      )}
      {(onApprove || onDeny || onEdit || permission) && (
        <footer className="mt-4 border-t border-foreground/[.08] pt-3.5">
          {denying ? (
            <form className="flex flex-col gap-2.5" onSubmit={event => { event.preventDefault(); onDeny?.(reason.trim() || undefined); }}>
              <input autoFocus value={reason} onChange={e => setReason(e.target.value)} placeholder={pick(locale, "拒绝原因（选填）", "Reason (optional)")} aria-label={pick(locale, "拒绝原因", "Reason")} className={fieldInput} />
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" className={action} onClick={() => { setDenying(false); card.current?.focus(); }}>{pick(locale, "返回", "Back")}</button>
                <button type="submit" className={cn(action, "bg-fg-red text-white hover:bg-fg-red-600")}>{denyLabel ?? pick(locale, "确认拒绝", "Deny")}</button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              {permission && <div className="min-w-0 text-foreground/65">{permission}</div>}
              <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-1">
                {onEdit && <button type="button" className={cn(action, "size-[34px] px-0 text-foreground/65")} aria-label={pick(locale, "编辑", "Edit")} title={pick(locale, "编辑", "Edit")} disabled={!pending} onClick={onEdit}><PenLinear size={15} /><span className="sr-only">{pick(locale, "编辑", "Edit")}</span></button>}
                {onDeny && <button type="button" className={cn(action, "px-2", locale === "zh" && "tracking-[.04em]")} disabled={!pending} onClick={deny}>{denyLabel ?? pick(locale, "拒绝", "Deny")}{pending && <kbd aria-hidden="true" className={keycap} data-key="Esc" />}</button>}
                {onApprove && [...offered].reverse().map((scope, index, list) => {
                  const primary = index === list.length - 1;
                  const text = primary && approveLabel ? approveLabel : offered.length === 1 ? approveLabel ?? pick(locale, "允许", "Allow") : pick(locale, SCOPE_LABEL[scope].zh, SCOPE_LABEL[scope].en);
                  return <button key={scope} type="button" className={cn(action, labelTracking(text), primary ? "bg-foreground text-background hover:bg-foreground/90" : "bg-foreground/[.06] text-foreground hover:bg-foreground/10")}
                    disabled={!pending} onClick={() => onApprove(scope)}>
                    {state === "working" && primary ? <><span aria-hidden className={cn("size-3.5 rounded-full border-2 border-current/25 border-t-current", !reduced && "animate-[spin_800ms_linear_infinite]")} />{pick(locale, "处理中…", "Working…")}</> : text}
                    {scope === "once" && approveOnce && <kbd aria-hidden="true" className={keycap} data-key="⌘↵" />}
                  </button>;
                })}
              </div>
            </div>
          )}
        </footer>
      )}
    </section>
  );
}

/* ───────────────── ConfirmCard (AideUI Agent harness proposals) ───────────────── */

export type ConfirmField = ApprovalField;

export type ConfirmCardProps = {
  title: string;
  fields?: ConfirmField[];
  body?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  state?: "pending" | "working" | "done" | "cancelled";
  /** Shown once done, e.g. the saved record from the receipt. */
  result?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  locale?: AgentLocale;
};

/** A proposed change waiting for the user's confirmation. A shorthand for `Approval`. */
export function ConfirmCard({ title, fields = [], body, confirmLabel, cancelLabel, state = "pending", result, onConfirm, onCancel, locale = "zh" }: ConfirmCardProps) {
  if (state === "cancelled") {
    return <p data-state="cancelled" role="status" className="flex items-center gap-2 text-sm tracking-fg text-fg-grey-700"><CloseCircleLinear size={16} color="var(--fg-grey-500)" />{pick(locale, "已取消", "Cancelled")} · {title}</p>;
  }
  return (
    <Approval
      size="sm"
      locale={locale}
      title={title}
      description={body}
      fields={fields}
      state={state === "done" ? "approved" : state}
      result={result}
      approveLabel={confirmLabel ?? pick(locale, "确认", "Confirm")}
      denyLabel={cancelLabel ?? pick(locale, "取消", "Cancel")}
      onApprove={onConfirm && (() => onConfirm())}
      onDeny={onCancel && (() => onCancel())}
    />
  );
}

