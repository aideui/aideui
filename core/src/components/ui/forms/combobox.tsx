"use client";

import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { AltArrowDownLinear, CheckCircleLinear, CloseCircleLinear } from "../../../icons";
import type { MotionPreference } from "../../../lib/motion";
import { useAgentControl } from "../../../lib/agent-control";
import { cn } from "../../../lib/utils";
import { useInheritedDisabled } from "../../../internal/disabled-scope";
import { useControllableOpen } from "../../../internal/floating";
import { FieldFrame } from "./field-utils";
import { formAccents, type FormAccentColor } from "./form-utils";
import {
  FloatingOptionContent,
  floatingEmptyClass,
  floatingFieldClass,
  floatingIconButtonClass,
  floatingInputClass,
  floatingListPopupClass,
  floatingOptionClass,
  type FloatingFieldShape,
  type FloatingFieldState,
} from "./floating-field";

// Searchable select: type to filter a fixed option list, pick one or many.

export type ComboboxState = FloatingFieldState;
export type ComboboxShape = FloatingFieldShape;
export type ComboboxColor = FormAccentColor;

export interface ComboboxOption {
  value: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
}

type ComboboxBaseProps = {
  options: ComboboxOption[];
  label?: string;
  placeholder?: string;
  /** Shown when the query matches nothing. */
  emptyText?: ReactNode;
  errorMessage?: string;
  state?: ComboboxState;
  shape?: ComboboxShape;
  color?: ComboboxColor;
  /** Field width, any CSS width. Defaults to 100% of the parent. */
  width?: string;
  headerAction?: ReactNode;
  /** Form field name; submits the selected value(s). */
  name?: string;
  locale?: "zh" | "en";
  className?: string;
  motion?: MotionPreference;
};

type ComboboxSingleProps = ComboboxBaseProps & {
  multiple?: false;
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string | null) => void;
};

type ComboboxMultipleProps = ComboboxBaseProps & {
  multiple: true;
  value?: string[];
  defaultValue?: string[];
  onChange?: (value: string[]) => void;
};

export type ComboboxProps = ComboboxSingleProps | ComboboxMultipleProps;

const tagBackground: Record<ComboboxColor, string> = {
  purple: "bg-fg-violet-100",
  blue: "bg-fg-blue-50",
  black: "bg-fg-grey-100",
};

function findOption(options: ComboboxOption[], value: string | null | undefined) {
  return value == null ? null : options.find(option => option.value === value) ?? null;
}

export function Combobox(props: ComboboxProps) {
  const {
    options,
    label,
    placeholder,
    emptyText,
    errorMessage,
    state: ownState = "idle",
    shape = "rounded",
    color = "blue",
    width,
    headerAction,
    name,
    locale = "zh",
    className,
    motion = "auto",
  } = props;
  const inputId = useId();
  const errorId = useId();
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useControllableOpen(undefined, undefined);
  const accent = formAccents[color];
  const disabled = useInheritedDisabled(ownState === "disabled");
  // Disabling closes an open list for good; enabling again leaves it closed.
  if (disabled && open) setOpen(false);
  const state: ComboboxState = disabled ? "disabled" : ownState;
  const isError = state === "error";
  const resolvedPlaceholder = placeholder ?? (locale === "en" ? "Search…" : "搜索...");
  const resolvedEmpty = emptyText ?? (locale === "en" ? "No results" : "没有匹配项");
  // Held here rather than in Base UI so the agent bridge can set it when the caller passes no value.
  const [internal, setInternal] = useState<string | string[] | null>(() => props.defaultValue ?? (props.multiple ? [] : null));
  const current = props.value === undefined ? internal : props.value;
  const change = (next: string | string[] | null) => {
    if (disabled) return;
    if (props.multiple) {
      const before = (current as string[] | null) ?? [];
      const requested = (next as string[] | null) ?? [];
      // Locked selections can't be removed by chips, Backspace or the agent bridge.
      const locked = before.filter(value => findOption(options, value)?.disabled);
      const merged = locked.length
        ? [...before.filter(value => locked.includes(value) || requested.includes(value)), ...requested.filter(value => !before.includes(value))]
        : requested;
      if (merged.length === before.length && merged.every((value, index) => value === before[index])) return;
      next = merged;
    }
    if (props.value === undefined) setInternal(next);
    if (props.multiple) props.onChange?.((next as string[]) ?? []);
    else props.onChange?.(next as string | null);
  };
  useAgentControl(anchorRef, {
    kind: props.multiple ? "multiselect" : "select",
    label: label ?? placeholder,
    value: current,
    options: options.map(option => ({ value: option.value, label: option.label, disabled: option.disabled })),
    disabled,
    set: (next) => change(props.multiple ? (Array.isArray(next) ? next.map(String) : [String(next)]) : Array.isArray(next) ? String(next[0] ?? "") || null : String(next) || null),
  });

  const input = (
    <ComboboxPrimitive.Input
      id={inputId}
      placeholder={resolvedPlaceholder}
      aria-invalid={isError || undefined}
      aria-describedby={isError && errorMessage ? errorId : undefined}
      className={floatingInputClass(state)}
    />
  );
  const chevron = (
    <ComboboxPrimitive.Trigger aria-label={locale === "en" ? "Show options" : "展开选项"} className={floatingIconButtonClass}>
      <span className="forge-chevron inline-flex" data-motion={motion} data-expanded={open}><AltArrowDownLinear size={20} /></span>
    </ComboboxPrimitive.Trigger>
  );

  const shared = {
    items: options,
    itemToStringLabel: (option: ComboboxOption) => option.label,
    itemToStringValue: (option: ComboboxOption) => option.value,
    isItemEqualToValue: (option: ComboboxOption, selected: ComboboxOption) => option.value === selected.value,
    open: open && !disabled,
    onOpenChange: (next: boolean) => { if (!next || !disabled) setOpen(next); },
    disabled,
    name,
    modal: false,
  } as const;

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
      <div style={{ width: width ?? "100%", maxWidth: "100%" }}>
        {props.multiple ? (
          <ComboboxPrimitive.Root
            {...shared}
            multiple
            value={((current as string[] | null) ?? []).map(value => findOption(options, value)).filter((option): option is ComboboxOption => !!option)}
            onValueChange={(next: ComboboxOption[]) => change(next.map(option => option.value))}
          >
            <ComboboxPrimitive.Chips ref={anchorRef} className={cn(floatingFieldClass({ state, shape, color }), "min-h-12 flex-wrap py-2")}>
              <ComboboxPrimitive.Value>
                {(selected: ComboboxOption[]) => selected.map(option => (
                  <ComboboxPrimitive.Chip key={option.value} className={cn("inline-flex items-center gap-0.5 rounded-full py-1.5 pl-2.5 pr-1.5 outline-none", tagBackground[color])}>
                    <span className={cn("whitespace-nowrap text-xs font-medium leading-[18px] tracking-fg", accent.text)}>{option.label}</span>
                    <ComboboxPrimitive.ChipRemove disabled={disabled || option.disabled} aria-label={`${locale === "en" ? "Remove" : "移除"} ${option.label}`} className={cn("flex size-[18px] cursor-pointer items-center justify-center", accent.text)}>
                      <CloseCircleLinear size={14} />
                    </ComboboxPrimitive.ChipRemove>
                  </ComboboxPrimitive.Chip>
                ))}
              </ComboboxPrimitive.Value>
              {input}
              {chevron}
            </ComboboxPrimitive.Chips>
            <ComboboxList anchorRef={anchorRef} color={color} motion={motion} emptyText={resolvedEmpty} />
          </ComboboxPrimitive.Root>
        ) : (
          <ComboboxPrimitive.Root
            {...shared}
            value={findOption(options, current as string | null)}
            onValueChange={(next: ComboboxOption | null) => change(next?.value ?? null)}
          >
            <ComboboxPrimitive.InputGroup ref={anchorRef} className={cn(floatingFieldClass({ state, shape, color }), "h-12")}>
              {input}
              <ComboboxPrimitive.Clear aria-label={locale === "en" ? "Clear" : "清除"} className={floatingIconButtonClass}>
                <CloseCircleLinear size={18} />
              </ComboboxPrimitive.Clear>
              {chevron}
            </ComboboxPrimitive.InputGroup>
            <ComboboxList anchorRef={anchorRef} color={color} motion={motion} emptyText={resolvedEmpty} />
          </ComboboxPrimitive.Root>
        )}
      </div>
    </FieldFrame>
  );
}

function ComboboxList({ anchorRef, color, motion, emptyText }: {
  anchorRef: RefObject<HTMLDivElement | null>;
  color: ComboboxColor;
  motion: MotionPreference;
  emptyText: ReactNode;
}) {
  const accent = formAccents[color];
  return (
    <ComboboxPrimitive.Portal>
      <ComboboxPrimitive.Positioner anchor={anchorRef} sideOffset={4} align="start" collisionPadding={8} className="z-50">
        <ComboboxPrimitive.Popup data-motion={motion} className={floatingListPopupClass}>
          <ComboboxPrimitive.Empty className={floatingEmptyClass}>{emptyText}</ComboboxPrimitive.Empty>
          <ComboboxPrimitive.List className="flex flex-col overflow-y-auto overscroll-contain empty:hidden">
            {(option: ComboboxOption) => (
              <ComboboxPrimitive.Item key={option.value} value={option} disabled={option.disabled} className={cn(floatingOptionClass, option.description ? "min-h-12 py-2" : "h-12")}>
                <FloatingOptionContent icon={option.icon} label={option.label} description={option.description} color={color} />
                <ComboboxPrimitive.ItemIndicator keepMounted className={cn("inline-flex size-[22px] shrink-0 items-center justify-center opacity-0 data-selected:opacity-100", accent.text)}>
                  <CheckCircleLinear size={22} />
                </ComboboxPrimitive.ItemIndicator>
              </ComboboxPrimitive.Item>
            )}
          </ComboboxPrimitive.List>
        </ComboboxPrimitive.Popup>
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  );
}
