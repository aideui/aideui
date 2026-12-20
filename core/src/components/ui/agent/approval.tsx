"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircleLinear, ClockCircleLinear, CloseCircleLinear } from "../../../icons";
import { AgentCard, CardActions, FieldChanges, SoftBadge, accentButton, fieldInput, softAccentButton, type AgentTone } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { Button } from "../button";
import { pick, type AgentLocale } from "./agent-utils";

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

const RISK: Record<ApprovalRisk, { zh: string; en: string; tone: AgentTone }> = {
  low: { zh: "低风险", en: "Low risk", tone: "green" },
  medium: { zh: "需留意", en: "Review", tone: "yellow" },
  high: { zh: "高风险", en: "High risk", tone: "red" },
};

const SCOPE_LABEL: Record<ApprovalScope, { zh: string; en: string }> = {
  once: { zh: "允许一次", en: "Allow once" },
  session: { zh: "本次对话都允许", en: "Allow for this chat" },
  always: { zh: "总是允许", en: "Always allow" },
};

/**
 * The agent asks before it acts, in a SurfaceCard: what changes, how risky it is, approve or deny,
 * optionally with standing permission and a lapse timer. Resolved, it shows the outcome.
 */
export function Approval({ title, description, requester, risk, fields = [], preview, scopes, state = "pending", result, onEdit, onApprove, onDeny, askDenyReason = false, expiresIn, onExpire, approveLabel, denyLabel, locale = "zh", size = "md", className }: ApprovalProps) {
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
  if (outcome === "approved" || outcome === "denied" || outcome === "expired") {
    const word = outcome === "approved" ? pick(locale, "已允许", "Approved") : outcome === "denied" ? pick(locale, "已拒绝", "Denied") : pick(locale, "已过期", "Expired");
    return (
      <AgentCard size={size} className={cn("forge-fade-up", className)} data-state={outcome}>
        <div role="status" className="flex items-start gap-2 text-sm">
          {outcome === "approved" ? <CheckCircleLinear size={18} color="var(--fg-green-500)" className="shrink-0" /> : outcome === "denied" ? <CloseCircleLinear size={18} color="var(--fg-grey-500)" className="shrink-0" /> : <ClockCircleLinear size={18} color="var(--fg-grey-500)" className="shrink-0" />}
          <span className="flex min-w-0 flex-col gap-0.5">
            <span><span className={cn("font-medium", outcome === "approved" ? "text-fg-green-500" : "text-fg-grey-700")}>{word}</span><span className="text-fg-grey-500"> · </span><span className="text-fg-black">{title}</span></span>
            {result && <span className="text-xs text-fg-grey-700">{result}</span>}
          </span>
        </div>
      </AgentCard>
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
  return (
    <AgentCard
      size={size}
      tone={risk === "high" ? "danger" : undefined}
      className={className}
      role="group"
      aria-label={typeof title === "string" ? title : pick(locale, "需要确认", "Approval needed")}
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
      title={title}
      subtitle={requester ? <>{requester} {pick(locale, "请求执行", "is asking")}</> : undefined}
      action={risk && <SoftBadge tone={RISK[risk].tone}>{pick(locale, RISK[risk].zh, RISK[risk].en)}</SoftBadge>}
      footer={(onApprove || onDeny || onEdit) && (denying ? (
        <form className="flex flex-col gap-2" onSubmit={event => { event.preventDefault(); onDeny?.(reason.trim() || undefined); }}>
          <input autoFocus value={reason} onChange={event => setReason(event.target.value)} placeholder={pick(locale, "告诉它为什么不行（可选）", "Tell it why (optional)")} aria-label={pick(locale, "拒绝原因", "Reason")} className={fieldInput} />
          <CardActions>
            <Button size="sm" variant="tertiary" color="grey" onClick={() => setDenying(false)}>{pick(locale, "返回", "Back")}</Button>
            <Button size="sm" color="red" type="submit">{denyLabel ?? pick(locale, "确认拒绝", "Deny")}</Button>
          </CardActions>
        </form>
      ) : (
        <CardActions aside={timer}>
          {onEdit && <Button size="sm" variant="tertiary" color="grey" disabled={!pending} onClick={onEdit}>{pick(locale, "编辑", "Edit")}</Button>}
          {onDeny && <Button size="sm" variant="tertiary" color="grey" disabled={state === "working"} onClick={deny}>{denyLabel ?? pick(locale, "拒绝", "Deny")}</Button>}
          {onApprove && [...offered].reverse().map((scope, index, list) => {
            const primary = index === list.length - 1;
            const text = primary && approveLabel ? approveLabel : offered.length === 1 ? approveLabel ?? pick(locale, "允许", "Allow") : pick(locale, SCOPE_LABEL[scope].zh, SCOPE_LABEL[scope].en);
            return primary
              ? <button key={scope} type="button" className={accentButton} disabled={state === "working"} onClick={() => onApprove(scope)}>{state === "working" ? pick(locale, "处理中…", "Working…") : text}</button>
              : <button key={scope} type="button" className={softAccentButton} disabled={state === "working"} onClick={() => onApprove(scope)}>{text}</button>;
          })}
        </CardActions>
      ))}
    >
      {(description || fields.length > 0 || preview) && (
        <div className="flex flex-col gap-3">
          {description && <div className="text-sm leading-6 text-fg-grey-700">{description}</div>}
          {fields.length > 0 && <FieldChanges fields={fields} empty={pick(locale, "空", "empty")} />}
          {preview}
        </div>
      )}
    </AgentCard>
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

