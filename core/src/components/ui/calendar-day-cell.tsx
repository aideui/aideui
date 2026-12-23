import { cn } from "../../lib/utils";
import { EventTag, type EventTagColor } from "./event-tag";

// ============================================================
// CalendarDayCell — Figma "Event > Month" grid cell
// Supports: isToday (accent circle), isSelected (light bg circle),
// isOtherMonth (diagonal stripe background), event tags with avatars,
// and "+N More..." overflow with avatar.
// ============================================================

export function CalendarDayCell({
  day,
  isToday = false,
  isSelected = false,
  isOtherMonth = false,
  events = [],
  maxVisible = 3,
  moreAvatar,
  onMoreClick,
  onDayClick,
  className,
}: {
  day: number;
  isToday?: boolean;
  isSelected?: boolean;
  isOtherMonth?: boolean;
  events?: { label: string; color: EventTagColor; avatar?: string }[];
  /** Max visible event tags before showing "+N More" (default 3) */
  maxVisible?: number;
  /** Avatar shown next to "+N More..." text */
  moreAvatar?: string;
  onMoreClick?: () => void;
  onDayClick?: () => void;
  className?: string;
}) {
  const visibleEvents = events.slice(0, Math.max(0, maxVisible));
  const overflowCount = events.length - visibleEvents.length;

  return (
    <div
      className={cn(
        "min-h-36 p-2 border border-fg-grey-200 flex flex-col gap-1 relative overflow-hidden",
        className,
      )}
    >
      {onDayClick && <button type="button" className="absolute inset-0 z-20 rounded-lg focus-visible:outline-offset-[-3px]" aria-label={day + " 日的日程"} onClick={onDayClick} />}
      {/* Diagonal stripe background for other-month cells */}
      {isOtherMonth && (
        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage: "repeating-linear-gradient(135deg, transparent, transparent 6px, currentColor 6px, currentColor 7px)",
          }}
        />
      )}

      {/* Day number — centered at top */}
      <div className="flex justify-center relative z-10">
        <span
          className={cn(
            "w-8 h-8 text-sm inline-flex items-center justify-center rounded-full font-medium",
            isToday && "bg-accent text-accent-foreground font-semibold",
            isSelected && !isToday && "bg-accent-soft text-accent font-semibold",
            !isToday && !isSelected && isOtherMonth && "text-fg-grey-500",
            !isToday && !isSelected && !isOtherMonth && "text-fg-black",
          )}
        >
          {day}
        </span>
      </div>

      {/* Events */}
      <div className={cn("flex flex-col gap-1 relative", !onDayClick && "z-10")}>
        {visibleEvents.map((event, index) => (
          <EventTag
            key={index}
            label={event.label}
            color={event.color}
            avatar={event.avatar}
            size="sm"
            variant="solid"
          />
        ))}
        {overflowCount > 0 && (
          <button
            type="button"
            disabled={!onMoreClick && !onDayClick}
            tabIndex={onDayClick && !onMoreClick ? -1 : undefined}
            onClick={onMoreClick ?? onDayClick}
            className={cn("flex items-center gap-1 text-xs text-fg-grey-700 font-medium text-left hover:underline cursor-pointer", onMoreClick && "relative z-30")}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {moreAvatar && <img src={moreAvatar} alt="" className="w-3.5 h-3.5 rounded-full object-cover" />}
            还有 {overflowCount} 项
          </button>
        )}
      </div>
    </div>
  );
}
