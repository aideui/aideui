/**
 * Interaction pattern adapted from Beautiful UI (MIT, Shane Levine).
 * AideUI rewrite: fg-* tokens + solar-icon-set.
 */

"use client";

import { useId, useState, type ReactNode } from "react";
import { AltArrowDownLinear, CheckCircleLinear, StarsBold, TransferVerticalLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { labelTracking } from "./agent-utils";

export type RecommendationConfidence = "high" | "review" | "none";

export type RecommendationOption = {
  id: string;
  label: string;
  hint?: string;
  confidence?: RecommendationConfidence;
};

const CONFIDENCE_LABEL: Record<RecommendationConfidence, string> = {
  high: "High confidence",
  review: "Needs review",
  none: "No signal",
};

function SignalBars({ confidence, label }: { confidence: RecommendationConfidence; label?: string }) {
  const count = confidence === "high" ? 3 : confidence === "review" ? 1 : 0;
  return (
    <span role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      className={cn("flex shrink-0 items-end gap-0.5", label && (count === 3 ? "text-fg-green-700" : "text-fg-yellow-700"))}>
      {[5, 8, 11].map((height, index) => <span key={height} className={cn("w-[3px] rounded-[1px] motion-safe:transition-colors motion-safe:duration-[260ms]", index < count ? "bg-current" : "bg-fg-grey-300")} style={{ height }} />)}
    </span>
  );
}

export function RecommendationCard({
  title,
  locale = "zh",
  body,
  confidence = "high",
  confidenceLabel,
  alternatives = [],
  selectedAlternativeId,
  recommendedAlternativeId,
  acceptLabel = locale === "zh" ? "接受建议" : "Accept",
  onAccept,
  accepted = false,
  onUndo,
  compact = false,
  onSelectAlternative,
  confidenceLabels,
  alternativesLabel = locale === "zh" ? "其他选项" : "Other options",
  className = "",
}: {
  title: string;
  locale?: "zh" | "en";
  body: ReactNode;
  confidence?: RecommendationConfidence;
  confidenceLabel?: string;
  alternatives?: RecommendationOption[];
  selectedAlternativeId?: string;
  recommendedAlternativeId?: string;
  acceptLabel?: string;
  accepted?: boolean;
  onUndo?: () => void;
  compact?: boolean;
  onAccept?: () => void;
  onSelectAlternative?: (id: string) => void;
  confidenceLabels?: Partial<Record<RecommendationConfidence, string>>;
  alternativesLabel?: string;
  className?: string;
}) {
  const labels = locale === "zh" ? { high: "高置信度", review: "待审核", none: "暂无依据" } : CONFIDENCE_LABEL;
  const [collapsed, setCollapsed] = useState(false);
  const panelId = useId();
  const hidden = compact && collapsed;
  const selectedIndex = Math.max(0, alternatives.findIndex(option => option.id === selectedAlternativeId));
  const isAlternative = recommendedAlternativeId !== undefined && selectedAlternativeId !== undefined && selectedAlternativeId !== recommendedAlternativeId;
  const selectedLabel = alternatives.find(option => option.id === selectedAlternativeId)?.label;
  const signal = confidenceLabel ?? confidenceLabels?.[confidence] ?? labels[confidence];
  const actionLabel = accepted ? (locale === "zh" ? "撤销" : "Undo") : acceptLabel;
  const action = "inline-flex min-h-7 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 @min-[340px]:px-2.5 py-1 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-[background-color,color,box-shadow] motion-safe:duration-[140ms] motion-safe:active:scale-[0.98]";
  const options = alternatives.length > 0 && !accepted ? (
    <div role="radiogroup" aria-label={alternativesLabel} className={cn("flex flex-col", compact
      ? "absolute bottom-full left-0 z-10 -mb-1 max-h-[min(50vh,20rem)] w-[248px] max-w-[90cqw] gap-0.5 overflow-y-auto rounded-[10px] bg-background p-1 shadow-lg ring-1 ring-fg-grey-200 motion-safe:starting:translate-y-1 motion-safe:starting:opacity-0 motion-safe:transition-[opacity,translate] motion-safe:duration-[160ms]"
      : "mt-2 gap-1")}>
      {!compact && <p className="font-medium text-fg-grey-700">{alternativesLabel}</p>}
      {alternatives.map((option, index) => (
        <button
          key={option.id}
          role="radio"
          aria-checked={option.id === selectedAlternativeId}
          title={option.hint}
          tabIndex={index === selectedIndex ? 0 : -1}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
            event.preventDefault();
            const next = event.key === "Home" ? 0 : event.key === "End" ? alternatives.length - 1 : (index + (/Left|Up/.test(event.key) ? -1 : 1) + alternatives.length) % alternatives.length;
            event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
            onSelectAlternative?.(alternatives[next].id);
          }}
          type="button"
          disabled={!onSelectAlternative}
          onClick={event => {
            if (compact) closeMenu(event.currentTarget.closest("details"));
            onSelectAlternative?.(option.id);
          }}
          className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-md py-1.5 pr-2.5 pl-2 text-left hover:bg-fg-grey-50 focus-visible:outline-2 focus-visible:-outline-offset-2 motion-safe:transition-colors motion-safe:duration-[140ms] disabled:cursor-default aria-checked:bg-foreground/5 aria-checked:ring-1 aria-checked:ring-inset aria-checked:ring-foreground/15"
        >
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 font-medium">
              <span dir="auto" className={labelTracking(option.label)}>{option.label}</span>
              {!compact && option.id === selectedAlternativeId && <CheckCircleLinear size={14} className="shrink-0" />}
            </span>
            {!compact && option.hint && <span className="mt-0.5 block text-xs leading-[18px] text-fg-grey-700">{option.hint}</span>}
          </span>
          {compact && option.id === recommendedAlternativeId && <span className="rounded bg-foreground/5 px-1.5 text-xs leading-[18px] text-fg-grey-700">{locale === "zh" ? "推荐" : "Recommended"}</span>}
          {compact && option.confidence && <SignalBars confidence={option.confidence} label={confidenceLabels?.[option.confidence] ?? labels[option.confidence]} />}
          {!compact && option.confidence && <span className="max-w-1/3 text-fg-grey-700">{confidenceLabels?.[option.confidence] ?? labels[option.confidence]}</span>}
        </button>
      ))}
    </div>
  ) : null;
  const heading = <>
    <StarsBold size={16} aria-hidden className="shrink-0" />
    <span dir="auto" className={labelTracking(title)}>{title}</span>
  </>;

  return (
    <section aria-label={title} className={cn("forge-surface-card forge-ask-ai-compact-response @container w-full min-w-0 rounded-[10px] bg-background text-[13px] leading-5 wrap-anywhere text-fg-black ring-1 ring-inset ring-fg-grey-200", compact && "max-w-[440px] shadow-xs", className)}>
      {compact ? (
        <button type="button" aria-expanded={!hidden} aria-controls={panelId} onClick={() => setCollapsed(!collapsed)}
          className="flex w-full cursor-pointer items-center gap-2 rounded-t-[10px] py-3 pr-3 pl-4 text-left font-medium hover:bg-fg-grey-50 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[140ms]">
          {heading}
          <span className="ml-auto text-xs leading-[18px] text-fg-grey-700">{isAlternative && (locale === "zh" ? "备选" : "Alternative")}</span>
          <span className={cn("grid size-5 shrink-0 place-items-center text-fg-grey-700 motion-safe:transition-transform motion-safe:duration-[280ms]", hidden && "-rotate-90")}>
            <AltArrowDownLinear size={16} aria-hidden />
          </span>
        </button>
      ) : <h3 className="flex items-center gap-2 px-4 py-3 text-sm font-medium">{heading}</h3>}
      <div id={panelId} inert={hidden} className={cn("grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-[340ms]", hidden ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]")}>
        <div className="min-h-0 overflow-hidden">
          <div className="px-4 pb-3.5">
            <div key={selectedAlternativeId} dir="auto" className="text-fg-grey-700 motion-safe:starting:translate-y-0.5 motion-safe:starting:opacity-0 motion-safe:transition-[opacity,translate] motion-safe:duration-[360ms] motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)]">{body}</div>
            {!compact && options}
          </div>
        </div>
      </div>
      <footer className="relative flex flex-wrap items-center gap-2 border-t border-fg-grey-200 px-2.5 py-2.5 @min-[340px]:pl-4">
        {(!accepted || compact) && (
          <span title={signal} className="mr-auto flex items-center gap-2 text-xs leading-[18px] text-fg-grey-700">
            <SignalBars confidence={confidence} />
            <span className={labelTracking(signal)}>{signal}</span>
          </span>
        )}
        {accepted && (
          <span role="status" className={cn("flex min-w-0 items-center gap-1.5", !compact && "mr-auto")}>
            <CheckCircleLinear size={16} className="shrink-0" />
            {locale === "zh" ? "已接受" : "Accepted"}{compact && selectedLabel && " " + selectedLabel}
          </span>
        )}
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
          {compact && options && (
            <details className="group min-w-0" onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
            }} onKeyDown={event => {
              if ((event.key === "ArrowDown" || event.key === "ArrowUp") && event.target === event.currentTarget.querySelector("summary")) {
                event.preventDefault();
                event.currentTarget.open = true;
                event.currentTarget.querySelector<HTMLButtonElement>('[role="radio"][tabindex="0"]')?.focus();
              }
              if (event.key === "Escape" && event.currentTarget.open) {
                event.preventDefault();
                event.stopPropagation();
                closeMenu(event.currentTarget);
              }
            }}>
              <summary className={cn(action, labelTracking(alternativesLabel), "list-none shadow-xs @min-[340px]:pl-2 ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-grey-50 group-open:bg-fg-grey-100 [&::-webkit-details-marker]:hidden")}>
                <TransferVerticalLinear size={16} aria-hidden className="shrink-0 text-fg-grey-700" />{alternativesLabel}
              </summary>
              {options}
            </details>
          )}
          {(!accepted || onUndo) && (
            <button type="button" disabled={!accepted && !onAccept} onClick={accepted ? onUndo : onAccept}
              title={actionLabel} className={cn(action, labelTracking(actionLabel), "bg-foreground text-background enabled:hover:bg-foreground/85")}>
              {actionLabel}
            </button>
          )}
        </div>
      </footer>
    </section>
  );
}

function closeMenu(details: HTMLDetailsElement | null) {
  if (!details) return;
  details.open = false;
  details.querySelector("summary")?.focus();
}
