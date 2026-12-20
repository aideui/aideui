"use client";

import { Field as FieldPrimitive } from "@base-ui/react/field";
import { Fieldset as FieldsetPrimitive } from "@base-ui/react/fieldset";
import { Form as FormPrimitive } from "@base-ui/react/form";
import type { ReactNode } from "react";
import { DisabledScope, FieldBridgeProvider, FormBridgeProvider, useFieldBridge, useFormBridge } from "../../../internal/form-bridge";
import { cn } from "../../../lib/utils";
import { FIELD_ERROR_TEXT } from "./field-utils";

// Form validation built on native constraint validation (required, pattern, min…)
// plus optional custom/async rules. Field-aware controls: TextField, TextArea,
// SelectOption, Combobox, NumberField, Slider, Toggle, CheckboxControl,
// CheckboxWithLabel, RadioGroup, CheckboxGroup, and the pickers DateTimePicker,
// TimePicker, PeriodPicker, Cascader and TreeSelect (submitted as their native
// form strings; TreeSelect multiple as a string array, single as string | null).

export type FormValues = Record<string, unknown>;
export type FormValidationMode = "onSubmit" | "onBlur" | "onChange";

export interface FormProps {
  children: ReactNode;
  /** Runs only when every field is valid; receives values keyed by field `name`. */
  onSubmit?: (values: FormValues) => void;
  /** Server-side errors keyed by field `name`; shown until that field changes. */
  errors?: Record<string, string | string[]>;
  /** When fields validate. Invalid fields always re-validate as the user types. */
  validationMode?: FormValidationMode;
  className?: string;
}

export function Form({ children, onSubmit, errors, validationMode = "onSubmit", className }: FormProps) {
  const bridge = useFormBridge(validationMode);
  return (
    <FormPrimitive
      errors={errors}
      validationMode={validationMode}
      onSubmitCapture={bridge.beginSubmit}
      onFormSubmit={(values) => bridge.submit(values, onSubmit)}
      className={cn("flex flex-col gap-5", className)}
    >
      <FormBridgeProvider bridge={bridge}>{children}</FormBridgeProvider>
    </FormPrimitive>
  );
}

type ValidityKey = "valueMissing" | "typeMismatch" | "patternMismatch" | "tooShort" | "tooLong" | "rangeUnderflow" | "rangeOverflow" | "stepMismatch" | "badInput";

export interface FormFieldProps {
  /** Submitted key; also the key for `Form` `errors`. */
  name: string;
  /** One field-aware control (see list above). */
  children: ReactNode;
  label?: ReactNode;
  description?: ReactNode;
  /** Visual marker only. Set required on the actual control for validation. */
  marker?: "required" | "optional";
  count?: { current: number; max: number };
  /** Custom rule; return an error message (or messages) to mark the field invalid. May be async. */
  validate?: (value: unknown, values: FormValues) => string | string[] | null | void | Promise<string | string[] | null | void>;
  /** Replace the browser's built-in messages, e.g. `{ valueMissing: "请填写邮箱" }`. */
  messages?: Partial<Record<ValidityKey, string>>;
  disabled?: boolean;
  className?: string;
}

/** Label, description and validation message around one control. */
export function FormField({ name, children, label, description, marker, count, validate, messages, disabled, className }: FormFieldProps) {
  const custom = Object.keys(messages ?? {}).map(key => [key as ValidityKey] as const);
  const bridge = useFieldBridge(name, validate);
  return (
    <FieldPrimitive.Root name={name} validate={bridge.validate} disabled={disabled} actionsRef={bridge.actionsRef} className={cn("group/field flex flex-col gap-1.5", className)}>
      <FieldBridgeProvider field={bridge.field}>
        <DisabledScope disabled={disabled}>
          {label && <FieldPrimitive.Label className="text-sm font-medium leading-5 tracking-fg text-fg-black group-data-[disabled]/field:text-fg-grey-700">{label}
            {marker === "required" && <span aria-hidden className="ml-1 text-fg-red">*</span>}
            {marker === "optional" && <span className="ml-2 text-xs font-normal text-fg-grey-700">选填</span>}
          </FieldPrimitive.Label>}
          {children}
          {(description || count) && <FieldPrimitive.Description className={cn("flex gap-2 text-xs leading-4 tracking-fg text-fg-grey-700", !count && "group-data-[invalid]/field:hidden")}>
            {description && <span className="group-data-[invalid]/field:hidden">{description}</span>}
            {count && <span className="ml-auto shrink-0 tabular-nums">{count.current}/{count.max}</span>}
          </FieldPrimitive.Description>}
          <FieldPrimitive.Validity>
            {(validity) => {
              const key = custom.find(([match]) => validity.validity[match])?.[0];
              // Without children Base UI picks the message itself: `Form` errors first, then validation.
              return key
                ? <FieldPrimitive.Error className={FIELD_ERROR_TEXT}>{messages?.[key]}</FieldPrimitive.Error>
                : <FieldPrimitive.Error className={FIELD_ERROR_TEXT} />;
            }}
          </FieldPrimitive.Validity>
        </DisabledScope>
      </FieldBridgeProvider>
    </FieldPrimitive.Root>
  );
}

export interface FieldsetProps {
  legend: ReactNode;
  children: ReactNode;
  disabled?: boolean;
  className?: string;
}

/** Groups related fields under a legend; `disabled` disables every control inside. */
export function Fieldset({ legend, children, disabled, className }: FieldsetProps) {
  return (
    <FieldsetPrimitive.Root disabled={disabled} className={cn("flex flex-col gap-4 border-0 p-0", className)}>
      <FieldsetPrimitive.Legend className="mb-1 text-base font-semibold leading-6 tracking-fg text-fg-black">{legend}</FieldsetPrimitive.Legend>
      <DisabledScope disabled={disabled}>{children}</DisabledScope>
    </FieldsetPrimitive.Root>
  );
}
