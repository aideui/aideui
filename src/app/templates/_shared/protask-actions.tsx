"use client";

import { Panel } from "@aideui/core";
import { useState, type ReactNode } from "react";
import {
  BarChart,
  Button,
  ConfirmationDialog,
  SelectOption,
  TextArea,
  TextField,
  type AccentColor,
} from "@aideui/core";
import { Pen2Linear, TrashBinMinimalisticLinear } from "@aideui/core/icons";
import { Modal } from "./modal";
import { CalendarMinimalisticBoldIcon } from "@solar-icons/react";

export function normalizeProtaskActivityDialogId(dialogId?: string | null) {
  const raw = (dialogId ?? "").replace(/^leads-/, "").toLowerCase();
  const aliases: Record<string, string> = {
    "add-call": "add-call-schedule",
    call: "add-call-schedule",
    "call-schedule": "add-call-schedule",
    "add-meet": "add-meet-schedule",
    meet: "add-meet-schedule",
    "meet-schedule": "add-meet-schedule",
    notes: "add-notes",
  };

  return aliases[raw] ?? raw;
}

export function ProtaskDeleteDialog({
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
  onConfirm: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} width="w-[520px]">
      <ConfirmationDialog
        color="red"
        title={title}
        description={description}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        icon={<TrashBinMinimalisticLinear size={32} color="currentColor" />}
        layout="spread"
        onCancel={onClose}
        onConfirm={onConfirm}
      />
    </Modal>
  );
}

// Date-only fields must round-trip even on machines west of UTC.
export function parseProtaskDate(input: string): Date | null {
  const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  const display = /^(\d{1,2})\s+([a-z]{3})\s+(\d{4})$/i.exec(input);
  if (!iso && !display) return null;
  const year = Number(iso?.[1] ?? display?.[3]);
  const month = iso ? Number(iso[2]) - 1 : months.indexOf(display?.[2].toLowerCase() ?? "");
  const day = Number(iso?.[3] ?? display?.[1]);
  const date = new Date(year, month, day);
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day ? date : null;
}

type ProtaskDraftField = { label: string; value?: string; placeholder?: string; optional?: boolean };

function ProtaskDraftBody({
  fields,
  onConfirm,
  validate,
  onClose,
  description,
  confirmLabel,
  confirmIcon,
}: {
  fields: ProtaskDraftField[];
  onConfirm: (values: string[]) => void;
  validate?: (values: string[]) => string | undefined;
  onClose: () => void;
  description?: string;
  confirmLabel: string;
  confirmIcon?: ReactNode;
}) {
  const [draft, setDraft] = useState(() => fields.map((field) => field.value ?? ""));
  const [error, setError] = useState<string | undefined>();

  const submit = () => {
    const values = fields.map((_, index) => (draft[index] ?? "").trim());
    const missing = fields.findIndex((field, index) => !field.optional && values[index] === "");
    const message = missing >= 0 ? `${fields[missing].label} is required` : validate?.(values);
    if (message) {
      setError(message);
      return;
    }
    onConfirm(values);
  };

  return (
    <>
      <div className="flex flex-col gap-5 p-6">
        {description ? (
          <p className="text-sm font-normal leading-5 tracking-fg text-fg-grey-700">{description}</p>
        ) : null}
        {error ? (
          <p role="alert" className="rounded-xl bg-fg-red-100 px-4 py-3 text-sm font-medium leading-5 tracking-fg text-fg-red">
            {error}
          </p>
        ) : null}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {fields.map((field, index) => (
            <TextField
              key={field.label}
              label={field.label}
              value={draft[index] ?? ""}
              placeholder={field.placeholder}
              onChange={(value) => {
                setDraft((current) => current.map((item, itemIndex) => (itemIndex === index ? value : item)));
                setError(undefined);
              }}
            />
          ))}
        </div>
      </div>
      <div className="flex justify-end gap-3 border-t border-fg-grey-200 p-6">
        <Button color="grey" variant="tertiary" onClick={onClose}>
          Cancel
        </Button>
        <Button iconLeft={confirmIcon} onClick={submit}>
          {confirmLabel}
        </Button>
      </div>
    </>
  );
}

export function ProtaskEditDialog({
  open,
  title,
  description,
  fields,
  onClose,
  onConfirm,
  validate,
  confirmLabel = "Save Changes",
}: {
  open: boolean;
  title: string;
  description: string;
  fields: Array<{ label: string; value: string; placeholder?: string; optional?: boolean }>;
  onClose: () => void;
  onConfirm: (values: string[]) => void;
  validate?: (values: string[]) => string | undefined;
  confirmLabel?: string;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} width="w-[620px]">
      {open ? (
        <ProtaskDraftBody
          fields={fields}
          onConfirm={onConfirm}
          validate={validate}
          onClose={onClose}
          description={description}
          confirmLabel={confirmLabel}
          confirmIcon={<Pen2Linear size={18} />}
        />
      ) : null}
    </Modal>
  );
}

export function ProtaskViewDialog({
  open,
  title,
  fields,
  onClose,
}: {
  open: boolean;
  title: string;
  fields: Array<{ label: string; value: string }>;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} width="w-[520px]">
      <div className="flex flex-col gap-0 p-6">
        {fields.map((field) => (
          <div key={field.label} className="flex items-start justify-between gap-5 border-b border-fg-grey-200 py-4 first:pt-0 last:border-b-0 last:pb-0">
            <span className="text-sm font-medium leading-5 tracking-fg text-fg-grey-700">{field.label}</span>
            <span className="max-w-72 text-right text-sm font-medium leading-5 tracking-fg text-fg-black">{field.value}</span>
          </div>
        ))}
      </div>
      <div className="flex justify-end border-t border-fg-grey-200 p-6">
        <Button onClick={onClose}>Close</Button>
      </div>
    </Modal>
  );
}

export function ProtaskSaveChangesDialog({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} width="w-[480px]">
      <ConfirmationDialog
        color="yellow"
        title="Save Changes?"
        description="Do you want to save changes? This action can't be undone"
        confirmLabel="Yes, Save"
        cancelLabel="Don't Save"
        icon={<span className="text-3xl font-semibold leading-none text-fg-yellow">!</span>}
        layout="spread"
        onCancel={onClose}
        onConfirm={onConfirm}
      />
    </Modal>
  );
}

export function ProtaskFormDialog({
  open,
  title,
  fields,
  submitLabel,
  onClose,
  onConfirm,
  validate,
}: {
  open: boolean;
  title: string;
  fields: Array<{ label: string; value?: string; placeholder?: string; optional?: boolean }>;
  submitLabel: string;
  onClose: () => void;
  onConfirm: (values: string[]) => void;
  validate?: (values: string[]) => string | undefined;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} width="w-[620px]">
      {open ? (
        <ProtaskDraftBody
          fields={fields}
          onConfirm={onConfirm}
          validate={validate}
          onClose={onClose}
          confirmLabel={submitLabel}
        />
      ) : null}
    </Modal>
  );
}

export type ProtaskActivityDraft = {
  kind: "call" | "meet" | "notes";
  mode: "schedule" | "log" | "notes";
  title: string;
  description: string;
  date?: string;
  purpose?: string;
  reminder?: string;
  result?: string;
};

const ACTIVITY_TITLE_MAX = 80;
const ACTIVITY_DESCRIPTION_MAX = 1000;
const reminderOptions = [
  { value: "10 min before", label: "10 min before" },
  { value: "25 min before", label: "25 min before" },
  { value: "1 hour before", label: "1 hour before" },
];

export function ProtaskActivityDialog({
  open,
  dialogId,
  onClose,
  onSubmit,
}: {
  open: boolean;
  dialogId: string;
  onClose: () => void;
  onSubmit: (draft: ProtaskActivityDraft) => void;
}) {
  const kind: ProtaskActivityDraft["kind"] = dialogId.includes("notes") ? "notes" : dialogId.includes("meet") ? "meet" : "call";
  const title = kind === "notes" ? "Add Notes" : kind === "meet" ? "Add Meet" : "Add Call";

  return (
    <Modal open={open} onClose={onClose} title={title} width="w-[720px]">
      {open ? (
        <ActivityDialogBody
          key={dialogId}
          kind={kind}
          initialMode={kind === "notes" ? "notes" : dialogId.includes("log") ? "log" : "schedule"}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      ) : null}
    </Modal>
  );
}

type ActivityDialogDraft = { title: string; description: string; date: string; purpose: string; reminder: string; result: string };

const emptyActivityDraft: ActivityDialogDraft = { title: "", description: "", date: "", purpose: "", reminder: "", result: "" };

// Remounted per open so Cancel always discards the draft.
function ActivityDialogBody({
  kind,
  initialMode,
  onClose,
  onSubmit,
}: {
  kind: ProtaskActivityDraft["kind"];
  initialMode: ProtaskActivityDraft["mode"];
  onClose: () => void;
  onSubmit: (draft: ProtaskActivityDraft) => void;
}) {
  const [mode, setMode] = useState(initialMode);
  const [draft, setDraft] = useState(emptyActivityDraft);
  const [error, setError] = useState<string | undefined>();
  const submitLabel = kind === "notes" ? "Add Notes" : mode === "log" ? "Add Log" : kind === "meet" ? "Add Meet" : "Add Schedule";

  const update = (key: keyof ActivityDialogDraft) => (value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setError(undefined);
  };

  const submit = () => {
    const title = draft.title.trim().replace(/\s+/g, " ");
    const description = draft.description.trim();
    const dateInput = draft.date.trim();
    const date = dateInput ? parseProtaskDate(dateInput) : null;
    const message = !title
      ? "Title is required"
      : title.length > ACTIVITY_TITLE_MAX
        ? `Title must be ${ACTIVITY_TITLE_MAX} characters or fewer`
        : !description
          ? "Description is required"
          : description.length > ACTIVITY_DESCRIPTION_MAX
            ? `Description must be ${ACTIVITY_DESCRIPTION_MAX} characters or fewer`
            : mode === "schedule" && dateInput && !date
              ? "Use a valid date like 14 Feb 2025"
              : undefined;
    if (message) {
      setError(message);
      return;
    }
    const optional = (value: string) => value.trim().replace(/\s+/g, " ") || undefined;
    onSubmit({
      kind,
      mode,
      title,
      description,
      ...(mode === "schedule"
        ? {
            date: date ? date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : undefined,
            purpose: optional(draft.purpose),
            reminder: optional(draft.reminder),
          }
        : mode === "log"
          ? { result: optional(draft.result) }
          : {}),
    });
    onClose();
  };

  return (
    <>
      <div className="flex flex-col gap-5 p-6">
        {kind !== "notes" ? (
          <div role="tablist" className="grid grid-cols-2 border-b border-fg-grey-200">
            <ActivityDialogTab active={mode === "schedule"} onSelect={() => setMode("schedule")}>Schedule</ActivityDialogTab>
            <ActivityDialogTab active={mode === "log"} onSelect={() => setMode("log")}>Log</ActivityDialogTab>
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="rounded-xl bg-fg-red-100 px-4 py-3 text-sm font-medium leading-5 tracking-fg text-fg-red">
            {error}
          </p>
        ) : null}
        <TextField label="Title" placeholder="Type name. . ." value={draft.title} onChange={update("title")} />
        <TextArea label="Description" placeholder="Type description. . ." rows={6} autoGrow={false} value={draft.description} onChange={update("description")} />
        {mode === "schedule" ? (
          <>
            <TextField label="Purpose" placeholder="Type purpose. . ." value={draft.purpose} onChange={update("purpose")} />
            <SelectOption label="Reminder" width="100%" placeholder="Select reminder" options={reminderOptions} value={draft.reminder} onChange={update("reminder")} />
            <TextField
              label="Date"
              placeholder="e.g. 14 Feb 2025"
              iconLeft={<CalendarMinimalisticBoldIcon size={18} />}
              value={draft.date}
              onChange={update("date")}
            />
          </>
        ) : mode === "log" ? (
          <TextField label="Result" placeholder="Type result. . ." value={draft.result} onChange={update("result")} />
        ) : null}
      </div>
      <div className="flex justify-between gap-3 border-t border-fg-grey-200 p-6">
        <Button color="grey" variant="tertiary" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={submit}>{submitLabel}</Button>
      </div>
    </>
  );
}

function ActivityDialogTab({ active, onSelect, children }: { active: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <Button
      variant="unstyled"
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onSelect}
      className={`flex flex-col items-center gap-4 text-sm font-medium leading-5 tracking-fg ${active ? "text-fg-blue" : "text-fg-grey-700"}`}
    >
      <span>{children}</span>
      <span className={`h-0.5 w-full ${active ? "bg-fg-blue" : "bg-transparent"}`} />
    </Button>
  );
}

export function ProtaskBarStatistic({
  data,
  color = "blue",
}: {
  data: Array<{ value: number; label: string }>;
  color?: AccentColor;
}) {
  return (
    <Panel variant="custom" className="rounded-[20px] bg-fg-grey-50 p-5">
      <BarChart
        data={data}
        accent={color}
        barWidth="wide"
        height="h-56"
        activeIndex={5}
        showLabels
        showTooltip
        tooltipValue="$12,201"
        tooltipTrend="up"
        color={color === "blue" ? "bg-fg-blue-500" : "bg-fg-violet"}
        inactiveColor={color === "blue" ? "bg-fg-blue-500" : "bg-fg-violet"}
      />
    </Panel>
  );
}
