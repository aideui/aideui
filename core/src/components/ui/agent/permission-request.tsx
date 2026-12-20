"use client";

import { useEffect, useState } from "react";
import { AgentCard, CardActions, accentButton, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type PermissionDuration = "once" | "hour" | "always";
export type PermissionOutcome = { state: "pending" | "denied" | "revoked" | "expired" }
  | { state: "allowed"; duration: "once" | "always" }
  | { state: "allowed"; duration: "hour"; expiresAt: number };
export type PermissionRequestProps = {
  requester: string;
  action: string;
  reason: string;
  effect: string;
  /** The host owns the decision, access checks and expiry. Hourly grants use a Unix timestamp in milliseconds. */
  outcome: PermissionOutcome;
  onAllow: (duration: PermissionDuration) => void;
  onDeny: () => void;
  onRevoke: () => void;
  busy?: boolean;
  locale?: AgentLocale;
  className?: string;
};

/** One explicit permission per request. Remount with a new key for a different request. */
export function PermissionRequest({ requester, action, reason, effect, outcome, onAllow, onDeny, onRevoke, busy = false, locale = "zh", className }: PermissionRequestProps) {
  const [duration, setDuration] = useState<PermissionDuration>("once");
  const [remaining, setRemaining] = useState<number>();
  const until = outcome.state === "allowed" && outcome.duration === "hour" ? outcome.expiresAt : undefined;
  useEffect(() => {
    if (until === undefined) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const ms = Math.max(0, until - Date.now());
      setRemaining(ms);
      if (ms > 0) timer = setTimeout(tick, Math.min(ms, 1000));
    };
    tick();
    return () => clearTimeout(timer);
  }, [until]);
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const labels = { once: t("仅这次", "Once"), hour: t("1 小时", "One hour"), always: t("始终", "Always") };
  if (outcome.state !== "pending") {
    const expired = outcome.state === "expired" || (until !== undefined && remaining === 0);
    const allowed = outcome.state === "allowed" && !expired;
    const minutes = Math.ceil((remaining ?? 0) / 60000);
    const status = expired ? t("已到期", "Expired") : outcome.state === "allowed" ? t(`已允许 · ${labels[outcome.duration]}`, `Allowed · ${labels[outcome.duration]}`)
      : outcome.state === "denied" ? t("已拒绝", "Denied") : t("已撤销", "Revoked");
    return <AgentCard className={cn("w-full", className)} size="sm">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm [overflow-wrap:anywhere]">
        <div><p role="status" className="font-medium">{status} · {action}</p>
          {allowed && until !== undefined && remaining !== undefined && <p className="text-xs text-fg-grey-700">{t(`剩余 ${minutes} 分钟`, `${minutes} min left`)}</p>}
        </div>
        {allowed && <button type="button" className={rowAction} disabled={busy} onClick={onRevoke}>{t("撤销", "Revoke")}</button>}
      </div>
      {allowed && until !== undefined && remaining !== undefined && <div className="mt-2 h-1 overflow-hidden rounded-full bg-fg-grey-100">
        <div className="h-full bg-fg-green-500" style={{ width: `${Math.min(100, remaining / 36000)}%` }} />
      </div>}
    </AgentCard>;
  }
  return <AgentCard title={action} subtitle={requester} tabIndex={0} aria-label={action} aria-keyshortcuts="Escape"
    className={cn("w-full [overflow-wrap:anywhere]", className)}
    onKeyDown={event => {
      if (event.key !== "Escape" || event.nativeEvent.isComposing || event.repeat || busy || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      onDeny();
    }}
    footer={<CardActions aside={t("Esc 拒绝", "Esc to deny")}>
      <button type="button" className={rowAction} disabled={busy} onClick={onDeny}>{t("拒绝", "Deny")}</button>
      <button type="button" className={accentButton} disabled={busy} onClick={() => onAllow(duration)}>{t("允许", "Allow")}</button>
    </CardActions>}>
    <p className="text-sm leading-6">{reason}</p>
    <p className="mt-2 rounded-xl bg-fg-grey-50 p-3 text-xs leading-5 text-fg-grey-700">{effect}</p>
    <div role="group" aria-label={t("有效期", "Duration")} className="mt-3 flex flex-wrap gap-2">
      {(["once", "hour", "always"] as const).map(option => <button key={option} type="button" aria-pressed={duration === option}
        className={cn(rowAction, "aria-pressed:bg-accent-soft aria-pressed:outline-accent")} disabled={busy} onClick={() => setDuration(option)}>{labels[option]}</button>)}
    </div>
  </AgentCard>;
}
