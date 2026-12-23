"use client";

import { Toast as ToastPrimitive } from "@base-ui/react/toast";
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { useReducedMotion } from "../../internal/motion";
import type { MotionPreference } from "../../lib/motion";
import { IconButton } from "./icon-button";
import { Button } from "./button";
import { CloseCircleLinear, CheckCircleLinear, RefreshLinear } from "../../icons";

export interface ToastOptions { title: string; icon?: ReactNode; description?: string; /** Milliseconds; 0 keeps the notification until dismissed. */ duration?: number; status?: "loading" | "success" | "error"; action?: { label: string; onClick: () => void }; }
export interface ToastApi {
  toast: (options: ToastOptions) => string; dismiss: (id: string) => void; update: (id: string, options: Partial<ToastOptions>) => void;
}
interface ToastController extends ToastApi {
  /** Update a single notification as work settles. The original result or error is forwarded. */
  promise: <T>(work: Promise<T>, messages: { loading: ToastOptions; success: ToastOptions; error: ToastOptions }) => Promise<T>;
}
const Context = createContext<ToastController | null>(null);
export function useToast(): ToastController {
  const value = useContext(Context);
  if (!value) throw new Error("useToast requires ToastProvider");
  return value;
}

type ToastData = { icon?: ReactNode; status?: ToastOptions["status"]; action?: ToastOptions["action"]; duration: number };

function toManagerOptions(options: Partial<ToastOptions>) {
  const duration = options.duration ?? 4000;
  return {
    ...(options.title !== undefined && { title: options.title }),
    ...(options.description !== undefined && { description: options.description }),
    ...(options.duration !== undefined || options.title !== undefined ? { timeout: duration } : {}),
    ...(options.status !== undefined && { type: options.status }),
    data: { icon: options.icon, status: options.status, action: options.action, duration } satisfies ToastData,
  };
}

/** Exposes AideUI's `toast / dismiss / update` API on top of Base UI's toast manager. */
function ToastApiBridge({ children }: { children: ReactNode }) {
  // The manager object changes with every toast; its methods do not. Depending on the methods keeps
  // useToast() stable, so consumers can list it in effect deps without re-running on each toast.
  const { add, close, update } = ToastPrimitive.useToastManager();
  const api = useMemo<ToastController>(() => ({
    promise: async (work, messages) => {
      const id = add(toManagerOptions({ ...messages.loading, status: "loading", duration: 0 }));
      const settle = (status: "success" | "error") => update(id, toManagerOptions({
        description: "", ...messages[status], status,
      }));
      try {
        const result = await work;
        settle("success");
        return result;
      } catch (error) {
        settle("error");
        throw error;
      }
    },
    toast: (options) => add(toManagerOptions(options)),
    dismiss: (id) => close(id),
    update: (id, options) => update(id, (previous) => {
      const data = previous.data as ToastData | undefined;
      return toManagerOptions({ icon: data?.icon, status: data?.status, action: data?.action, duration: data?.duration, ...options });
    }),
  }), [add, close, update]);
  return <Context.Provider value={api}>{children}</Context.Provider>;
}

function InlineStatus({ status, reduced }: { status: NonNullable<ToastOptions["status"]>; reduced: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const loading = status === "loading";
  useEffect(() => {
    const node = svg.current;
    if (!node?.animate || reduced || loading) return;
    const pop = node.animate([{ transform: "scale(.82)" }, { transform: "scale(1.08)", offset: .55 }, { transform: "none" }],
      { duration: 460, easing: "cubic-bezier(.34,1.56,.64,1)" });
    const marks = Array.from(node.querySelectorAll("path"), (path, i) => path.animate(
      [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
      { duration: 340, delay: 160 + 60 * i, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }));
    return () => { pop.cancel(); marks.forEach(mark => mark.cancel()); };
  }, [loading, reduced, status]);
  return <span aria-hidden className={`grid h-5 w-4 shrink-0 place-items-center motion-safe:transition-colors motion-safe:duration-300 ${loading ? "text-foreground/45" : status === "error" ? "text-fg-red" : "text-fg-green-700"}`}>
    <svg ref={svg} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9.25" pathLength={1} strokeDasharray={loading ? ".28 .72" : "1 0"} strokeOpacity={loading ? 1 : .24}
        style={{ transition: reduced ? "none" : "stroke-dasharray 560ms cubic-bezier(.22,1,.36,1), stroke-opacity 360ms" }}
        className={loading && !reduced ? "origin-center animate-[spin_760ms_linear_infinite]" : undefined} />
      {status === "success" && <path pathLength={1} strokeDasharray="1" d="M8 12.5l2.5 2.5L16 9" />}
      {status === "error" && <><path pathLength={1} strokeDasharray="1" d="M9 9l6 6" /><path pathLength={1} strokeDasharray="1" d="M15 9l-6 6" /></>}
    </svg>
  </span>;
}

function ToastCopy({ inline, reduced, title }: { inline: boolean; reduced: boolean; title: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const previous = useRef(title);
  useEffect(() => {
    const changed = previous.current !== title;
    previous.current = title;
    if (!inline || !changed || reduced || !ref.current?.animate) return;
    const reveal = ref.current.animate([
      { opacity: 0, transform: "translateY(4px)", filter: "blur(3px)" },
      { opacity: 1, transform: "none", filter: "none" },
    ], { duration: 300, easing: "cubic-bezier(.22,1,.36,1)" });
    return () => reveal.cancel();
  }, [inline, reduced, title]);
  return <div ref={ref} className="min-w-0 flex-1">
    <ToastPrimitive.Title dir="auto" className={inline ? `font-medium wrap-anywhere text-fg-black ${/^[\p{Script=Han}\s，。、]+$/u.test(title) ? "tracking-[0.04em]" : ""}` : "text-sm font-medium text-fg-black"} />
    <ToastPrimitive.Description dir="auto" className={inline ? "mt-0.5 wrap-anywhere text-xs leading-[18px] text-foreground/65 empty:hidden" : "mt-1 text-sm leading-6 text-fg-grey-700 empty:hidden"} />
  </div>;
}

function ToastList({ motion, locale, inline, stacked }: { motion: MotionPreference; locale: "zh" | "en"; inline: boolean; stacked: boolean }) {
  const { toasts, close } = ToastPrimitive.useToastManager();
  const reduced = useReducedMotion(motion);
  return toasts.map((toast) => {
    const data = toast.data as ToastData | undefined;
    const status = data?.status;
    const duration = data?.duration ?? 4000;
    const title = String(toast.title ?? "");
    const dismiss = (locale === "en" ? "Dismiss notification" : "关闭通知") + "：" + title;
    const iconSize = inline ? 16 : 20;
    const icon = data?.icon != null ? <span aria-hidden className="grid h-5 shrink-0 place-items-center text-foreground/55">{data.icon}</span> :
      inline && status ? <InlineStatus status={status} reduced={reduced} /> : status && <span aria-hidden className={status === "error" ? "text-fg-red" : "text-fg-grey-700"}>
      {status === "loading" ? <RefreshLinear size={iconSize} className={reduced ? "" : "forge-action-spinner"} /> :
        status === "success" ? <CheckCircleLinear size={iconSize} /> : <CloseCircleLinear size={iconSize} />}
    </span>;
    const action = data?.action && (
      <ToastPrimitive.Action
        render={inline ? <button type="button" title={data.action.label} className="h-7 max-w-[45%] cursor-pointer self-center truncate rounded-md bg-background px-2.5 text-[13px] font-medium text-fg-black shadow-xs ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-grey-50 active:scale-[.97] motion-safe:transition-all motion-safe:duration-[140ms]" /> :
          <Button variant="secondary" size="sm" motion={motion} />}
        onClick={() => { data.action!.onClick(); close(toast.id); }}>
        {data.action.label}
      </ToastPrimitive.Action>
    );
    return (
      <ToastPrimitive.Root key={toast.id} toast={toast} swipeDirection="right" data-toast-id={toast.id}
        className={inline ? "group/toast absolute inset-x-0 top-0 touch-pan-y rounded-[10px] bg-background shadow-[0_4px_14px_rgba(0,0,0,.07),0_1px_3px_rgba(0,0,0,.04)] ring-1 ring-inset ring-foreground/10 focus-visible:outline-2 data-[limited]:invisible data-[starting-style]:opacity-0 data-[ending-style]:pointer-events-none data-[ending-style]:opacity-0" : "forge-toast"}
        style={inline ? ({ expanded, transitionStatus, swiping, swipeDirection }) => {
          const compact = stacked && !expanded;
          const away = transitionStatus === "ending" && swipeDirection === "right";
          const x = away ? "calc(var(--toast-swipe-movement-x, 0px) + 120%)" : "var(--toast-swipe-movement-x, 0px)";
          const y = (transitionStatus === "starting" || transitionStatus === "ending") && !away ? "-100%" : compact ? "calc(var(--toast-index) * 10px)" : "calc(var(--toast-offset-y) + var(--toast-index) * 12px)";
          return {
            height: compact ? "var(--toast-frontmost-height, auto)" : "var(--toast-height, auto)",
            transform: `translate(${x}, ${y}) scale(${compact ? "calc(1 - var(--toast-index) * .05)" : 1})`,
            transformOrigin: "bottom center",
            transition: reduced || swiping ? "none" : "transform 440ms cubic-bezier(.22,1,.36,1), opacity 320ms ease, height 380ms cubic-bezier(.22,1,.36,1)",
            zIndex: "calc(10 - var(--toast-index))",
          };
        } : undefined}>
        <ToastPrimitive.Content className={({ expanded, behind }) => inline ?
          `relative py-3 pr-3.5 pl-3 text-[13px] leading-5 motion-safe:transition-opacity motion-safe:duration-[260ms] ${stacked && behind && !expanded ? "pointer-events-none opacity-0" : ""}` :
          "rounded-xl border border-fg-grey-200 bg-background p-4 shadow-lg"}>
          <div className={inline ? "flex items-start gap-2" : "flex items-start gap-4"}>
            {icon}
            <ToastCopy title={title} inline={inline} reduced={reduced} />
            {inline && action}
            <ToastPrimitive.Close render={inline ?
              <button type="button" aria-label={dismiss} className="absolute -top-[5px] -left-[5px] grid size-4 cursor-pointer place-items-center rounded-full bg-background text-foreground/55 shadow-sm ring-1 ring-foreground/10 hover:text-foreground focus-visible:outline-2 group-focus-within/toast:opacity-100 group-hover/toast:opacity-100 motion-safe:transition-opacity motion-safe:duration-[160ms] [@media(hover:hover)]:opacity-0 before:absolute before:-inset-1">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M7 7l10 10M17 7L7 17" /></svg>
              </button> :
              <IconButton aria-label={dismiss} variant="ghost" size="sm" motion={motion}><CloseCircleLinear size={18} /></IconButton>} />
          </div>
          {!inline && action && <div className="mt-3">{action}</div>}
          {duration !== 0 && <div className={inline ? "forge-toast-timer absolute inset-x-3 bottom-0 h-px! bg-transparent! [&>span]:bg-foreground/10!" : "forge-toast-timer"} aria-hidden>
            <span key={toast.updateKey} className={inline ? "group-data-[expanded]/toast:[animation-play-state:paused]" : undefined} style={{ animationDuration: `${duration}ms`, animationName: reduced ? "none" : undefined }} />
          </div>}
        </ToastPrimitive.Content>
      </ToastPrimitive.Root>
    );
  });
}

/**
 * Notifications in the bottom-right corner. Hover or focus pauses every timer,
 * swipe right dismisses, F6 moves focus to the notifications.
 */
export function ToastProvider({ children, motion = "auto", locale = "zh", stacked = false, inline = false }: {
  children: ReactNode;
  motion?: MotionPreference;
  locale?: "zh" | "en";
  stacked?: boolean;
  /** Place the notification stack below the children instead of using a global portal. */
  inline?: boolean;
}) {
  const viewport = (
    <ToastPrimitive.Viewport
      aria-label={locale === "en" ? "Notifications" : "通知"}
      data-stacked={stacked || undefined}
      data-motion={motion}
      className={inline ? "forge-toast-list relative min-h-[232px] w-full min-w-0" : "forge-toast-list fixed bottom-4 right-4 z-[100] w-[360px] max-w-[calc(100vw-2rem)]"}
    >
      <ToastList motion={motion} locale={locale} inline={inline} stacked={stacked} />
    </ToastPrimitive.Viewport>
  );
  return (
    <ToastPrimitive.Provider>
      <ToastApiBridge>{children}</ToastApiBridge>
      {inline ? viewport : <ToastPrimitive.Portal>{viewport}</ToastPrimitive.Portal>}
    </ToastPrimitive.Provider>
  );
}
