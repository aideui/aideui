"use client";

import { forwardRef, type ReactNode } from "react";
import { CloseCircleLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { formAccents, type FormAccentColor } from "./form-utils";

// ============================================================
// Shared state/shape/color primitives for text-based form fields.
// Used by: TextField, TextArea (single/multiline text inputs
// sharing identical state matrix and label/error layout).
// ============================================================

export type FieldState = "idle" | "focus" | "filled" | "disabled" | "error";
export type FieldShape = "rounded" | "pill";
export type FieldColor = FormAccentColor;

export interface FieldClasses {
  /** Outer box (outline + background by state) */
  wrapper: string;
  /** Inner text element (color + placeholder color by state) */
  text: string;
  /** Rounded / pill class (applied to both wrapper and text) */
  shape: string;
}

// Literal class strings so Tailwind can see every accent's focus color.
const fieldFocusOutline: Record<FieldColor, string> = {
  purple: "focus-within:outline-fg-violet",
  blue: "focus-within:outline-fg-blue",
  black: "focus-within:outline-fg-black",
};

const FIELD_ERROR_SURFACE = "bg-[var(--status-red-bg)] outline-fg-red";

/** Use the standard danger red for validation. Soft status labels have their own ink. */
export const FIELD_ERROR_TEXT = "text-xs font-medium leading-4 tracking-fg text-fg-red";

/** Wrapper classes for a control a FormField marked invalid (`data-invalid`). */
export const FIELD_INVALID_SURFACE =
  "has-[[data-invalid]]:bg-[var(--status-red-bg)] has-[[data-invalid]]:outline-fg-red has-[[data-invalid]]:focus-within:outline-fg-red";

/**
 * Compute the wrapper/text class pair for a text field based on state.
 * Keeps the 5-state matrix (idle/focus/filled/disabled/error) in a single place.
 */
export function getFieldClasses({
  state = "idle",
  shape = "rounded",
  color = "blue",
}: {
  state?: FieldState;
  shape?: FieldShape;
  color?: FieldColor;
} = {}): FieldClasses {
  const accent = formAccents[color];
  const shapeClass = shape === "pill" ? "rounded-full" : "rounded-xl";
  const interactive = state === "idle" || state === "filled";

  const wrapper = cn(
    // Only colors transition (see .forge-text-field-box); the 2px focus outline
    // is drawn inward so layout never shifts.
    "forge-text-field-box outline outline-1 outline-offset-[-1px]",
    shapeClass,
    state === "error" && `${FIELD_ERROR_SURFACE} focus-within:outline-2 focus-within:outline-offset-[-2px]`,
    state === "disabled" && "bg-fg-grey-200 outline-fg-grey-200 cursor-not-allowed",
    state === "focus" && `bg-transparent outline-2 outline-offset-[-2px] ${accent.outline}`,
    interactive && cn(
      "bg-background outline-fg-grey-200",
      "forge-field-interactive",
      "focus-within:outline-2 focus-within:outline-offset-[-2px]",
      fieldFocusOutline[color],
      // `disabled` prop / FormField disabled without state="disabled".
      "has-[:disabled]:bg-fg-grey-200 has-[:disabled]:outline-fg-grey-200 has-[:disabled]:cursor-not-allowed",
    ),
  );

  const text = cn(
    "bg-transparent outline-none text-sm font-normal leading-5 tracking-fg",
    // Typed text stays high-contrast on the red surface; the message carries the error.
    state === "disabled"
      ? "text-fg-grey-700 cursor-not-allowed"
      : "text-fg-black disabled:text-fg-grey-700 disabled:cursor-not-allowed",
    state === "error"
      ? "placeholder:text-fg-grey-800"
      : "placeholder:text-fg-grey-700 data-invalid:placeholder:text-fg-grey-800",
  );

  return { wrapper, text, shape: shapeClass };
}

// ── Tag chip ─────────────────────────────────────────────────
// From Figma "Purple/Blue/Black Tag Option" — Opacity style (light bg + colored text)

const tagBgByColor: Record<FieldColor, string> = {
  purple: "bg-fg-violet-100",
  blue: "bg-fg-blue-50",
  black: "bg-fg-grey-100",
};

export function FieldTag({
  label,
  color,
  onRemove,
  selected = false,
  locale = "zh",
}: {
  label: string;
  color: FieldColor;
  onRemove?: () => void;
  selected?: boolean;
  locale?: "zh" | "en";
}) {
  const accent = formAccents[color];
  return (
    <span data-tag-selected={selected || undefined} className={cn("inline-flex items-center gap-0.5 p-2 rounded-full", tagBgByColor[color], selected && "outline outline-2 outline-current")}>
      <span className={cn("text-xs font-medium leading-[18px] tracking-fg whitespace-nowrap", accent.text)}>
        {label}
      </span>
      {onRemove && (
        <button
          type="button"
          aria-label={`${locale === "en" ? "Remove" : "移除"} ${label}`}
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="w-[18px] h-[18px] flex items-center justify-center cursor-pointer shrink-0"
        >
          <CloseCircleLinear size={14} color="currentColor" />
        </button>
      )}
    </span>
  );
}

/**
 * Shared shell providing the label-row + body slot + error-message layout.
 * Keeps the label/headerAction/errorMessage markup consistent across text fields.
 *
 * Pass `inputId` to bind the <label htmlFor> — consumers should also set the
 * same id on their underlying input/textarea so clicking the label focuses it.
 */
export const FieldFrame = forwardRef<
  HTMLDivElement,
  {
    label?: string;
    headerAction?: ReactNode;
    errorMessage?: string;
    showError?: boolean;
    errorId?: string;
    inputId?: string;
    display?: "flex" | "inline-flex";
    children: ReactNode;
    className?: string;
  }
>(function FieldFrame(
  { label, headerAction, errorMessage, showError, errorId, inputId, display = "flex", children, className },
  ref,
) {
  return (
    <div ref={ref} className={cn(display, "flex-col gap-1.5", className)}>
      {(label || headerAction) && (
        <div className="flex items-center gap-2 w-full">
          {label && (
            <label
              htmlFor={inputId}
              className="flex-1 text-sm font-medium text-fg-black leading-5 tracking-fg"
            >
              {label}
            </label>
          )}
          {headerAction}
        </div>
      )}
      {children}
      {showError && errorMessage && (
        <span id={errorId} className={FIELD_ERROR_TEXT}>{errorMessage}</span>
      )}
    </div>
  );
});
