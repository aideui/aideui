"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion as animated, useIsPresent } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import { AnimatedNumber } from "../../../internal/animated-number";
import { AgentLinks } from "./agent-links";
import { AgentMark } from "./agent-mark";
import { AnchoredPanel } from "../../../internal/anchored-panel";
import { AltArrowDownLinear, ArrowRightLinear, ClockCircleLinear, CodeLinear, DangerTriangleLinear, PlusLinear, RefreshLinear, StarsLinear, WidgetLinear } from "../../../icons";
import { AgentCard, Disclosure, DisclosurePanel, DisclosureTrigger, SoftBadge, iconAction, type AgentTone } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { Button } from "../button";
import { formatCost, formatDuration, formatTokens, labelTracking, pick, type AgentLocale } from "./agent-utils";

const popover = "forge-fade-up z-30 rounded-2xl bg-background p-4 shadow-[0px_4px_30px_0px_rgba(77,84,100,0.20)] outline outline-1 outline-offset-[-1px] outline-fg-grey-200";

function Stat({ label, value, live }: { label: string; value: ReactNode; live?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 border-l border-fg-grey-200 px-3 first:border-0 @min-[660px]:px-4 @min-[660px]:first:pl-[22px]">
      <dt className={cn("text-xs leading-4 font-medium text-fg-grey-700",labelTracking(label))}>{label}</dt>
      <dd className="text-[15px] leading-6 font-medium text-fg-black tabular-nums [overflow-wrap:anywhere]">
        <TraceAmount live={live}>{value}</TraceAmount>
      </dd>
    </div>
  );
}

/* ───────────────────────── ContextUsage ───────────────────────── */

export type ContextSegmentKind = "system" | "tools" | "memory" | "files" | "chat" | "other";

export type ContextSegment = {
  id: string;
  label: string;
  tokens: number;
  kind?: ContextSegmentKind;
  /** Files and memories can be taken out of the context. */
  removable?: boolean;
};

export type ContextUsageProps = {
  segments: ContextSegment[];
  /** The model's context window in tokens. */
  limit: number;
  /** Spend so far in this conversation. */
  cost?: number;
  currency?: string;
  onRemove?: (id: string) => void;
  /** Summarise older turns to free room. */
  onCompact?: () => void;
  /** inline: a small ring for the composer toolbar that opens the breakdown. */
  variant?: "card" | "inline" | "matrix";
  /** Highlight the conversation during asynchronous compaction. */
  compacting?: boolean;
  model?: string;
  /** Disable matrix transitions and animated numbers for static previews. */
  motion?: import("../../../lib/motion").MotionPreference;
  matrixCells?: number;
  matrixColumns?: number;
  /** Control matrix file disclosure, or omit for native disclosure state. */
  filesOpen?: boolean;
  onFilesOpenChange?: (open: boolean) => void;
  warnAt?: number;
  savedTokens?: number;
  toolbar?: ReactNode;
  onNewChat?: () => void;
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};

const KIND_COLOR: Record<ContextSegmentKind, string> = {
  system: "bg-fg-grey-400",
  tools: "bg-fg-green-400",
  memory: "bg-fg-cyan-400",
  files: "bg-fg-yellow-400",
  chat: "bg-accent",
  other: "bg-fg-grey-300",
};

const KIND_LABEL: Record<ContextSegmentKind, { zh: string; en: string }> = {
  system: { zh: "系统", en: "System" },
  tools: { zh: "工具", en: "Tools" },
  memory: { zh: "记忆", en: "Memory" },
  files: { zh: "文件", en: "Files" },
  chat: { zh: "对话", en: "Chat" },
  other: { zh: "其他", en: "Other" },
};

function usageTone(ratio: number): AgentTone {
  return ratio > 0.9 ? "red" : ratio > 0.7 ? "yellow" : "blue";
}

function ContextBody({ segments, limit, cost, currency, onRemove, onCompact, locale }: Omit<ContextUsageProps, "variant" | "className" | "size"> & { locale: AgentLocale }) {
  const used = segments.reduce((sum, segment) => sum + segment.tokens, 0);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex h-2.5 overflow-hidden rounded-full bg-fg-grey-100" aria-hidden="true">
        {segments.map(segment => <span key={segment.id} className={cn("h-full border-r-2 border-background transition-[width] duration-500 last:border-r-0", KIND_COLOR[segment.kind ?? "other"])} style={{ width: `${(segment.tokens / Math.max(limit, used)) * 100}%` }} />)}
      </div>
      <ul className="flex flex-col gap-0.5">
        {segments.map(segment => (
          <li key={segment.id} className="group flex min-h-8 min-w-0 items-center gap-2.5 rounded-lg px-1.5 hover:bg-fg-grey-50">
            <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-[3px]", KIND_COLOR[segment.kind ?? "other"])} />
            <span className="min-w-0 flex-1 truncate text-sm text-fg-black">{segment.label}</span>
            <span className="shrink-0 text-xs text-fg-grey-500">{pick(locale, KIND_LABEL[segment.kind ?? "other"].zh, KIND_LABEL[segment.kind ?? "other"].en)}</span>
            <span className="w-12 shrink-0 text-right text-xs tabular-nums text-fg-grey-700">{formatTokens(segment.tokens)}</span>
            {onRemove && (segment.removable
              ? <button type="button" aria-label={pick(locale, `移出上下文：${segment.label}`, `Remove ${segment.label}`)} onClick={() => onRemove(segment.id)} className={cn(iconAction, "size-6 opacity-0 focus:opacity-100 group-hover:opacity-100")}><PlusLinear size={14} className="rotate-45" /></button>
              : <span className="size-6 shrink-0" />)}
          </li>
        ))}
      </ul>
      {(cost !== undefined || onCompact) && (
        <div className="flex items-center justify-between gap-3 border-t border-fg-grey-200 pt-3">
          {cost !== undefined ? <span className="text-xs text-fg-grey-500">{pick(locale, "本次对话花费", "Spent in this chat")} <span className="font-medium tabular-nums text-fg-black">{formatCost(cost, currency)}</span></span> : <span />}
          {onCompact && <Button size="sm" variant="tertiary" color="grey" onClick={onCompact}>{pick(locale, "压缩早期对话", "Compact")}</Button>}
        </div>
      )}
    </div>
  );
}

const matrixColor = { ...KIND_COLOR, system: "bg-fg-black/80", tools: "bg-fg-black/55", files: "bg-fg-black/30", chat: "bg-fg-violet-400/80", memory: "bg-fg-green-400/80" };

function MatrixFileRow({ children }: { children: ReactNode }) {
  const present = useIsPresent();
  return <animated.div inert={!present} aria-hidden={!present} className="grid"
    initial={false} animate={{ gridTemplateRows: "1fr", opacity: 1 }}
    exit={{ gridTemplateRows: "0fr", opacity: 0 }}
    transition={{ duration: .42, opacity: { duration: .32 }, ease: [.22, 1, .36, 1] }}>
    <div className="min-h-0 overflow-clip">{children}</div>
  </animated.div>;
}

function ContextMatrix({ motion = "auto", segments, limit, onCompact, onRemove, compacting, onNewChat, locale, cost, currency, className, model, matrixCells = 216, matrixColumns, warnAt = .8, savedTokens, toolbar, filesOpen, onFilesOpenChange }: ContextUsageProps & { locale: AgentLocale }) {
  const reduced = useReducedMotion(motion);
  const [active, setActive] = useState<ContextSegmentKind>();
  const [focused, setFocused] = useState<ContextSegmentKind>();
  const exactTokens = (value: number) => value.toLocaleString(locale === "zh" ? "zh-CN" : "en-US") + " tokens";
  const [breakdown, setBreakdown] = useState(false);
  const groups = (["system", "tools", "files", "chat", "memory", "other"] as const).map(kind => {
    const items = segments.filter(item => (item.kind ?? "other") === kind);
    return { kind, items, tokens: items.reduce((sum, item) => sum + item.tokens, 0) };
  }).filter(group => group.items.length);
  const used = groups.reduce((sum, group) => sum + group.tokens, 0);
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const ratio = used / Math.max(1,limit);
  const percent = Math.round(ratio * 100);
  const selected = groups.find(group => group.kind === (active ?? focused));
  const partLabel = (kind: ContextSegmentKind) => kind === "system" ? t("系统提示", "System prompt") : kind === "chat" ? t("对话", "Conversation") : pick(locale, KIND_LABEL[kind].zh, KIND_LABEL[kind].en);
  const tone = ratio >= .95 ? "text-fg-red-700" : ratio >= warnAt ? "text-fg-yellow-700" : "text-fg-grey-700";
  const columns = Math.max(1, Math.min(100, Math.floor(matrixColumns ?? 36) || 36));
  // Round cumulative boundaries so independent rounding never adds an extra cell.
  const cells = Array<ContextSegmentKind | null>(Math.max(1, Math.min(4096, Math.floor(matrixCells) || 216))).fill(null);
  let total = 0;
  let start = 0;
  for (const group of groups) {
    total += group.tokens;
    const end = Math.round(total * cells.length / Math.max(used, limit, 1));
    cells.fill(group.kind, start, end);
    start = end;
  }
  return (
    <section aria-label={t("上下文窗口", "Context window")} data-motion={reduced ? "none" : "auto"} className={cn("@container w-full max-w-[360px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-fg-grey-200",className)}>
      <div className="px-4 pt-3.5 pb-2">
      <div className="flex h-5 items-center justify-between gap-2.5">
        <h3 className={cn("shrink-0 font-medium", labelTracking(t("上下文窗口", "Context window")))}>{t("上下文窗口", "Context window")}</h3>
        {model && <span className="flex h-5 min-w-0 items-center gap-[5px] rounded-[5px] bg-fg-black/[0.06] px-1.5 text-[11px] leading-4 text-fg-grey-700">
          {/claude/i.test(model) && <svg aria-hidden className="size-3 shrink-0 text-fg-yellow-700" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
            {Array.from({ length: 12 }, (_, i) => <path key={i} d={i%2 ? "M6 6V1.5" : "M6 6V.6"} transform={`rotate(${30*i+8} 6 6)`} />)}
          </svg>}
          <span title={model} className="truncate">{model}</span>
        </span>}
      </div>
      <div className="mt-2.5 flex min-h-8 flex-wrap items-center gap-2 tabular-nums">
        <strong title={exactTokens(used)} className="inline-flex min-h-8 items-center text-2xl font-medium"><AnimatedNumber motion={motion} value={used} formatOptions={{ notation: "compact", minimumFractionDigits: used >= 1000 ? 1 : 0, maximumFractionDigits: 1 }} locale="en" /></strong>
        <span className="grid min-w-0 flex-1 pt-1 text-xs text-fg-grey-700">
          <span className={cn("col-start-1 row-start-1 truncate", selected && "opacity-0", !reduced && "motion-safe:transition-opacity duration-[220ms]")}>
            {t("共 ", "of ")}{formatTokens(limit)} tokens
          </span>
          {selected && <span key={selected.kind} aria-hidden className={cn("col-start-1 row-start-1 truncate", labelTracking(partLabel(selected.kind)), !reduced && "motion-safe:animate-[forge-change-in_320ms_ease-out]")}>{partLabel(selected.kind)}</span>}
        </span>
        <AnchoredPanel open={breakdown} onOpenChange={setBreakdown} label={t("上下文明细", "Context breakdown")} trigger={
          <button type="button" aria-label={t(`上下文已用 ${percent}%，查看明细`, `Context ${percent}% used, show breakdown`)}
            className={cn("inline-flex h-5 cursor-pointer items-center rounded-[5px] px-1.5 text-xs font-medium hover:ring-1", !reduced && "motion-safe:transition-colors motion-safe:duration-300",tone,ratio >= .95 ? "bg-fg-red-50" : ratio >= warnAt ? "bg-fg-yellow-500/15" : "bg-fg-grey-100")}>
            <AnimatedNumber motion={motion} value={percent} />%
          </button>}>
          <div className={cn(popover, "w-80 max-w-[calc(100vw-2rem)]")}>
            <div className="mb-3 flex justify-between text-sm font-medium">{t("上下文", "Context")}<span>{formatTokens(used)} / {formatTokens(limit)}</span></div>
            <ContextBody {...{ segments, limit, cost, currency, onRemove, locale }} onCompact={compacting ? undefined : onCompact} />
          </div>
        </AnchoredPanel>
      </div>
      <div className={cn("mt-2.5 grid gap-[2px]", matrixColumns == null && "grid-cols-[repeat(36,minmax(0,1fr))] @max-[320px]:grid-cols-[repeat(24,minmax(0,1fr))]")} style={matrixColumns == null ? undefined : { gridTemplateColumns: `repeat(${columns},minmax(0,1fr))` }} aria-hidden="true">
        {cells.map((kind, index) => (
          <span key={index} className={cn("aspect-square rounded-[2px]", !reduced && "motion-safe:transition-[background-color,opacity,transform] motion-safe:duration-[380ms,220ms,300ms]", kind ? matrixColor[kind] : "bg-fg-grey-100", selected && selected.kind !== kind && "opacity-20", !reduced && compacting && kind === "chat" && "motion-safe:animate-pulse")}
            style={reduced ? undefined : { transitionDelay: Math.min(index * 2, 420) + "ms,0ms,0ms", animationDelay: -index * 20 + "ms" }} />
        ))}
      </div>
      <ul className="mt-2.5">
        {groups.map(({ kind, items, tokens }) => {
          const label = partLabel(kind);
          const expandable = kind === "files" || (items.some(item => item.removable) && kind !== "chat");
          const fileRows = expandable && items.map(item => {
            const content = (
              <div key={item.id} className="flex min-h-7 items-center gap-2 text-xs text-fg-grey-700">
                <span className="min-w-0 flex-1 truncate" title={item.label}>{item.label}</span>
                <span title={exactTokens(item.tokens)} className="tabular-nums">{formatTokens(item.tokens)}</span>
                {onRemove && item.removable && <button type="button" className={cn(iconAction, "size-6")} onClick={event => {
                  const details = event.currentTarget.closest("details");
                  const buttons = Array.from(details?.querySelectorAll<HTMLButtonElement>("button:not([inert] *)") ?? []);
                  const index = buttons.indexOf(event.currentTarget);
                  const fallback = items.length === 1 ? details?.closest("section")?.querySelector("button") : details?.querySelector("summary");
                  (buttons[index + 1] ?? buttons[index - 1] ?? fallback)?.focus({ preventScroll: true });
                  onRemove(item.id);
                }} aria-label={pick(locale, `移出上下文：${item.label}`, `Remove ${item.label}`)}><svg aria-hidden width="16" height="16" fill="none"><path d="m5 5 6 6m0-6-6 6" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" /></svg></button>}
              </div>
            );
            return reduced ? content : <MatrixFileRow key={item.id}>{content}</MatrixFileRow>;
          });
          const row = <>
            <span className={cn("size-2 shrink-0 rounded-[2px]", matrixColor[kind])} />
            <span className="flex min-w-0 flex-1 items-center gap-0.5"><span dir="auto" title={label} className={cn("truncate", labelTracking(label))}>{label}</span>{expandable && <AltArrowDownLinear size={16} className={cn("shrink-0 text-fg-grey-700 group-open:rotate-180", !reduced && "motion-safe:transition-transform motion-safe:duration-300")} />}</span>
            {kind === "chat" && onCompact && <button type="button" className={cn("inline-flex h-6 cursor-pointer items-center gap-1 rounded-md pr-2 pl-1.5 text-xs text-fg-grey-700 hover:bg-fg-grey-100 disabled:cursor-wait",
              labelTracking(t("压缩", "Compact")), !reduced && "motion-safe:transition-colors duration-[160ms]")} disabled={compacting} onClick={() => { setActive(undefined); onCompact(); }}>
              {compacting ? <RefreshLinear size={12} className={reduced ? undefined : "motion-safe:animate-[spin_700ms_linear_infinite]"} /> : <svg width="12" height="12" aria-hidden viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><path d="M1 6h10M6 1v3m-2-2 2 2 2-2M6 11V8m-2 2 2-2 2 2" /></svg>}
              {compacting ? t("压缩中", "Compacting") : t("压缩", "Compact")}
            </button>}
            {kind === "chat" && !onCompact && !!savedTokens && <span className={cn("flex h-6 items-center gap-1 rounded-md bg-fg-green-50 pr-2 pl-1.5 text-xs text-fg-green-700",
              labelTracking(t("已压缩", "Compacted")), !reduced && "motion-safe:animate-[forge-comment-in_300ms_ease-out_both]")}>
              <svg width="12" height="12" aria-hidden viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="m2.6 6.3 2.2 2.2 4.6-5" /></svg>{t("已压缩","Compacted")}</span>}
            <span title={exactTokens(tokens)} className={cn("min-w-[52px] text-right tabular-nums text-fg-grey-700", !reduced && "motion-safe:transition-colors duration-[160ms]")}>{formatTokens(tokens)}</span>
          </>;
          const line = "flex min-h-8 items-center gap-2.5 rounded-md";
          return (
            <li key={kind} className={cn("-mx-2 rounded-md px-2 hover:bg-fg-black/[0.04] focus-within:bg-fg-black/[0.04]", !reduced && "motion-safe:transition-colors duration-[120ms]")} onMouseEnter={() => setActive(kind)} onMouseLeave={() => setActive(undefined)} onFocus={() => setFocused(kind)} onBlur={() => setFocused(undefined)}>
              {expandable ? (
                <details open={kind === "files" ? filesOpen : undefined} className={cn("group", !reduced && "motion-safe:[interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:opacity-0 [&::details-content]:overflow-hidden [&[open]::details-content]:h-auto [&[open]::details-content]:opacity-100 motion-safe:[&::details-content]:[transition:height_420ms_ease,opacity_320ms_ease,content-visibility_420ms_allow-discrete]")}>
                  <summary className={cn(line, "cursor-pointer list-none")} onClick={event => {
                    if (kind !== "files" || !onFilesOpenChange) return;
                    if (filesOpen !== undefined) event.preventDefault();
                    onFilesOpenChange(!event.currentTarget.closest("details")?.open);
                  }}>{row}</summary>
                  <div className="pb-1.5 pl-[18px]">
                  {reduced ? fileRows : <AnimatePresence initial={false}>{fileRows}</AnimatePresence>}
                  </div>
                </details>
              ) : <div className={line}>{row}</div>}
            </li>
          );
        })}
      </ul>
      </div>
      <div className="flex min-h-11 flex-wrap items-center gap-2 border-t border-fg-grey-200 pr-2 pl-4 text-xs text-fg-grey-700">
        <span role="status" className={cn("mr-auto", !compacting && (savedTokens ? "text-fg-green-700" : tone))}>
          <span key={compacting ? "busy" : savedTokens ? "saved" : "free"} className={cn("inline-block", !reduced && "motion-safe:animate-[forge-change-in_320ms_ease-out]")}>
            {compacting ? <span className={reduced ? undefined : "forge-text-shimmer [animation-duration:1600ms]!"}>{t("正在压缩…", "Compacting…")}</span>
              : savedTokens ? t("已节省 ", "Saved ") + formatTokens(savedTokens) + " tokens" : t("剩余 ", "Remaining ") + formatTokens(Math.max(0, limit - used))}
          </span>
        </span>
        {toolbar}
        {cost !== undefined && <span>{formatCost(cost, currency)}</span>}
        {onNewChat && <button type="button" className={cn("inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md pr-2 pl-2.5 text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-fg-grey-200 hover:bg-fg-grey-50", labelTracking(t("新对话", "New chat")), !reduced && "motion-safe:transition-colors duration-[160ms]")} onClick={onNewChat}>{t("新对话", "New chat")}<ArrowRightLinear size={16} className="text-fg-grey-700" /></button>}
      </div>
    </section>
  );
}

/** What fills the model's context: a bar by part, files you can take out, and compacting older turns. */
export function ContextUsage({ variant = "card", locale = "zh", size = "md", className, ...props }: ContextUsageProps) {
  const [open, setOpen] = useState(false);
  const used = props.segments.reduce((sum, segment) => sum + segment.tokens, 0);
  const ratio = Math.min(1, used / Math.max(1, props.limit));
  const percent = Math.round(ratio * 100);
  const summary = `${formatTokens(used)} / ${formatTokens(props.limit)}`;

  if (variant === "matrix") {
    return <ContextMatrix {...props} locale={locale} className={className} />;
  }

  if (variant === "card") {
    return (
      <AgentCard size={size} className={className} title={pick(locale, "上下文", "Context")} subtitle={summary} action={<SoftBadge tone={usageTone(ratio)}>{pick(locale, `已用 ${percent}%`, `${percent}% used`)}</SoftBadge>}>
        <ContextBody {...props} locale={locale} />
      </AgentCard>
    );
  }

  const tone = ratio > 0.9 ? "var(--fg-red)" : ratio > 0.7 ? "var(--fg-yellow-500)" : "var(--accent)";
  return (
    <div className={cn("relative inline-flex tracking-fg", className)}>
      <AnchoredPanel open={open} onOpenChange={setOpen} side="top" align="start" label={pick(locale, "上下文", "Context")} trigger={
      <button type="button" aria-label={pick(locale, `上下文已用 ${percent}%`, `Context ${percent}% used`)} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium tabular-nums text-fg-grey-700 hover:bg-fg-grey-100">
        <span aria-hidden="true" className="size-4 rounded-full" style={{ background: `conic-gradient(${tone} ${ratio * 360}deg, var(--fg-grey-200) 0deg)`, mask: "radial-gradient(circle, transparent 4.5px, black 5px)", WebkitMask: "radial-gradient(circle, transparent 4.5px, black 5px)" }} />
        {percent}%
      </button>}>
        <div className={cn(popover, "w-80 max-w-[calc(100vw-2rem)]")}>
          <div className="mb-3 flex items-baseline justify-between"><span className="text-sm font-medium text-fg-black">{pick(locale, "上下文", "Context")}</span><span className="text-xs tabular-nums text-fg-grey-500">{summary}</span></div>
          <ContextBody {...props} locale={locale} />
        </div>
      </AnchoredPanel>
    </div>
  );
}

/* ───────────────────────── TraceWaterfall ───────────────────────── */

export type TraceSpan = {
  id: string;
  name: string;
  detail?: string;
  icon?: ReactNode;
  kind: "llm" | "tool" | "agent" | "other";
  /** Milliseconds from the start of the run. */
  start: number;
  /** Milliseconds; omit while running. */
  duration?: number;
  depth?: number;
  tokens?: number;
  cost?: number;
  status?: "ok" | "error" | "running";
};

export type TraceWaterfallProps = {
  spans: TraceSpan[];
  /** Initially fold these spans while keeping their descendants in totals. */
  defaultCollapsed?: string[];
  /** Optional sliding time window in milliseconds. */
  windowMs?: number;
  /** Milliseconds since the start, for spans still running. */
  now?: number;
  selectedId?: string;
  onSelect?: (id: string) => void;
  title?: ReactNode;
  currency?: string;
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};

const SPAN_COLOR = { llm: "bg-fg-violet-500/15 text-fg-violet-800", tool: "bg-fg-green-500/15 text-fg-green-800", agent: "bg-fg-grey-100 text-fg-grey-800", other: "bg-fg-grey-200 text-fg-black" };
const SPAN_ICON = { llm: StarsLinear, tool: CodeLinear, agent: WidgetLinear, other: ClockCircleLinear };
const SPAN_LABEL: Record<TraceSpan["kind"], { zh: string; en: string }> = { llm: { zh: "模型", en: "LLM" }, tool: { zh: "工具", en: "Tool" }, agent: { zh: "子智能体", en: "Agent" }, other: { zh: "其他", en: "Other" } };

function traceEffect(element: HTMLElement | null) {
  if (!element?.animate || element.closest("[inert]") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const ease = "cubic-bezier(.32,.72,.24,1)";
  const delay = Number(element.dataset.delay ?? 0);
  const effect = (() => {
    switch (element.dataset.effect) {
      case "row":
        return element.animate([{ height:"0px", opacity:0, transform:"translateY(-4px)" },
          { height:element.offsetHeight+"px", opacity:1, transform:"none" }], { duration:420, delay, easing:ease, fill:"backwards" });
      case "grow":
        return element.animate([{ clipPath:"inset(0 100% 0 0 round 4px)" }, { clipPath:"inset(0 round 4px)" }],
          { duration:560, delay, easing:ease, fill:"backwards" });
      case "shine":
        return element.animate([{ backgroundPositionX:"100%" }, { backgroundPositionX:"0px" }], { duration:1100, iterations:Infinity });
      case "pulse":
        return element.animate([1,.35,1].map(opacity => ({ opacity, easing:"ease-in-out" })), { duration:1400, iterations:Infinity });
      case "sweep":
        return element.animate([{ backgroundPositionX:"-60px" }, { backgroundPositionX:"calc(100% + 60px)" }], { duration:1500, iterations:Infinity });
      case "pop":
        return element.animate([{ opacity:0, transform:"scale(.9)" }, { opacity:1, transform:"none" }], { duration:260, easing:ease });
    }
  })();
  return () => effect?.cancel();
}

function TraceAmount({ children, live }: { children: ReactNode; live?: boolean }) {
  return <span ref={live ? traceEffect : undefined} data-effect="shine" className={live ? "motion-safe:bg-[linear-gradient(90deg,currentColor_30%,var(--fg-grey-500)_50%,currentColor_70%)] motion-safe:bg-size-[200%_100%] motion-safe:bg-clip-text motion-safe:[-webkit-text-fill-color:transparent] forced-colors:[-webkit-text-fill-color:currentColor]" : undefined}>{children}</span>;
}

/** Where the time and money of a run go: every model call, tool call and sub-agent as a bar on one timeline. */
export function TraceWaterfall({ spans, defaultCollapsed = [], windowMs, now, selectedId, onSelect, title, currency, locale = "zh", size = "md", className }: TraceWaterfallProps) {
  const end = (span: TraceSpan) => span.start + (span.duration ?? Math.max(0, (now ?? span.start) - span.start));
  const elapsedTime = Math.max(0, now ?? 0, ...spans.map(end));
  const total = Math.max(1, elapsedTime);
  const tokens = spans.reduce((sum, span) => sum + (span.tokens ?? 0), 0);
  const cost = spans.reduce((sum, span) => sum + (span.cost ?? 0), 0);
  const errors = spans.filter(span => span.status === "error").length;
  const running = (span: TraceSpan) => span.status === "running" || (span.duration === undefined && !span.status);
  const live = spans.some(running);
  const [collapsed, setCollapsed] = useState<string[]>(defaultCollapsed);
  const [offset, setOffset] = useState<number>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const depth = (span: TraceSpan) => Math.max(0, span.depth ?? 0);
  const duration = (span: TraceSpan) => Math.max(0, end(span) - span.start);
  const slowest = spans.filter(span => span.kind !== "agent" && !running(span)).reduce<TraceSpan | undefined>((best, span) => !best || duration(span) > duration(best) ? span : best, undefined);
  const windowed = windowMs != null && windowMs > 0;
  const range = windowed ? Math.min(windowMs, total) : Math.max(8000, total);
  const tick = [1, 5, 10, 20, 50, 100, 250, 500, 1000, 2000, 5000, 10000, 15000, 30000, 60000, 120000, 300000, 600000]
    .find(value => value * 4 >= range) ?? Math.ceil(range / 240000) * 60000;
  const width = windowed ? range : Math.max(10000, tick * 4);
  const start = Math.max(0, Math.min(total - width, offset ?? total - width));
  const current = spans.find(span => span.id === selectedId);
  const ticks = Array.from({ length: Math.ceil(width / tick) }, (_, i) => i * tick).filter(time => time / width <= .81);
  const elapsed = (milliseconds: number) => milliseconds < 1000 ? Math.round(milliseconds) + "ms" : formatDuration(milliseconds, locale);
  // Build subtree totals once. A fold only changes visibility, never these totals.
  const groups = spans.map(span => ({ count: 0, cost: span.cost ?? 0 }));
  const stack: number[] = [];
  for (let i = spans.length - 1; i >= 0; i--) {
    while (stack.length && depth(spans[stack[stack.length - 1]]) > depth(spans[i])) {
      const child = groups[stack.pop()!];
      groups[i].count += child.count + 1;
      groups[i].cost += child.cost;
    }
    stack.push(i);
  }
  let hiddenBelow = Infinity;
  const visible = [];
  for (const [i, span] of spans.entries()) {
    if (depth(span) > hiddenBelow) continue;
    const parent = i + 1 < spans.length && depth(spans[i + 1]) > depth(span);
    const folded = parent && collapsed.includes(span.id);
    hiddenBelow = folded ? depth(span) : Infinity;
    visible.push({ span, parent, folded, group: groups[i], index: i });
  }
  function toggle(id: string) {
    setCollapsed(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]);
  }
  return <section className={cn("forge-surface-card @container w-full min-w-0 max-w-[756px] rounded-xl bg-background text-[13px] leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}>
    <header className="flex min-h-[45px] items-center gap-2 border-b border-fg-grey-200 px-4 py-2">
      <svg aria-hidden viewBox="0 0 16 16" width="16" height="14" fill="currentColor" className="shrink-0">
        <path d="M8 1Q8.6 6 14 7Q8.6 8 8 13Q7.4 8 2 7Q7.4 6 8 1" /><circle cx="13" cy="13" r="1.2" opacity=".55"/>
      </svg>
      <h3 className={cn("shrink-0 font-medium",labelTracking(text("调用追踪","Trace")))}>{text("调用追踪", "Trace")}</h3>
      <div className="min-w-0 flex-1 truncate text-fg-grey-700">{title}</div>
      {!!spans.length && <span aria-live="polite" className={cn("inline-flex shrink-0 items-center gap-1.5 rounded px-1.5 text-xs leading-5 font-medium", live ? "bg-fg-grey-100" : "bg-fg-green-50 text-fg-green-800")}>
        {live && <span ref={traceEffect} data-effect="pulse" aria-hidden className="size-1.5 rounded-full bg-current" />}
        {live ? text("运行中", "Live") : text("已完成", "Done")}
      </span>}
    </header>
    <dl className="grid grid-cols-3 gap-y-2 border-b border-fg-grey-200 py-3 @min-[610px]:grid-cols-6">
      <Stat live={live} label={text("总耗时", "Duration")} value={elapsed(spans.length ? elapsedTime : 0)} />
      <Stat live={live} label={text("费用", "Cost")} value={formatCost(cost, currency)} />
      <Stat live={live} label="Tokens" value={formatTokens(tokens)} />
      <Stat label={text("模型调用", "LLM calls")} value={spans.filter(span => span.kind === "llm").length} />
      <Stat label={text("工具调用", "Tool calls")} value={spans.filter(span => span.kind === "tool").length} />
      <Stat label={text("错误", "Errors")} value={<span className={errors > 0 ? "text-fg-red" : undefined}>{errors}</span>} />
    </dl>
    {width < total && <div className="grid gap-1 px-4 py-2">
      <div className="flex justify-between"><span>{elapsed(start)} – {elapsed(start + width)}</span>
        <button type="button" className="cursor-pointer font-medium hover:underline" onClick={() => setOffset(undefined)}>{text("跟随最新", "Latest")}</button>
      </div>
      <input type="range" className="w-full accent-foreground" min={0} max={total - width} value={start} aria-label={text("时间范围", "Time range")}
        onChange={e => setOffset(e.currentTarget.valueAsNumber)} />
    </div>}
    <div className="overflow-x-auto" role="region" aria-label={text("调用时间轴", "Span timeline")}>
      <div className="relative min-w-160 pb-[17px]">
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-4 left-64 text-fg-grey-700">
          {ticks.map(time => <span key={time} className="absolute inset-y-0 border-l border-fg-grey-200 pt-[5px] pl-1.5 text-xs leading-5 text-fg-grey-700 tabular-nums motion-safe:transition-[left] motion-safe:duration-[420ms]"
            style={{ left: time / width * 100 + "%", width: Math.min(tick / width * 100, 100 - time / width * 100) + "%" }}>
            <span className="block truncate">{!time && !start ? "0s" : elapsed(start + time)}</span>
          </span>)}
        </div>
        <div className="flex h-[30px] items-center border-b border-fg-grey-100 pl-4 text-xs font-medium text-fg-grey-700">{text("调用步骤", "Span")}</div>
        <ul className="pt-1">{visible.map(({ span, parent, folded, group, index }, i) => {
          const left = Math.max(0, (span.start - start) / width * 100);
          const right = Math.min(100, (end(span) - start) / width * 100);
          const indent = Math.min(5, depth(span)) * 14;
          const Icon = SPAN_ICON[span.kind];
          const error = span.status === "error";
          const active = running(span);
          const delay = i === 0 ? 60 : Math.min(400,(i-1)*36);
          const slow = slowest === span;
          const info = elapsed(duration(span)) + (group.cost ? " · " + formatCost(group.cost, currency) : "");
          const kind = pick(locale, SPAN_LABEL[span.kind].zh, SPAN_LABEL[span.kind].en);
          const description = [kind, span.name, span.detail, info, error && text("失败", "Failed"), active && text("运行中", "Running"), slowest === span && text("最慢", "Slowest")].filter(Boolean).join(" · ");
          return <li key={span.id} ref={traceEffect} data-effect="row" data-delay={delay} className="relative overflow-hidden">
            {parent && <button type="button" aria-expanded={!folded} aria-label={text("子调用 ", "Children ") + span.name}
              style={{ left: 6 + indent }} onClick={() => toggle(span.id)}
              className="absolute top-1/2 z-10 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded hover:bg-fg-grey-100">
              <AltArrowDownLinear size={14} className={cn("text-fg-grey-700 motion-safe:transition-transform motion-safe:duration-[140ms]", folded && "-rotate-90")} />
            </button>}
            <button type="button" data-trace-row disabled={!onSelect} aria-pressed={selectedId === span.id} aria-label={description} title={description}
              onClick={() => onSelect?.(span.id)}
            onKeyDown={e => {
              if (parent && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
                e.preventDefault();
                if (folded === (e.key === "ArrowRight")) toggle(span.id);
              }
              if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
              e.preventDefault();
              const next = e.key === "Home" ? 0 : e.key === "End" ? visible.length - 1 : i + (e.key === "ArrowDown" ? 1 : -1);
              e.currentTarget.closest("ul")?.querySelectorAll<HTMLButtonElement>("[data-trace-row]")[next]?.focus();
            }}
            className={cn("relative grid w-full grid-cols-[256px_minmax(0,1fr)] items-center pr-4 text-left enabled:cursor-pointer hover:bg-fg-grey-50/75 focus-visible:outline-offset-[-2px] aria-pressed:bg-fg-grey-100/75", size === "sm" ? "h-7" : "h-[30px]")}>
              <span className="flex h-full min-w-0 items-center gap-1.5 pr-3.5" style={{ paddingLeft: 30 + indent }}>
                {Array.from({ length: indent / 14 }, (_, j) => <span key={j} aria-hidden className="absolute inset-y-0 w-px bg-fg-grey-200" style={{ left: 17 + j * 14 }} />)}
                <span aria-hidden className="mr-0.5 grid size-5 shrink-0 place-items-center rounded-[5px] ring-1 ring-inset ring-fg-grey-200">{span.icon ?? <Icon size={13} />}</span>
                <span className={cn("truncate", (parent || span.kind==="agent") && "font-medium", labelTracking(span.name), error && "text-fg-red")}>{span.name}</span>
                {span.detail && <span className="truncate text-xs leading-5 text-fg-grey-700">{span.detail}</span>}
                {folded && <span ref={traceEffect} data-effect="pop" className="shrink-0 rounded bg-fg-grey-100 px-1 text-xs text-fg-grey-700">+{group.count}</span>}
                {error && <DangerTriangleLinear size={14} className="ml-auto shrink-0 text-fg-red" />}
                {active && <svg aria-hidden viewBox="0 0 24 24" className="ml-auto size-3 shrink-0 motion-safe:animate-spin motion-safe:[animation-duration:900ms]" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="8.5" opacity=".25"/><path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5" strokeLinecap="round"/>
                </svg>}
              </span>
              <span className="relative h-3.5">
                {(right > left || (active && right === left && left < 100)) && <span ref={traceEffect} data-effect="grow" data-delay={delay+60} className={cn("absolute inset-y-0 rounded-[4px] ring-1 ring-inset ring-current/10 motion-safe:transition-[left,width,background-color] motion-safe:duration-[240ms]", error ? "bg-fg-red-50 text-fg-red" : SPAN_COLOR[span.kind])}
                  style={{ left: left + "%", width: Math.min(100 - left, Math.max(.6, right - left)) + "%" }}>
                  {active && <span ref={traceEffect} data-effect="sweep" className="absolute inset-0 rounded-[4px] bg-[linear-gradient(90deg,transparent,currentColor,transparent)] bg-size-[60px_100%] bg-no-repeat opacity-15" />}
                </span>}
                {folded && spans.slice(index + 1, index + 1 + group.count).map(child => {
                  const x = Math.max(left, (child.start - start) / width * 100);
                  const x2 = Math.min(right, (end(child) - start) / width * 100);
                  return x2 > x && <span key={child.id} aria-hidden className={cn("absolute inset-y-1 rounded-sm", child.status === "error" ? "bg-fg-red" :
                    child.kind === "tool" ? "bg-fg-green-500/60" : child.kind === "llm" ? "bg-fg-violet-500/60" : "bg-fg-grey-400")}
                    style={{ left: x + "%", width: (x2 - x) + "%" }} />;
                })}
                {(right > left || (active && right === left && left < 100)) && <span className={cn("absolute top-1/2 flex -translate-y-1/2 items-center gap-1.5 rounded px-1 text-xs leading-[18px] whitespace-nowrap tabular-nums motion-safe:transition-[left,right] motion-safe:duration-[240ms]", folded && "bg-background/95", error ? "text-fg-red" : "text-fg-grey-700")}
                  style={right < (slow ? 52 : group.cost ? 66 : 80) ? { left: right + "%" } : { right: (100 - right) + "%" }}>
                  <TraceAmount live={active}>{info}</TraceAmount>
                  {slow && <span ref={traceEffect} data-effect="pop" className="rounded bg-fg-grey-100 px-1 text-fg-black">{text("最慢","Slowest")}</span>}
                </span>}
              </span>
            </button>
          </li>;
        })}</ul>
        {live && start + width >= total && <div aria-hidden className="pointer-events-none absolute inset-y-0 right-4 left-64">
          <span className="absolute inset-y-0 w-px bg-foreground/40 motion-safe:transition-[left] motion-safe:duration-200" style={{ left: (elapsedTime - start) / width * 100 + "%" }}><span className="absolute top-[27px] -left-[2.5px] size-1.5 rounded-full bg-foreground ring-1 ring-background" /></span>
        </div>}
      </div>
    </div>
    {current && <div role="status" className="grid gap-1 border-t border-fg-grey-200 px-4 py-3 [overflow-wrap:anywhere]">
      <strong className={current.status === "error" ? "text-fg-red" : undefined}>{current.name} · {current.status === "error" ? text("失败", "Failed") : pick(locale, SPAN_LABEL[current.kind].zh, SPAN_LABEL[current.kind].en)}</strong>
      <span>{elapsed(current.start)} – {elapsed(end(current))} · {formatTokens(current.tokens ?? 0)} tokens · {current.cost === undefined ? "—" : formatCost(current.cost, currency)}</span>
    </div>}
  </section>;
}

/* ───────────────────────── AgentTree ───────────────────────── */

export type TreeAgentStatus = "running" | "waiting" | "done" | "failed" | "idle";

export type TreeAgent = {
  id: string;
  name: string;
  role?: string;
  model?: string;
  detail?: string;
  status: TreeAgentStatus;
  /** What it is doing right now. */
  activity?: string;
  cost?: number;
  duration?: number;
  avatar?: ReactNode;
  toolMarks?: ReactNode[];
  children?: TreeAgent[];
};

export type AgentTreeProps = {
  /** Motion preference for the branching tree layout. */
  motion?: import("../../../lib/motion").MotionPreference;
  root: TreeAgent;
  collapsed?: string[];
  defaultCollapsed?: string[];
  onCollapsedChange?: (ids: string[]) => void;
  layout?: "list" | "tree";
  onAction?: (agent: TreeAgent, action: "approve" | "reject" | "retry" | "dismiss") => void;
  selectedId?: string;
  onSelect?: (id: string) => void;
  currency?: string;
  locale?: AgentLocale;
  className?: string;
};

const TREE_STATUS: Record<TreeAgentStatus, { zh: string; en: string; tone: AgentTone }> = {
  running: { zh: "运行中", en: "Running", tone: "blue" },
  waiting: { zh: "等你", en: "Needs you", tone: "yellow" },
  done: { zh: "完成", en: "Done", tone: "green" },
  failed: { zh: "失败", en: "Failed", tone: "red" },
  idle: { zh: "待命", en: "Idle", tone: "grey" },
};

const branchCost = (agent: TreeAgent): number => (agent.cost ?? 0) + (agent.children ?? []).reduce((sum, child) => sum + branchCost(child), 0);

function TreeNode({ agent, root, selectedId, onSelect, currency, locale, onAction, layout }: Omit<AgentTreeProps, "root" | "locale"> & { agent: TreeAgent; root?: boolean; locale: AgentLocale }) {
  const [open, setOpen] = useState(false);
  const tree = layout === "tree";
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const actions = agent.status === "waiting" ? (["approve", "reject"] as const) : agent.status === "failed" ? (["retry", "dismiss"] as const) : [];
  const labels = { approve: text("批准", "Approve"), reject: text("拒绝", "Reject"), retry: text("重试", "Retry"), dismiss: text("忽略", "Dismiss") };
  const [folded, setFolded] = useState(false);
  const branch = useRef<HTMLLIElement>(null);
  useLayoutEffect(() => {
    const list = branch.current?.parentElement;
    if (!root || !tree || !list) return;
    list.scrollLeft = (list.scrollWidth - list.clientWidth) / 2;
  }, [root, tree, folded, agent.id]);
  const children = agent.children ?? [];
  const total = branchCost(agent);
  const selected = selectedId === agent.id;
  const trigger = (
    <button type="button" disabled={!onSelect && !onAction && !agent.detail} aria-pressed={selected} onClick={() => onSelect?.(agent.id)} className={cn("flex min-w-0 flex-1 items-center gap-3 text-left", tree && "flex-col items-start gap-1")}>
      <span className={cn("size-8 shrink-0 items-center justify-center rounded-xl", tree ? "hidden" : "flex", root ? "bg-accent text-accent-foreground" : "bg-accent-soft text-accent")}><StarsLinear size={16} /></span>
      <span className="flex min-w-0 max-w-full flex-1 flex-col">
        <span className="flex min-w-0 items-baseline gap-2"><span className="min-w-0 truncate text-sm font-medium text-fg-black">{agent.name}</span>{!tree && agent.role && <span className="hidden shrink-0 text-xs text-fg-grey-500 @[22rem]:inline">{agent.role}</span>}</span>
        {agent.model && <span className="truncate text-xs text-fg-grey-600">{agent.model}</span>}
        {agent.activity && <span key={agent.activity} className={cn("forge-fade-up truncate text-xs text-fg-grey-700", agent.status === "running" && "forge-text-shimmer")}>{agent.activity}</span>}
      </span>
      <span className={cn("flex shrink-0 flex-col items-end gap-0.5", tree && "items-start")}>
        <SoftBadge tone={TREE_STATUS[agent.status].tone}>{pick(locale, TREE_STATUS[agent.status].zh, TREE_STATUS[agent.status].en)}</SoftBadge>
        {(total > 0 || agent.duration !== undefined) && (
          <span className="text-xs tabular-nums text-fg-grey-500" title={children.length ? pick(locale, "含子智能体", "Including sub-agents") : undefined}>
            {[total > 0 ? formatCost(total, currency) : "", agent.duration !== undefined ? formatDuration(agent.duration, locale) : ""].filter(Boolean).join(" · ")}
          </span>
        )}
      </span>
    </button>
  );
  return (
    <li ref={branch} className={cn("relative flex flex-col", tree ? "items-center" : "@container", !root && !tree && "before:absolute before:-left-4 before:top-6 before:h-px before:w-4 before:bg-fg-grey-200")}>
      <Disclosure open={!folded} onOpenChange={next => setFolded(!next)} className="contents">
      <div className={cn("flex min-w-0 items-center gap-3 rounded-2xl bg-background px-3 py-2.5 outline outline-1 outline-offset-[-1px] transition-colors", tree && "relative w-[clamp(10rem,32cqw,12rem)] items-start", selected ? "outline-accent shadow-[0_0_0_3px_var(--accent-soft)]" : "outline-fg-grey-200 hover:outline-fg-grey-300")}>
        {agent.detail || onAction ? <AnchoredPanel label={agent.name} open={open} onOpenChange={setOpen} align="center" trigger={trigger}>
          <div className={cn(popover, "w-72 max-w-[calc(100vw-2rem)] space-y-2 text-sm")}>
            <strong>{agent.name}</strong>
            <p className="text-xs text-fg-grey-600">{[agent.model, agent.role, formatCost(total, currency), agent.duration !== undefined && formatDuration(agent.duration, locale)].filter(Boolean).join(" · ")}</p>
            <p>{agent.detail ?? agent.activity}</p>
            {onAction && <div className="flex gap-3">{actions.map(action => <button key={action} type="button"
              className={cn("cursor-pointer text-fg-blue", action === "reject" && "text-fg-red")}
              onClick={() => { setOpen(false); onAction(agent, action); }}>{labels[action]}</button>)}</div>}
          </div>
        </AnchoredPanel> : trigger}
        {children.length > 0 && (
          <DisclosureTrigger aria-label={folded ? pick(locale, "展开", "Expand") : pick(locale, "折叠", "Collapse")} className={iconAction}>
            <AltArrowDownLinear size={14} className={cn("transition-transform", folded && "-rotate-90")} />
          </DisclosureTrigger>
        )}
      </div>
      {children.length > 0 && (!tree || !folded) && (
        <DisclosurePanel motion={tree ? "none" : "auto"} className={tree ? "w-max px-1 pb-1" : undefined}>
        <ul className={tree ? "relative mt-4 flex gap-4 border-t border-fg-grey-300 pt-4 before:absolute before:-top-4 before:left-1/2 before:h-4 before:border-l before:border-fg-grey-300 [&>li]:before:absolute [&>li]:before:-top-4 [&>li]:before:h-4 [&>li]:before:border-l [&>li]:before:border-fg-grey-300" : "relative ml-7 flex flex-col gap-2 pl-4 pt-2 before:absolute before:bottom-6 before:left-0 before:top-0 before:w-px before:bg-fg-grey-200"}>
          {children.map(child => <TreeNode key={child.id} agent={child} selectedId={selectedId} onSelect={onSelect} onAction={onAction} layout={layout} currency={currency} locale={locale} />)}
        </ul>
        </DisclosurePanel>
      )}
      </Disclosure>
    </li>
  );
}

function BranchGroup({children,className}:{children:ReactNode;className:string}) {
  const visible=useIsPresent();
  return <animated.ul role="group" inert={!visible || undefined} aria-hidden={!visible || undefined} className={className}
    exit={{opacity:0,y:-6,scale:.98}} transition={{duration:.28,ease:[.32,.72,.24,1]}}>{children}</animated.ul>;
}

function enterBranch(node: HTMLDivElement | null) {
  if (!node?.animate) return;
  const animation=node.animate([{opacity:0,transform:"translateY(6px) scale(.98)"},{opacity:1,transform:"none"}],
    {duration:360,easing:"cubic-bezier(.32,.72,.24,1)"});
  return ()=>animation.cancel();
}

function BranchTree({root,motion="auto",selectedId,onSelect,onAction,collapsed,defaultCollapsed=[],onCollapsedChange,currency,locale="zh",className}:AgentTreeProps) {
  const reduced=useReducedMotion(motion);
  const [local,setLocal]=useState(defaultCollapsed);
  const folded=collapsed ?? local;
  const [panel,show]=useState<string>();
  const [origin,remember]=useState<HTMLButtonElement>();
  const text=(zh:string,en:string)=>pick(locale,zh,en);
  const collect=(agent:TreeAgent):TreeAgent[]=>[agent,...(agent.children ?? []).flatMap(collect)];
  const agents=collect(root);
  const waiting=agents.filter(a=>a.status==="waiting");
  const failed=agents.filter(a=>a.status==="failed");
  const running=agents.filter(a=>a.status==="running").length;
  const matches=panel==="waiting" ? waiting : panel==="failed" ? failed : agents.filter(a=>"agent-"+a.id===panel);
  const summary=useRef<HTMLHeadingElement>(null);
  const close=(action=false)=>{
    show(undefined);
    const removed=action && (panel==="waiting" || panel==="failed") && matches.length===1;
    (removed ? summary.current : origin)?.focus({preventScroll:true});
  };
  const trigger=(key:string)=>({
    "aria-haspopup":"dialog" as const,"aria-expanded":panel===key,
    onClick:(e:React.MouseEvent<HTMLButtonElement>)=>{
      if(panel===key){show(undefined);return;}
      remember(e.currentTarget);
      show(key);
    }
  });
  const edges:React.ComponentProps<typeof AgentLinks>["edges"]=[];
  function branch(agent:TreeAgent,depth:number):ReactNode {
    const children=agent.children ?? [],open=!folded.includes(agent.id);
    const state=TREE_STATUS[agent.status],label=text(state.zh,state.en);
    const active=agent.status==="running";
    const foldName=(open ? text("折叠","Collapse") : text("展开","Expand"))+" "+agent.name;
    const price=branchCost(agent);
    const key="agent-"+agent.id;
    const toggle=()=>{
      const next=open ? [...folded,agent.id] : folded.filter(id=>id!==agent.id);
      setLocal(next);
      onCollapsedChange?.(next);
    };
    const groupClass=cn("mt-3 grid gap-3 pl-6",depth===0 && "@[560px]:mt-10 @[560px]:flex @[560px]:justify-center @[560px]:gap-2 @[560px]:pl-0 @[560px]:[&>li]:basis-[248px]",depth===1 && "@[560px]:pl-8");
    if(open)for(const child of children)edges.push({from:agent.id,to:child.id,horizontal:depth>0,color:child.status==="running" ? "text-fg-grey-600" : "text-fg-grey-400",revision:reduced ? undefined : child.id});
    const nested=open && children.length ? children.map(c=>branch(c,depth+1)) : null;
    return <li key={agent.id} role="treeitem" aria-selected={agent.id===selectedId} aria-label={agent.name+" · "+label} aria-expanded={children.length ? open : undefined} className="min-w-0">
      <div data-link-node={agent.id} className={cn("relative h-28",depth===0 && "mx-auto @[560px]:right-4 @[560px]:max-w-[216px]",depth===1 && "@[560px]:mr-8")}>
        <div ref={reduced ? undefined : enterBranch} data-status={agent.status} className={cn("relative h-full rounded-lg bg-background px-2.5 py-2 text-xs shadow-xs ring-1 ring-fg-grey-200 hover:ring-fg-grey-400 motion-safe:transition-shadow motion-safe:duration-200",selectedId===agent.id && "ring-foreground")}>
        <button type="button" {...trigger(key)} data-branch-hit="" onKeyDown={event=>{
          const item=event.currentTarget.closest('[role="treeitem"]');
          const tree=item?.closest('[role="tree"]');
          if (!item || !tree) return;
          const hits=Array.from(tree.querySelectorAll<HTMLButtonElement>("[data-branch-hit]")).filter(node=>!node.closest("[inert]"));
          const index=hits.indexOf(event.currentTarget);
          const target={Home:0,End:hits.length-1,ArrowDown:index+1,ArrowUp:index-1}[event.key];
          if (target!==undefined) {
            event.preventDefault();
            hits[target]?.focus();
          } else if (event.key==="ArrowRight") {
            event.preventDefault();
            if (children.length) {
              if (open) hits[index+1]?.focus();
              else toggle();
            }
          } else if (event.key==="ArrowLeft") {
            event.preventDefault();
            if (children.length && open) toggle();
            else item.parentElement?.closest('[role="treeitem"]')?.querySelector<HTMLButtonElement>("[data-branch-hit]")?.focus();
          }
        }} aria-pressed={selectedId===agent.id} onClick={e=>{onSelect?.(agent.id);trigger(key).onClick(e);}} className="block w-full text-left after:absolute after:inset-0">
          <span className="flex h-9 items-start gap-2">
            <span className="mt-[7px] grid size-[22px] shrink-0 place-items-center rounded-md bg-background text-fg-grey-700 shadow-xs ring-1 ring-inset ring-fg-grey-200">{agent.avatar ?? <AgentMark/>}</span>
            <span className="mr-auto min-w-0"><strong title={agent.name} className={cn("block truncate text-[13px] leading-4 font-medium",labelTracking(agent.name))}>{agent.name}</strong><span title={agent.model ?? agent.role} className={cn("mt-0.5 block truncate leading-[18px] text-fg-grey-700",agent.model ? "text-[11px]" : "text-xs")}>{agent.model ?? agent.role}</span></span>
            <span className={cn("flex shrink-0 items-center gap-1 rounded px-1.5 text-xs leading-[18px] font-medium",labelTracking(label),active ? "bg-fg-grey-100 text-fg-black" : agent.status==="failed" ? "bg-fg-red-50 text-fg-red" : agent.status==="waiting" ? "bg-fg-yellow-50 text-fg-yellow-700" : agent.status==="done" ? "bg-fg-green-50 text-fg-green-700" : "bg-fg-grey-100 text-fg-grey-600")}>
              {active ? <i className="size-3 rounded-full border border-t-transparent motion-safe:animate-[spin_900ms_linear_infinite]"/> : agent.status==="done"?<span aria-hidden>✓</span>:agent.status==="failed"?<DangerTriangleLinear aria-hidden size={12}/>:agent.status==="waiting"?<ClockCircleLinear aria-hidden size={12}/>:null}{label}
            </span>
          </span>
          <span className="my-0.5 line-clamp-2 h-9 leading-[18px] wrap-anywhere text-fg-grey-700" title={agent.activity ?? agent.detail}>
            {agent.toolMarks?.map((tool,i)=><span key={i} className="inline-flex size-4 items-center justify-center rounded align-middle bg-background ring-1 ring-inset ring-fg-grey-200">{tool}</span>)} {agent.activity ?? agent.detail}
          </span>
          <span className="block truncate pr-8 text-[11px] leading-5 text-fg-grey-700 tabular-nums">
            <span className={cn("font-medium text-fg-black",active && !reduced && "forge-text-shimmer [animation-duration:1100ms]!")}>{formatCost(price,currency)}</span>{agent.duration!=null && " · "+formatDuration(agent.duration,locale)}
          </span>
        </button>
        {!!children.length && <button type="button" aria-expanded={open} aria-label={foldName} className="absolute right-2 bottom-1.5 flex min-h-6 items-center gap-1 rounded px-1 text-fg-grey-700 hover:bg-fg-grey-100 motion-safe:transition-colors motion-safe:duration-[160ms]" onClick={toggle}><span className="sr-only">{open?text("折叠","Collapse"):text("展开","Expand")}</span>{open ? children.length : "+"+(collect(agent).length-1)}<AltArrowDownLinear size={12} className={cn("motion-safe:transition-transform motion-safe:duration-[220ms]",!open && "-rotate-90")}/></button>}
      </div>
      </div>
      {children.length>0 && (reduced || typeof Element==="undefined" || typeof Element.prototype.animate!=="function"
        ? nested && <ul role="group" className={groupClass}>{nested}</ul>
        : <AnimatePresence initial={false}>{nested && <BranchGroup key={agent.id} className={groupClass}>{nested}</BranchGroup>}</AnimatePresence>)}
    </li>;
  }
  const tree=branch(root,0);
  return <section data-motion={reduced ? "none" : "auto"} className={cn("forge-surface-card @container relative mx-auto w-full min-w-0 max-w-[760px] text-xs",className)} onKeyDown={e=>{if(panel && e.key==="Escape")close();}}>
    <header className="mb-4 flex flex-wrap items-center gap-2 leading-5">
      <h3 ref={summary} tabIndex={-1} className="mr-auto flex items-center gap-2 text-[13px] font-medium"><svg aria-hidden width="16" height="14" viewBox="0 0 16 14" fill="currentColor"><path d="M7 1Q8 5 12 6Q8 7 7 11Q6 7 2 6Q6 5 7 1Z"/><circle cx="12" cy="11" r="1" opacity=".55"/></svg><span className={labelTracking(text("智能体","Agents"))}>{text("智能体","Agents")}</span></h3>
      <div aria-live="polite" className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-fg-grey-700">
        <span>{agents.length}{text(" 个智能体"," agents")}</span>
        {!!running && <span className="text-fg-black">{running}{text(" 运行中"," running")}</span>}
        {!!waiting.length && <button type="button" {...trigger("waiting")} className="-my-px inline-flex h-[22px] items-center gap-0.5 rounded-[5px] bg-fg-yellow-50 pr-1 pl-[7px] font-medium text-fg-yellow-700 hover:brightness-95 motion-safe:transition-colors motion-safe:duration-[160ms]">{waiting.length}{text(" 待确认"," need you")}<AltArrowDownLinear aria-hidden size={12}/></button>}
        {!!failed.length && <button type="button" {...trigger("failed")} className="-my-px inline-flex h-[22px] items-center gap-0.5 rounded-[5px] bg-fg-red-50 pr-1 pl-[7px] font-medium text-fg-red hover:brightness-95 motion-safe:transition-colors motion-safe:duration-[160ms]">{failed.length}{text(" 失败"," failed")}<AltArrowDownLinear aria-hidden size={12}/></button>}
        <span className={cn("font-medium text-fg-black tabular-nums",!!running && !reduced && "forge-text-shimmer [animation-duration:1100ms]!")}>{formatCost(branchCost(root),currency)}</span>
      </div>
    </header>
    <div className="relative"><ul role="tree" aria-label={text("智能体分工","Agent tree")}>{tree}</ul><AgentLinks key={reduced ? "static" : "animated"} durationMs={420} branches ports edges={edges}/></div>
    {panel && matches.length>0 && <div key={panel} role="dialog" aria-label={matches[0].name} className="absolute inset-x-1 top-8 z-10 mx-auto max-h-72 max-w-xs space-y-3 overflow-auto rounded-xl bg-background p-3 shadow-lg ring-1 ring-fg-grey-200 motion-safe:animate-[forge-fade-up_280ms_ease-out]">
      <button type="button" className="float-end size-6" aria-label={text("关闭","Close")} autoFocus={!onAction || !["waiting","failed"].includes(matches[0].status)} onClick={()=>close()}>×</button>
      {matches.map((agent,i)=>{
        const pending=agent.status==="waiting";
        return <div key={agent.id} className="space-y-0.5 leading-[18px] wrap-anywhere"><strong className={cn("text-[13px] font-medium",labelTracking(agent.name))}>{agent.name}</strong><p>{agent.detail ?? agent.activity}</p>
          <p className="text-fg-grey-600">{[agent.model,agent.role,formatCost(branchCost(agent),currency)].filter(Boolean).join(" · ")}</p>
          {onAction && (pending || agent.status==="failed") && <div className={cn("flex gap-3 pt-1.5",labelTracking(text("操作","Actions")))}>
            <button type="button" autoFocus={!i} className="rounded bg-foreground px-2 py-1 text-background" onClick={()=>{close(true);onAction(agent,pending?"approve":"retry");}}>{pending?text("批准","Approve"):text("重试","Retry")}</button>
            <button type="button" onClick={()=>{close(true);onAction(agent,pending?"reject":"dismiss");}}>{pending?text("拒绝","Reject"):text("忽略","Dismiss")}</button>
          </div>}
        </div>;
      })}
    </div>}
  </section>;
}

/** Who started whom: an orchestrator and its sub-agents as a live tree, with status, time and cost rolling up each branch. */
export function AgentTree(props: AgentTreeProps) {
  if(props.layout==="tree")return <BranchTree {...props}/>;
  const {root,selectedId,onSelect,onAction,layout,currency,locale="zh",className}=props;
  return <ul aria-label={pick(locale, "智能体", "Agents")} className={cn("flex flex-col tracking-fg", className)}><TreeNode root agent={root} selectedId={selectedId} onSelect={onSelect} onAction={onAction} layout={layout} currency={currency} locale={locale} /></ul>;
}

/* ───────────────────────── AgentLanes ───────────────────────── */

export type LaneBlock = {
  id: string;
  laneId: string;
  /** Id of the upstream block that handed this task over. */
  fromId?: string;
  title: string;
  description?: ReactNode;
  tools?: ReactNode;
  /** Milliseconds since the run began. */
  start: number;
  /** Omit while it is still running; it then grows to `now`. */
  end?: number;
  status: "running" | "waiting" | "done" | "failed";
};

export type AgentLanesProps = {
  lanes: { id: string; name: string; model?: string; icon?: ReactNode }[];
  blocks: LaneBlock[];
  /** Milliseconds since the run began. */
  now: number;
  /** Fixed timeline window in milliseconds. It follows now once the run exceeds this duration. */
  duration?: number;
  windowControls?: ReactNode;
  onDecision?: (id: string, approved: boolean) => void;
  onSelect?: (id: string) => void;
  title?: ReactNode;
  locale?: AgentLocale;
  size?: "md" | "sm";
  motion?: import("../../../lib/motion").MotionPreference;
  className?: string;
};

const LANE_STYLE: Record<LaneBlock["status"], string> = {
  running: "bg-fg-black/[0.09] text-fg-black border-r-2 border-fg-black",
  waiting: "bg-fg-yellow-500/15 text-fg-yellow-800",
  done: "bg-fg-black/[0.055] text-fg-grey-800",
  failed: "bg-fg-red/10 text-fg-red",
};

/** Where every agent is right now: one lane per agent, tasks as blocks growing into "now". */
export function AgentLanes({ lanes, blocks, now, duration, windowControls, onDecision, onSelect, title, locale = "zh", size = "md", motion = "auto", className }: AgentLanesProps) {
  const span = duration && duration > 0 ? duration : Math.max(1, now, ...blocks.map(block => block.end ?? now));
  const start = Math.max(0, now - span);
  const elapsed = now - start;
  const position = (value: number) => `${(value / span) * 100}%`;
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const visible = blocks.filter(block => block.start <= now && (block.end == null || block.end > start || block.start === start)
    && lanes.some(lane => lane.id === block.laneId));
  const running = visible.filter(b => b.status === "running").length;
  const waiting = visible.filter(b => b.status === "waiting").length;
  const [review, setReview] = useState<string>();
  const request = visible.find(b => b.id === review);
  const origin = useRef<HTMLButtonElement>(null);
  const panel = useId();
  const row = size === "sm" ? 42 : 50.4;
  const anchor = request ? lanes.findIndex(lane => lane.id === request.laneId) : -1;
  const above = anchor >= lanes.length / 2;
  const labels = { running: t("运行中", "Running"), done: t("已完成", "Done"), waiting: t("待你确认", "Needs you"), failed: t("失败", "Failed") };
  function close() {
    setReview(undefined);
    origin.current?.focus();
  }
  const handoffs = visible.flatMap(target => {
    const source = visible.find(b => b.id === target.fromId);
    if (!source || source.end == null || source.end > now || target.start < start) return [];
    const i = lanes.findIndex(l => l.id === source.laneId);
    const j = lanes.findIndex(l => l.id === target.laneId);
    if (i < 0 || j < 0) return [];
    const x = (source.end - start) / span * 1000, u = (target.start - start) / span * 1000;
    const y = (i + .5) * row, v = (j + .5) * row;
    return [{ id: target.id, live: target.status === "running", path: `M${x} ${y} C${x+24} ${y} ${u-24} ${v} ${u} ${v}` }];
  });
  const time = (ms: number) => ms === 0 ? "0" : ms >= 60000 && ms % 60000 === 0 ? ms / 60000 + t("分", "m") : formatDuration(ms, locale);
  const info = (b: LaneBlock) => [lanes.find(l => l.id === b.laneId)?.name, b.title, labels[b.status], time(Math.max(0, Math.min(b.end ?? now, now) - b.start))].join(" · ");
  const [controlsOpen, setControlsOpen] = useState(false);
  const windowLabel = duration && elapsed === span ? t("最近 ", "Last ") + time(span) : time(span);
  const windowClass = "ml-auto shrink-0 rounded-[6px] bg-fg-black/5 px-2 py-0.5 font-medium tabular-nums";
  const heading = title ?? t("助手", "Agents");
  const decisionClass = cn("cursor-pointer rounded-md px-3 py-1.5 focus-visible:outline-2 motion-safe:transition-colors", locale === "zh" && "tracking-[0.04em]");
  return <section data-motion={motion} className={cn("@container relative mx-auto w-full max-w-[760px] min-w-0 rounded-[10px] bg-background text-fg-black shadow-xs ring-1 ring-inset ring-fg-grey-200", motion === "none" && "[&_*]:animate-none! [&_*]:transition-none!", className)}
    onKeyDown={e => { if (request && e.key === "Escape") { e.stopPropagation(); close(); } }}>
    <header className="flex min-h-[50.9px] flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-fg-grey-200 px-4 py-2 text-xs text-fg-grey-700">
      <h3 className={cn("flex min-w-0 items-center gap-2.5 text-[13px] leading-5 font-medium text-fg-black wrap-anywhere", labelTracking(heading))}><StarsLinear size={16} className="shrink-0" />{heading}</h3>
      <span className="flex items-center gap-1.5 tabular-nums"><span aria-hidden className={cn("size-1.5 rounded-full", running ? "bg-fg-black motion-safe:animate-[pulse_1600ms_ease-in-out_infinite]" : "bg-fg-grey-400")} />{running} {labels.running}</span>
      <span role="status" className={waiting ? "flex items-center gap-1.5 text-fg-yellow-800 tabular-nums" : "sr-only"}>
        <span aria-hidden className="size-1.5 rounded-full bg-fg-yellow-700" />{waiting} {labels.waiting}
      </span>
      {windowControls ? <AnchoredPanel open={controlsOpen} onOpenChange={setControlsOpen} label={windowLabel}
        trigger={<button type="button" className={cn(windowClass,"cursor-pointer hover:bg-fg-black/10 focus-visible:outline-2")}>{windowLabel}</button>}
        className="flex flex-wrap items-center gap-1 p-1">{windowControls}</AnchoredPanel>
        : <span className={windowClass}>{windowLabel}</span>}
    </header>
    <div className="relative pt-[27.3px] pr-[16.8px] pb-[12.6px] [--names:48px] @min-[520px]:[--names:176.4px]">
      <div aria-hidden className="pointer-events-none absolute top-[27.3px] right-[16.8px] bottom-[12.6px] left-[var(--names)]">
        {[1, 2, 3, 4, 5].map(i => {
          const offset = span*i/6 - elapsed;
          if (Math.abs(offset) < span/10) return null;
          return <span key={i} className={cn("absolute inset-y-0 w-px bg-fg-grey-200/50", i % 2 === 1 && "@max-[520px]:hidden")} style={{ left: position(span*i/6) }}>
            <span className="absolute -top-[22px] -translate-x-1/2 text-[11px] leading-[14px] whitespace-nowrap text-fg-grey-700 tabular-nums">{offset < 0 ? "−" : "+"}{time(Math.round(Math.abs(offset)))}</span>
          </span>;
        })}
        <span className={cn("absolute -top-[22px] whitespace-nowrap rounded bg-fg-black/[0.07] px-1 text-[10.5px] leading-[14px] font-medium text-fg-black", elapsed > span*.8 ? "-translate-x-full" : elapsed > span*.2 && "-translate-x-1/2")} style={{ left: position(elapsed) }}>{t("现在", "now")}</span>
      </div>
      {handoffs.length > 0 && <div className="pointer-events-none absolute top-[27.3px] right-[16.8px] left-[var(--names)]" style={{ height: lanes.length * row }}>
        <svg aria-hidden className="size-full" viewBox={`0 0 1000 ${lanes.length * row}`} preserveAspectRatio="none">
          {handoffs.map(edge => <path key={edge.id} d={edge.path} fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" className={cn("motion-reduce:[stroke-dashoffset:0]!", edge.live ? "text-fg-grey-700" : "text-fg-grey-400")}>
            {edge.live && motion !== "none" && <animate attributeName="stroke-dashoffset" from="0" to="-6" dur="900ms" repeatCount="indefinite" />}
          </path>)}
        </svg>
      </div>}
      {lanes.map(lane => {
        const tasks = visible.filter(b => b.laneId === lane.id);
        const pending = tasks.some(b => b.status === "waiting");
        const idle = !pending && !tasks.some(b => b.status === "running");
        return <div key={lane.id} className="group/lane relative flex items-center rounded-md hover:bg-fg-black/[0.025] focus-within:bg-fg-black/[0.025] motion-safe:transition-colors motion-safe:duration-[240ms]" style={{ height: row }}>
          <div className="flex w-[var(--names)] shrink-0 items-center gap-2.5 px-3 @min-[520px]:pl-4" title={lane.name}>
            <span className="grid size-6 shrink-0 place-items-center rounded-[6px] @min-[520px]:size-[25.2px] ring-1 ring-inset ring-fg-grey-200">{lane.icon ?? <AgentMark />}</span>
            <span className="min-w-0 text-[13px] font-medium @max-[520px]:sr-only">
              <span className="flex items-center leading-[21px]">
                <span className={cn("truncate", labelTracking(lane.name))}>{lane.name}</span>
                <span aria-hidden={!idle && !pending} className={cn("grid shrink-0 motion-safe:transition-[grid-template-columns,margin-left,opacity] motion-safe:duration-[320ms,320ms,220ms]", idle || pending ? "ml-1 grid-cols-[1fr] opacity-100" : "grid-cols-[0fr] opacity-0")}>
                  <span className="overflow-hidden"><span className={cn("block rounded px-1 text-[11px] leading-4 whitespace-nowrap", locale === "zh" && "tracking-[0.04em]", pending ? "bg-fg-yellow-500/10 text-fg-yellow-800" : "bg-fg-black/5 text-fg-grey-700")}>{pending ? labels.waiting : t("空闲", "Idle")}</span></span>
                </span>
              </span>
              <span className="block truncate text-xs leading-[16.8px] font-normal text-fg-grey-700">{lane.model}</span>
            </span>
          </div>
          <ul aria-label={lane.name} className="relative h-full min-w-0 flex-1 border-b border-fg-grey-200/50">
            {tasks.map(block => {
              const actionable = block.status === "waiting" && !!onDecision;
              const enabled = !!onSelect || actionable;
              const left = Math.max(0, block.start - start);
              const right = Math.min(block.end ?? now, now) - start;
              const width = Math.max(0,right - left);
              return <li key={block.id}>
                <button type="button" data-task={block.id} data-status={block.status} disabled={!enabled} aria-label={info(block)} title={info(block)}
                  aria-haspopup={enabled ? "dialog" : undefined} aria-expanded={enabled ? block.id === review : undefined}
                  aria-controls={block.id === review ? panel : undefined}
                  onClick={e => {
                    origin.current = e.currentTarget;
                    setReview(review === block.id ? undefined : block.id);
                    if (!actionable) onSelect?.(block.id);
                  }}
                  className={cn("@container/task absolute top-1/2 flex h-[29.4px] -translate-y-1/2 items-center gap-1.5 overflow-hidden rounded-[6px] px-2 text-left text-xs font-medium enabled:cursor-pointer enabled:hover:ring-1 focus-visible:outline-2 aria-expanded:ring-1 motion-safe:transition-[left,width,background-color,color] motion-safe:duration-300 motion-safe:ease-linear", LANE_STYLE[block.status],
                    block.status === "running" && "bg-[linear-gradient(100deg,transparent_35%,var(--background)_50%,transparent_65%)] bg-size-[200%_100%] motion-safe:animate-[forge-shimmer_2200ms_ease-in-out_infinite]") }
                  style={{ left: left > span*.85 ? `min(${position(left)}, calc(100% - 1.5rem))` : position(left), width: position(width), minWidth: "1.5rem" }}>
                  <span aria-hidden className="hidden shrink-0 items-center gap-1 @min-[80px]/task:flex">{block.tools ?? <AgentMark />}</span>
                  <span dir="auto" className={cn("truncate", labelTracking(block.title))}>{block.title}</span>
                  {block.status === "waiting" && <span aria-hidden className={cn("ml-auto flex shrink-0 items-center gap-1 rounded bg-background px-1.5 text-[11px] leading-[18px] motion-safe:animate-[pulse_1600ms_ease-in-out_infinite] @max-[146px]/task:hidden", labelTracking(labels.waiting))}><DangerTriangleLinear size={12} />{labels.waiting}</span>}
                </button>
              </li>;
            })}
          </ul>
        </div>;
      })}
      {request && <div role="dialog" id={panel} aria-label={request.title}
        onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget) && e.relatedTarget !== origin.current) setReview(undefined); }}
        style={above ? {bottom:12.6+(lanes.length-anchor)*row-6} : {top:27.3+(anchor+1)*row-6}}
        className="absolute right-4 z-10 flex w-[292px] max-w-[calc(100%-32px)] flex-wrap items-center justify-end gap-2 rounded-xl bg-background p-3 text-[13px] leading-[18px] text-fg-black shadow-lg ring-1 ring-fg-grey-200 motion-safe:animate-[forge-fade-up_180ms_ease-out_both]">
        <div className="w-full space-y-0.5 wrap-anywhere">
          <strong className={cn("block pr-6 leading-5 font-medium", labelTracking(request.title))}>{request.title}</strong>
          <div className="text-[12px] leading-[18px] text-fg-grey-700">{request.description ?? info(request)}</div>
        </div>
        {request.status === "waiting" && onDecision && <>
          <button type="button" className={cn(decisionClass, "border border-fg-grey-200 hover:bg-fg-grey-100")} onClick={() => { close(); onDecision(request.id, false); }}>{t("驳回", "Reject")}</button>
          <button type="button" autoFocus className={cn(decisionClass, "bg-foreground text-background hover:bg-foreground/90")} onClick={() => { close(); onDecision(request.id, true); }}>{t("批准", "Approve")}</button>
        </>}
        <button type="button" aria-label={t("关闭", "Close")} autoFocus={request.status !== "waiting" || !onDecision} className="absolute top-2 right-2 size-6 cursor-pointer rounded-md hover:bg-fg-grey-100 focus-visible:outline-2" onClick={close}>×</button>
      </div>}
    </div>
  </section>;
}
