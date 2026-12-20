/**
 * Interaction pattern adapted from Beautiful UI (MIT, Shane Levine).
 * AideUI rewrite: fg-* tokens + solar-icon-set.
 */

import { cn } from "../../../lib/utils";
import { StatusBadge, type StatusBadgeColor } from "../data-table";
import { SurfaceCard } from "../surface-card";

export type RecommendationConfidence = "high" | "review" | "none";

export type RecommendationOption = {
  id: string;
  label: string;
  hint?: string;
  confidence?: RecommendationConfidence;
};

const CONFIDENCE_COLOR: Record<RecommendationConfidence, StatusBadgeColor> = {
  high: "green",
  review: "yellow",
  none: "grey",
};

const CONFIDENCE_LABEL: Record<RecommendationConfidence, string> = {
  high: "High confidence",
  review: "Needs review",
  none: "No signal",
};

export function RecommendationCard({
  title,
  locale = "zh",
  body,
  confidence = "high",
  confidenceLabel,
  alternatives = [],
  selectedAlternativeId,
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
  body: string;
  confidence?: RecommendationConfidence;
  confidenceLabel?: string;
  alternatives?: RecommendationOption[];
  selectedAlternativeId?: string;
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
  const options = alternatives.length > 0 && !accepted ? (
        <div role="radiogroup" aria-label={alternativesLabel} className="mt-4 flex flex-col gap-2">
          {!compact && <p className="text-xs font-medium uppercase tracking-fg text-fg-grey-500">{alternativesLabel}</p>}
          {alternatives.map((option, index) => (
            <button
              key={option.id}
              role="radio"
              aria-checked={option.id === selectedAlternativeId}
              tabIndex={index === Math.max(0, alternatives.findIndex(item => item.id === selectedAlternativeId)) ? 0 : -1}
              onKeyDown={event => {
                if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
                event.preventDefault();
                const next = (index + (/Left|Up/.test(event.key) ? -1 : 1) + alternatives.length) % alternatives.length;
                event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
                onSelectAlternative?.(alternatives[next].id);
              }}
              type="button"
              disabled={!onSelectAlternative}
              onClick={(event) => {
                if (compact) {
                  const details = event.currentTarget.closest("details");
                  details?.removeAttribute("open");
                  details?.querySelector("summary")?.focus();
                }
                onSelectAlternative?.(option.id);
              }}
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-left hover:bg-fg-grey-100 aria-checked:bg-fg-blue-50 aria-checked:outline-1 aria-checked:outline-fg-blue",
              )}
            >
              <span>
                <span className="block text-sm font-medium text-fg-black">{option.label}</span>
                {option.hint && <span className="block text-xs text-fg-grey-500">{option.hint}</span>}
              </span>
              {option.confidence && (
                <StatusBadge
                  label={confidenceLabels?.[option.confidence] ?? labels[option.confidence]}
                  color={CONFIDENCE_COLOR[option.confidence]}
                />
              )}
            </button>
          ))}
        </div>
  ) : null;
  return (
    <SurfaceCard
      className={cn("forge-ask-ai-compact-response", className)}
      title={title}
      action={<StatusBadge label={confidenceLabel ?? confidenceLabels?.[confidence] ?? labels[confidence]} color={CONFIDENCE_COLOR[confidence]} />}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-3">
          {compact && options && <details className="min-w-0 flex-1 open:basis-full">
            <summary className="cursor-pointer text-sm text-fg-black">{alternativesLabel}</summary>
            {options}
          </details>}
          {accepted && <span role="status" className="mr-auto text-sm text-fg-green-700">{locale === "zh" ? "已接受" : "Accepted"}</span>}
          {(!accepted || onUndo) && (
          <button
            type="button"
            disabled={!accepted && !onAccept}
            onClick={accepted ? onUndo : onAccept}
            className="inline-flex items-center justify-center rounded-full bg-accent px-3 py-2.5 text-xs font-medium leading-4 tracking-fg text-accent-foreground"
          >
            {accepted ? (locale === "zh" ? "撤销" : "Undo") : acceptLabel}
          </button>)}
        </div>
      }
    >
      <p className="text-sm leading-6 text-fg-black">{body}</p>
      {!compact && options}
    </SurfaceCard>
  );
}
