"use client";

import { NumberField as NumberFieldPrimitive } from "@base-ui/react/number-field";
import { useId, useRef, useState, type ReactNode } from "react";
import { MinusLinear, PlusLinear } from "../../../icons";
import { useInheritedDisabled } from "../../../internal/disabled-scope";
import { useAgentControl } from "../../../lib/agent-control";
import { cn } from "../../../lib/utils";
import { FieldFrame } from "./field-utils";
import type { FormAccentColor } from "./form-utils";
import { floatingFieldClass, floatingIconButtonClass, floatingInputTextClass, type FloatingFieldShape, type FloatingFieldState } from "./floating-field";

// Numeric input with step buttons, keyboard (Arrow / PageUp / Home / End) and locale formatting.

export type NumberFieldState = FloatingFieldState;
export type NumberFieldShape = FloatingFieldShape;
export type NumberFieldColor = FormAccentColor;

export interface NumberFieldProps {
  value?: number | null;
  defaultValue?: number;
  /** `null` when the input is cleared. */
  onChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Page Up/Down and Shift + Arrow step. Defaults to ten regular steps. */
  largeStep?: number;
  /** Group both controls at the end of the input. */
  controls?: "split" | "end";
  /** Display format, e.g. `{ style: "currency", currency: "CNY" }` or `{ style: "percent" }`. */
  format?: Intl.NumberFormatOptions;
  label?: string;
  placeholder?: string;
  /** Text after the number, e.g. a unit. */
  suffix?: ReactNode;
  errorMessage?: string;
  state?: NumberFieldState;
  shape?: NumberFieldShape;
  color?: NumberFieldColor;
  width?: string;
  headerAction?: ReactNode;
  name?: string;
  locale?: "zh" | "en";
  className?: string;
}

export function NumberField({
  value,
  defaultValue,
  onChange,
  min,
  max,
  step = 1,
  largeStep = step * 10,
  controls = "split",
  format,
  label,
  placeholder,
  suffix,
  errorMessage,
  state: ownState = "idle",
  shape = "rounded",
  color = "blue",
  width,
  headerAction,
  name,
  locale = "zh",
  className,
}: NumberFieldProps) {
  const inputId = useId();
  const errorId = useId();
  const disabled = useInheritedDisabled(ownState === "disabled");
  const state: FloatingFieldState = disabled ? "disabled" : ownState;
  const isError = state === "error";
  // Held here rather than in Base UI so the agent bridge can set it when the caller passes no value.
  const [internal, setInternal] = useState<number | null>(defaultValue ?? null);
  const current = value === undefined ? internal : value;
  const change = (next: number | null) => {
    if (disabled) return;
    if (value === undefined) setInternal(next);
    onChange?.(next);
  };
  const inputRef = useRef<HTMLInputElement>(null);
  useAgentControl(inputRef, {
    kind: "number",
    value: current,
    min,
    max,
    step,
    disabled,
    set: (next) => change(next === "" || next === null ? null : Number(next)),
  });

  const decrement = (
    <NumberFieldPrimitive.Decrement aria-label={locale === "en" ? "Decrease" : "减少"} className={cn(floatingIconButtonClass, "size-8 rounded-full hover:bg-fg-grey-100 data-disabled:opacity-40")}>
      <MinusLinear size={18} />
    </NumberFieldPrimitive.Decrement>
  );
  return (
    <FieldFrame
      label={label}
      headerAction={headerAction}
      errorMessage={errorMessage}
      showError={isError}
      errorId={errorId}
      inputId={inputId}
      className={cn("max-w-full", className)}
    >
      <NumberFieldPrimitive.Root
        value={current}
        onValueChange={change}
        min={min}
        max={max}
        step={step}
        largeStep={largeStep}
        format={format}
        locale={locale === "en" ? "en-US" : "zh-CN"}
        disabled={disabled}
        name={name}
        style={{ width: width ?? "100%", maxWidth: "100%" }}
      >
        <NumberFieldPrimitive.Group className={cn(floatingFieldClass({ state, shape, color }), "h-12 px-2")}>
          {controls === "split" && decrement}
          <span className={cn("flex min-w-0 flex-1 items-center gap-1", controls === "split" && "justify-center")}>
            <NumberFieldPrimitive.Input
              ref={inputRef}
              id={inputId}
              placeholder={placeholder}
              onKeyDown={event => {
                if (event.defaultPrevented || event.nativeEvent.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
                if (event.key !== "PageUp" && event.key !== "PageDown") return;
                event.preventDefault();
                // Use the primitive's large-step path so locale parsing, bounds and rounding match arrow keys.
                const key = event.key === "PageUp" ? "ArrowUp" : "ArrowDown";
                event.currentTarget.dispatchEvent(new KeyboardEvent("keydown", {
                  key, code: key, shiftKey: true, bubbles: true, cancelable: true,
                }));
              }}
              aria-invalid={isError || undefined}
              aria-describedby={isError && errorMessage ? errorId : undefined}
              className={cn(floatingInputTextClass(state), "min-w-[2ch] max-w-full tabular-nums", controls === "split" ? "text-center" : "pl-1 text-left", suffix ? "shrink [field-sizing:content]" : "min-w-0 flex-1")}
            />
            {suffix && <span className="shrink-0 text-sm leading-5 tracking-fg text-fg-grey-700">{suffix}</span>}
          </span>
          {controls === "end" && decrement}
          <NumberFieldPrimitive.Increment aria-label={locale === "en" ? "Increase" : "增加"} className={cn(floatingIconButtonClass, "size-8 rounded-full hover:bg-fg-grey-100 data-disabled:opacity-40")}>
            <PlusLinear size={18} />
          </NumberFieldPrimitive.Increment>
        </NumberFieldPrimitive.Group>
      </NumberFieldPrimitive.Root>
    </FieldFrame>
  );
}
