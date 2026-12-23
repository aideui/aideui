"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CheckCircleLinear, CloseCircleLinear, DangerTriangleLinear, ShieldCheckBold, UserLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type PermissionDuration = "once" | "hour" | "always";
export type PermissionOutcome = { state: "pending" | "denied" | "revoked" | "expired" }
  | { state: "allowed"; duration: "once" | "always" }
  | { state: "allowed"; duration: "hour"; expiresAt: number };
export type PermissionRequestProps = {
  requester: string;
  action: string;
  reason: string;
  effect: string;
  riskLabel?: string;
  preview?: {
    label: string;
    total?: number;
    items: { label: string; detail?: string }[];
  };
  /** Return to a fresh pending request. Does not grant access. */
  onRequestAgain?: () => void;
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
export function PermissionRequest({ requester, action, reason, effect, riskLabel, preview, onRequestAgain, outcome, onAllow, onDeny, onRevoke, busy = false, locale = "zh", className }: PermissionRequestProps) {
  const scopeId = useId();
  const card = useRef<HTMLElement>(null);
  const scope = useRef<HTMLSpanElement>(null);
  const reduced = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const easing = "cubic-bezier(.32,.72,.24,1)";
  useEffect(() => {
    const root = card.current;
    if (!root?.animate || root.closest("[inert]") || reduced()) return;
    const pending = outcome.state === "pending";
    const enter = [{ opacity: 0, transform: "translateY(3px)" }, { opacity: 1, transform: "none" }];
    const animations = [root.animate(enter, { duration: pending ? 260 : 300, easing })];
    root.querySelectorAll("li").forEach((item, index) => {
      animations.push(item.animate(enter, { duration: 260, delay: Math.min(index, 6) * 40, easing, fill: "backwards" }));
    });
    const icon = root.querySelector("[data-outcome]");
    if (icon) animations.push(icon.animate([
      { opacity: 0, transform: "scale(.5)", easing },
      { opacity: 1, transform: "scale(1.12)", offset: .6, easing },
      { opacity: 1, transform: "none" },
    ], { duration: 360 }));
    return () => animations.forEach(animation => animation.cancel());
  }, [outcome.state]);
  const [duration, setDuration] = useState<PermissionDuration>("once");
  const [remaining, setRemaining] = useState<number>();
  useEffect(() => {
    const label = scope.current;
    if (!label?.animate || label.closest("[inert]") || reduced()) return;
    const swap = label.animate([{opacity: 0, transform: "translateY(2px)"}, {opacity: 1, transform: "none"}], {duration: 220, easing});
    return () => swap.cancel();
  }, [duration, outcome.state]);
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
  const surface = cn("forge-surface-card w-full min-w-0 max-w-[420px] rounded-xl bg-background text-[13px] leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200 [overflow-wrap:anywhere]",className);
  const secondary = "min-h-7 cursor-pointer rounded-md px-2.5 text-[13px] text-fg-grey-700 hover:bg-fg-grey-100 disabled:opacity-50";
  if (outcome.state !== "pending") {
    const expired = outcome.state === "expired" || (until !== undefined && remaining === 0);
    const allowed = outcome.state === "allowed" && !expired;
    const minutes = Math.ceil((remaining ?? 0) / 60000);
    const status = expired ? t("已到期", "Expired") : outcome.state === "allowed" ? t(`已允许 · ${labels[outcome.duration]}`, `Allowed · ${labels[outcome.duration]}`)
      : outcome.state === "denied" ? t("已拒绝", "Denied") : t("已撤销", "Revoked");
    const change = allowed ? onRevoke : onRequestAgain;
    return <section ref={card} className={cn(surface,"relative overflow-hidden py-2.5 pr-2.5 pl-4")}>
      <div className="flex items-center gap-2.5">
        <span data-outcome className="shrink-0">{allowed?<CheckCircleLinear size={16} className="shrink-0 text-fg-green-600"/>:<CloseCircleLinear size={16} className={cn("shrink-0",outcome.state==="denied"?"text-fg-red":"text-fg-grey-600")}/>}</span>
        <div className="min-w-0 flex-1">
          <p role="status" className={cn("font-medium", labelTracking(status))}>{status}<span className="font-normal text-fg-grey-700"> · {action}</span></p>
          <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-600">{allowed && until!==undefined && remaining!==undefined
            ? t(`剩余 ${minutes} 分钟`,`${minutes} min left`)+" · "+new Date(until).toLocaleTimeString(locale,{hour:"2-digit",minute:"2-digit"})
            : requester+(allowed && outcome.duration==="once"?t(" · 仅本次有效"," · This time only"):"")}</p>
        </div>
        {change && <button type="button" className={secondary} disabled={busy} onClick={change}>
          {allowed?t("撤销","Revoke"):t("重新请求","Change")}
        </button>}
      </div>
      {allowed && until!==undefined && remaining!==undefined && <div className="absolute inset-x-0 bottom-0 h-0.5">
        <div className="h-full origin-left bg-fg-green-500 motion-safe:transition-transform motion-safe:duration-[900ms] motion-safe:ease-linear" style={{transform:"scaleX("+Math.min(1,remaining/3600000)+")"}}/>
      </div>}
    </section>;
  }
  const count = preview && Math.max(preview.items.length,preview.total ?? 0);
  return <section ref={card} tabIndex={0} aria-label={action} aria-keyshortcuts="Escape" className={surface}
    onKeyDown={event=>{
      if (event.key!=="Escape" || event.nativeEvent.isComposing || event.repeat || busy || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      onDeny();
    }}>
    <div className="px-4 pt-3.5 pb-4">
      <header className="flex items-start gap-2.5">
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ring-1 ring-inset ring-fg-grey-200"><ShieldCheckBold size={17}/></span>
        <div className="min-w-0 flex-1">
          <h3 className="font-medium"><span className={labelTracking(requester)}>{requester}</span><span className="font-normal text-fg-grey-700">{t(" 请求"," requests ")}</span>{action}</h3>
          <p className={cn("mt-0.5 text-xs leading-[18px] text-fg-grey-700", labelTracking(effect))}>{effect}</p>
        </div>
        {riskLabel && <span className={cn("mt-0.5 flex shrink-0 items-center gap-1 rounded bg-fg-red/10 px-1.5 text-xs leading-[18px] text-fg-red",labelTracking(riskLabel))}><DangerTriangleLinear size={14}/>{riskLabel}</span>}
      </header>
      <p className="mt-2.5 ml-[38px] border-l-2 border-fg-grey-200 pl-2.5 text-xs leading-[18px] text-fg-grey-700">{reason}</p>
    </div>
    {preview && count!==undefined && <div className="border-t border-fg-grey-100 px-4 pt-3 pb-1">
      <div className="flex gap-1.5 text-xs leading-[18px] text-fg-grey-700"><span className={labelTracking(preview.label)}>{preview.label}</span><span className="rounded bg-fg-grey-100 px-1 tabular-nums text-fg-black">{count}</span></div>
      <ul className="mt-1 max-h-48 overflow-y-auto">{preview.items.map((item,i)=>
        <li key={i} className="flex min-h-[30px] items-center gap-2">
          <UserLinear size={16} className="shrink-0 text-fg-grey-600"/>
          <span className="mr-auto min-w-0">{item.label}</span>
          <span className={cn("max-w-[40%] shrink-0 text-xs leading-[18px] text-fg-grey-600",labelTracking(item.detail))}>{item.detail}</span>
        </li>)}</ul>
      {count>preview.items.length && <p className="pl-6 text-xs leading-5 text-fg-grey-600">{t("另有 "+(count-preview.items.length)+" 项",(count-preview.items.length)+" more")}</p>}
    </div>}
    <footer className="space-y-3 border-t border-fg-grey-100 px-4 pt-3 pb-[15px]">
      <div role="group" aria-label={t("有效期","Duration")} className="grid grid-cols-3 gap-2">
        {(["once","hour","always"] as const).map(option=><button key={option} type="button" aria-pressed={duration===option}
          className={cn("min-h-6 cursor-pointer rounded-md bg-fg-grey-100 px-2 text-xs leading-[18px] motion-safe:transition-colors motion-safe:duration-[180ms] text-fg-grey-700 hover:bg-fg-grey-200 aria-pressed:bg-background aria-pressed:font-medium aria-pressed:text-fg-black aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-fg-grey-300 disabled:opacity-50", labelTracking(labels[option]))}
          disabled={busy} onKeyDown={event=>{
            if (busy || event.nativeEvent.isComposing || event.defaultPrevented) return;
            const options = ["once","hour","always"] as const;
            const i = options.indexOf(option);
            const next = event.key==="ArrowRight" ? (i+1)%3 : event.key==="ArrowLeft" ? (i+2)%3 :
              event.key==="Home" ? 0 : event.key==="End" ? 2 : -1;
            if (next < 0) return;
            event.preventDefault();
            setDuration(options[next]);
            event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
          }} onClick={()=>setDuration(option)}>{labels[option]}</button>)}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" aria-label={t("拒绝","Deny")} className={cn(secondary,"ring-1 ring-inset ring-fg-grey-200")} disabled={busy} onClick={onDeny}>
          {t("拒绝","Deny")} <kbd aria-hidden className="ml-1 rounded bg-fg-grey-100 px-1 font-sans text-[10px] leading-4 text-fg-grey-600">Esc</kbd>
        </button>
        <button type="button" aria-label={t("允许","Allow")} aria-describedby={scopeId} className="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-md bg-foreground pr-2 pl-3 text-[13px] text-background disabled:opacity-50" disabled={busy} onClick={()=>onAllow(duration)}>
          <span ref={scope} id={scopeId}>{t("允许","Allow")} {labels[duration]}</span>
          <kbd aria-hidden className="ml-1 rounded bg-background/15 px-1 font-sans text-[10px] leading-4">↵</kbd>
        </button>
      </div>
    </footer>
  </section>;
}
