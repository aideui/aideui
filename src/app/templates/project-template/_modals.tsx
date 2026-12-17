"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button, ConfirmationDialog, SelectOption, TextField } from "@aideui/core";
import { TrashBinMinimalisticLinear } from "@aideui/core/icons";
import { Modal } from "../_shared/modal";

export type TemplateFormField = {
  label: string;
  placeholder?: string;
  value?: string;
  options?: string[];
  optional?: boolean;
};

const readOnlyNotice = "Read-only demo. You can review these fields but cannot save changes.";

function FormBody({
  fields,
  submitLabel,
  submitIcon,
  onClose,
  onSubmit,
}: {
  fields: TemplateFormField[];
  submitLabel: string;
  submitIcon?: ReactNode;
  onClose: () => void;
  onSubmit?: (values: Record<string, string>) => string | void;
}) {
  const readOnly = !onSubmit;
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((field) => [field.label, field.value ?? ""])),
  );
  const [touched, setTouched] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const missing = (field: TemplateFormField) => !field.optional && !(values[field.label] ?? "").trim();

  const update = (label: string, next: string) => {
    setValues((current) => ({ ...current, [label]: next }));
    setSubmitError("");
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!onSubmit) return;
    setTouched(true);
    if (fields.some(missing)) return;
    const trimmed = Object.fromEntries(Object.entries(values).map(([label, value]) => [label, value.trim()]));
    const error = onSubmit(trimmed);
    if (typeof error === "string") {
      setSubmitError(error);
      return;
    }
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {readOnly ? (
        <p className="px-4 pt-4 text-sm text-fg-grey-500" role="note">{readOnlyNotice}</p>
      ) : null}
      <div className="grid grid-cols-2 gap-4 p-4">
        {fields.map((field) => {
          const invalid = touched && missing(field);
          const errorMessage = invalid ? `${field.label} is required` : undefined;
          if (field.options) {
            return (
              <SelectOption
                key={field.label}
                label={field.label}
                placeholder={field.placeholder ?? "Select"}
                options={field.options.map((option) => ({ value: option, label: option }))}
                value={values[field.label]}
                color="blue"
                width="100%"
                state={readOnly ? "disabled" : invalid ? "error" : undefined}
                errorMessage={errorMessage}
                onChange={(next) => update(field.label, next)}
              />
            );
          }
          return (
            <TextField
              key={field.label}
              label={field.label}
              placeholder={field.placeholder}
              value={values[field.label]}
              disabled={readOnly}
              state={readOnly ? "disabled" : invalid ? "error" : undefined}
              errorMessage={errorMessage}
              aria-required={!field.optional || undefined}
              onChange={(next) => update(field.label, next)}
            />
          );
        })}
      </div>
      {submitError ? <p role="alert" className="px-4 pb-4 text-sm text-fg-red">{submitError}</p> : null}
      <div className="flex justify-end gap-3 border-t border-fg-grey-200 p-4">
        <Button type="button" color="grey" variant="tertiary" onClick={onClose}>
          {readOnly ? "Close" : "Cancel"}
        </Button>
        {readOnly ? null : (
          <Button type="submit" iconLeft={submitIcon}>
            {submitLabel}
          </Button>
        )}
      </div>
    </form>
  );
}

export function TemplateFormModal({
  title,
  open,
  fields,
  submitLabel = "Save",
  submitIcon,
  onClose,
  onSubmit,
}: {
  title: string;
  open: boolean;
  fields: TemplateFormField[];
  submitLabel?: string;
  submitIcon?: ReactNode;
  onClose: () => void;
  onSubmit?: (values: Record<string, string>) => string | void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} width="w-[620px]">
      {open ? (
        <FormBody fields={fields} submitLabel={submitLabel} submitIcon={submitIcon} onClose={onClose} onSubmit={onSubmit} />
      ) : null}
    </Modal>
  );
}

function DeleteBody({
  title,
  description,
  onClose,
  onConfirm,
}: {
  title: string;
  description: string;
  onClose: () => void;
  onConfirm?: () => string | void;
}) {
  const [error, setError] = useState("");

  if (!onConfirm) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <h2 className="text-lg font-semibold text-fg-black">{title}</h2>
        <p className="text-sm text-fg-grey-500">{description}</p>
        <p className="text-sm text-fg-grey-500" role="note">Read-only demo: deletion is not connected to any data.</p>
        <div className="flex justify-end">
          <Button type="button" color="grey" variant="tertiary" onClick={onClose}>Close</Button>
        </div>
      </div>
    );
  }

  const handleConfirm = () => {
    const result = onConfirm();
    if (typeof result === "string") {
      setError(result);
      return;
    }
    onClose();
  };

  return (
    <>
      <ConfirmationDialog
        color="red"
        title={title}
        description={description}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        icon={<TrashBinMinimalisticLinear size={32} color="currentColor" />}
        layout="spread"
        onConfirm={handleConfirm}
        onCancel={onClose}
      />
      {error ? <p role="alert" className="px-6 pb-4 text-sm text-fg-red">{error}</p> : null}
    </>
  );
}

export function TemplateDeleteDialog({
  open,
  title,
  description,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  onClose: () => void;
  onConfirm?: () => string | void;
}) {
  return (
    <Modal open={open} onClose={onClose} width="w-[520px]">
      {open ? <DeleteBody title={title} description={description} onClose={onClose} onConfirm={onConfirm} /> : null}
    </Modal>
  );
}
