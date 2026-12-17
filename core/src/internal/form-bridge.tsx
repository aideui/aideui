"use client";

import { Field as FieldPrimitive } from "@base-ui/react/field";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { DisabledScope, useInheritedDisabled } from "./disabled-scope";

// Bridges composite form controls (pickers that submit through hidden inputs) into AideUI `Form`,
// using only Base UI's public Field API:
// - Inside a `FormField`, the control renders a nameless `Field.Control` that registers it with the
//   Base UI field (validation, first-invalid focus, disabled exclusion, server errors). Its value is a
//   string token the bridge can decode back into what the control submits.
// - The control's named hidden inputs stay as they were, so native FormData keeps its format.
// - `Form` replaces Base UI's token only for names a bridged control owns; every other value Base UI
//   collected (numbers, booleans, arrays from its own controls) passes through untouched.
// - `Fieldset` / `FormField` `disabled` reach every control below them through one context.

type FormValues = Record<string, unknown>;
type ValidationMode = "onSubmit" | "onBlur" | "onChange";

/**
 * How a control's submitted entries map to the value `Form.onSubmit` reports:
 * - `text`: always one entry (possibly ""), reported as that string;
 * - `optional`: zero or one entry, reported as the string or `null`;
 * - `list`: any number of entries, reported as a string array.
 */
export type FormBridgeCodec = "text" | "optional" | "list";

type Reading = { value: unknown; entries: string[] };

function encode(codec: FormBridgeCodec, entries: string[]) {
  if (codec === "list") return entries.length ? JSON.stringify(entries) : "";
  return entries[0] ?? "";
}

function decode(codec: FormBridgeCodec, token: string): Reading {
  if (codec === "list") {
    let entries: string[] = [];
    try {
      const parsed: unknown = token ? JSON.parse(token) : [];
      if (Array.isArray(parsed)) entries = parsed.map(String);
    } catch {
      entries = [];
    }
    return { value: entries, entries };
  }
  if (codec === "optional") return token ? { value: token, entries: [token] } : { value: null, entries: [] };
  return { value: token, entries: [token] };
}

// ── Inherited disabled ───────────────────────────────────────

export { DisabledScope, useInheritedDisabled };

// ── Form level ───────────────────────────────────────────────

type FieldEntry = { name: string; read: () => Reading | null };
type ValidateResult = string | string[] | null | void;
type Outcome = { invalid: boolean };
type PendingValidation = { round: number; done: Promise<Outcome> };

interface FormBridge {
  validationMode: ValidationMode;
  register: (entry: FieldEntry) => () => void;
  /** Base UI's values with bridged names replaced by what those controls submit. */
  project: (values: FormValues) => FormValues;
  /** Routes one `validate` result; async ones are what a submit waits for. */
  track: (field: object, result: ValidateResult | Promise<ValidateResult>) => ValidateResult | Promise<ValidateResult>;
  forget: (field: object) => void;
}

/** What `Form` wires onto Base UI's `Form`: async-aware submit on top of its synchronous checks. */
export interface FormSubmitGuard {
  /** Capture-phase submit: runs before Base UI validates every field for this submit. */
  beginSubmit: (event: { currentTarget: HTMLFormElement }) => void;
  /** Base UI's `onFormSubmit`: every synchronous check passed. */
  submit: (values: FormValues, onSubmit: ((values: FormValues) => void) | undefined) => void;
}

const FormBridgeContext = createContext<FormBridge | null>(null);

/** Shown for a validator that rejected; the error itself goes to `reportError`, never to the UI. */
const VALIDATION_FAILED_MESSAGE = "校验失败，请稍后重试";

function reportFailure(error: unknown) {
  if (typeof globalThis.reportError === "function") globalThis.reportError(error);
  else console.error(error);
}

function hasMessages(result: ValidateResult) {
  return result != null && [result].flat().some(Boolean);
}

function readEntries(form: HTMLFormElement | null) {
  const FormDataClass = form?.ownerDocument.defaultView?.FormData;
  return form && FormDataClass ? [...new FormDataClass(form).entries()] : [];
}

function sameEntries(left: [string, FormDataEntryValue][], right: [string, FormDataEntryValue][]) {
  return left.length === right.length && left.every(([name, value], index) => right[index][0] === name && right[index][1] === value);
}

function isPromiseLike(value: unknown): value is PromiseLike<ValidateResult> {
  return typeof value === "object" && value !== null && typeof (value as { then?: unknown }).then === "function";
}

export function useFormBridge(validationMode: ValidationMode): FormBridge & FormSubmitGuard {
  const fields = useRef(new Map<object, FieldEntry>());
  const formRef = useRef<HTMLFormElement | null>(null);
  const pending = useRef(new Map<object, PendingValidation>());
  const latest = useRef(new Map<object, Promise<ValidateResult> | null>());
  const round = useRef(0);
  const mounted = useRef(false);
  const [focusRequest, setFocusRequest] = useState(0);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  // Base UI publishes the async errors itself; focus the first one as its synchronous submit does.
  useEffect(() => {
    if (!focusRequest) return;
    const target = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (!target) return;
    target.focus();
    if (target.tagName === "INPUT") (target as HTMLInputElement).select();
  }, [focusRequest]);

  const track = useCallback<FormBridge["track"]>((field, result) => {
    if (!isPromiseLike(result)) {
      pending.current.delete(field);
      latest.current.set(field, null);
      return result;
    }
    // A rejected validator is reported once here and settles as a generic failure, so Base UI shows
    // an error, nothing is left pending and no unhandled rejection remains.
    const own = Promise.resolve(result).then(
      settled => settled,
      (error: unknown) => { reportFailure(error); return VALIDATION_FAILED_MESSAGE; },
    );
    // Superseded by a newer async check of the same field: follow that one, so a late older result
    // can never publish over the newer state.
    const handed: Promise<ValidateResult> = own.then(settled => {
      const newest = latest.current.get(field);
      return newest && newest !== handed ? newest : settled;
    });
    latest.current.set(field, handed);
    // Resolves after Base UI has resumed on `handed` and published: Base UI's reaction is registered
    // when `handed` is returned, this one only once `own` settles.
    const done = own.then(() => handed.then(settled => ({ invalid: hasMessages(settled) })));
    pending.current.set(field, { round: round.current, done });
    return handed;
  }, []);

  const forget = useCallback((field: object) => {
    pending.current.delete(field);
    latest.current.delete(field);
  }, []);

  const beginSubmit = useCallback<FormSubmitGuard["beginSubmit"]>(event => {
    formRef.current = event.currentTarget;
    round.current += 1;
  }, []);
  const project = useCallback((values: FormValues) => {
    const groups = new Map<string, Reading[]>();
    for (const { name, read } of fields.current.values()) {
      // Absent from Base UI's values means Base UI left the field out (disabled, another form).
      if (!Object.hasOwn(values, name)) continue;
      const reading = read();
      if (reading) groups.set(name, [...(groups.get(name) ?? []), reading]);
    }
    if (groups.size === 0) return values;
    const next = { ...values };
    // Several bridged fields under one name submit every entry, as FormData.getAll would.
    for (const [name, readings] of groups) next[name] = readings.length === 1 ? readings[0].value : readings.flatMap(reading => reading.entries);
    return next;
  }, []);

  const submit = useCallback<FormSubmitGuard["submit"]>((values, onSubmit) => {
    const submitRound = round.current;
    const projected = project(values);
    const waiting = [...pending.current].filter(([, validation]) => validation.round === submitRound);
    if (waiting.length === 0) {
      onSubmit?.(projected);
      return;
    }
    const before = readEntries(formRef.current);
    Promise.all(waiting.map(([, validation]) => validation.done))
      .then(outcomes => {
        const superseded = waiting.some(([field, validation]) => pending.current.get(field) !== validation);
        // Unmounted, submitted again, re-validated or edited meanwhile: this submit is stale.
        if (!mounted.current || round.current !== submitRound || superseded || !sameEntries(before, readEntries(formRef.current))) return;
        if (outcomes.some(outcome => outcome.invalid)) {
          setFocusRequest(count => count + 1);
          return;
        }
        onSubmit?.(projected);
      })
      .catch(reportFailure);
  }, [project]);

  return useMemo(() => ({
    validationMode,
    project,
    track,
    forget,
    beginSubmit,
    submit,
    register: (entry: FieldEntry) => {
      const key = {};
      fields.current.set(key, entry);
      return () => { fields.current.delete(key); };
    },
  }), [validationMode, project, track, forget, beginSubmit, submit]);
}

export function FormBridgeProvider({ bridge, children }: { bridge: FormBridge; children: ReactNode }) {
  return <FormBridgeContext.Provider value={bridge}>{children}</FormBridgeContext.Provider>;
}

// ── Field level ──────────────────────────────────────────────

type ControlSlot = { codec: FormBridgeCodec; input: RefObject<HTMLInputElement | null> };

interface FieldBridge {
  name: string;
  /** Makes `slot` the field's bridged control; returns the detach. */
  attach: (slot: ControlSlot) => () => void;
  /** Validates now when the form validates on blur (a popup closing counts as leaving the control). */
  commitOnLeave: () => void;
}

const FieldBridgeContext = createContext<FieldBridge | null>(null);

type Validate = (value: unknown, values: FormValues) => string | string[] | null | void | Promise<string | string[] | null | void>;

/** Wiring for one `FormField`: registration with `Form`, typed `validate` arguments, blur commits. */
export function useFieldBridge(name: string, validate: Validate | undefined) {
  const form = useContext(FormBridgeContext);
  const slot = useRef<ControlSlot | null>(null);
  const actionsRef = useRef<{ validate: () => void } | null>(null);
  const validationMode = form?.validationMode ?? "onSubmit";

  useLayoutEffect(() => {
    if (!form) return;
    return form.register({
      name,
      read: () => {
        const current = slot.current;
        // Live DOM value: read at submit time, after every change has rendered.
        return current?.input.current ? decode(current.codec, current.input.current.value) : null;
      },
    });
  }, [form, name]);

  const field = useMemo<FieldBridge>(() => ({
    name,
    attach: (next: ControlSlot) => {
      slot.current = next;
      return () => { if (slot.current === next) slot.current = null; };
    },
    commitOnLeave: () => { if (validationMode === "onBlur") actionsRef.current?.validate(); },
  }), [name, validationMode]);

  const [trackingKey] = useState(() => ({}));
  useEffect(() => () => form?.forget(trackingKey), [form, trackingKey]);

  const bridgedValidate: Validate | undefined = validate && ((value, values) => {
    const current = slot.current;
    const typed = current ? decode(current.codec, value == null ? "" : String(value)).value : value;
    const result = validate(typed, form ? form.project(values) : values);
    return form ? form.track(trackingKey, result) : result;
  });

  return { field, actionsRef, validate: bridgedValidate };
}

export function FieldBridgeProvider({ field, children }: { field: FieldBridge; children: ReactNode }) {
  return <FieldBridgeContext.Provider value={field}>{children}</FieldBridgeContext.Provider>;
}

// ── Control level ────────────────────────────────────────────

type FieldLink = { invalid: boolean; labelledBy?: string; describedBy?: string };
const NO_LINK: FieldLink = { invalid: false };

function LinkReport({ link, onReport }: { link: FieldLink; onReport: (link: FieldLink) => void }) {
  const { invalid, labelledBy, describedBy } = link;
  useLayoutEffect(() => { onReport({ invalid, labelledBy, describedBy }); }, [invalid, labelledBy, describedBy, onReport]);
  useLayoutEffect(() => () => onReport(NO_LINK), [onReport]);
  return null;
}

export interface FormControlBridgeOptions {
  /** The control's own `name`; a surrounding `FormField` name takes precedence, as with Base UI controls. */
  name?: string;
  /** The control's own `disabled`. */
  disabled?: boolean;
  /** Native entries submitted under the name, in order. */
  entries: string[];
  codec: FormBridgeCodec;
  /** Element that takes focus when the field asks for it (label click, first invalid field on submit). */
  triggerId: string;
}

export interface FormControlBridge {
  /** Submitted name, or undefined when neither the control nor a `FormField` names it. */
  name: string | undefined;
  /** Own or inherited disabled. */
  disabled: boolean;
  /** The surrounding field is invalid (validation or `Form` errors). */
  invalid: boolean;
  /** For the trigger: the `FormField` label when the control has none of its own. */
  labelledBy: string | undefined;
  /** For the trigger: the `FormField` description and error. */
  describedBy: string | undefined;
  /** Render inside the control: native hidden inputs plus the Base UI field registration. */
  inputs: ReactNode;
  /** Call when the control's popup closes. */
  onLeave: () => void;
}

/** Joins a composite control to `Form` / `FormField` / `Fieldset`. */
export function useFormControlBridge({ name, disabled: ownDisabled, entries, codec, triggerId }: FormControlBridgeOptions): FormControlBridge {
  const field = useContext(FieldBridgeContext);
  const disabled = useInheritedDisabled(ownDisabled);
  const submitName = field?.name ?? name;
  const input = useRef<HTMLInputElement | null>(null);
  const [link, setLink] = useState<FieldLink>(NO_LINK);
  const report = useCallback((next: FieldLink) => {
    setLink(previous => (previous.invalid === next.invalid && previous.labelledBy === next.labelledBy && previous.describedBy === next.describedBy ? previous : next));
  }, []);

  useLayoutEffect(() => {
    if (!field || disabled) return;
    return field.attach({ codec, input });
  }, [field, disabled, codec]);

  const focusTrigger = (event: FocusEvent<HTMLInputElement>) => {
    event.currentTarget.ownerDocument.getElementById(triggerId)?.focus();
  };

  const inputs = (
    <>
      {field && (
        <FieldPrimitive.Control
          ref={input}
          value={encode(codec, entries)}
          disabled={disabled}
          render={(props, state) => {
            const base = props as InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> };
            return (
              <>
                {/* Registration only: no name (the hidden inputs below submit), never typed into. */}
                <input
                  {...base}
                  name={undefined}
                  type="text"
                  readOnly
                  tabIndex={-1}
                  aria-hidden
                  className="sr-only"
                  onFocus={focusTrigger}
                  onBlur={undefined}
                  onKeyDown={undefined}
                />
                <LinkReport
                  link={{ invalid: state.valid === false, labelledBy: base["aria-labelledby"], describedBy: base["aria-describedby"] }}
                  onReport={report}
                />
              </>
            );
          }}
        />
      )}
      {submitName && entries.map((entry, index) => (
        <input key={index} type="hidden" name={submitName} value={entry} disabled={disabled || undefined} />
      ))}
    </>
  );

  const active = field ? link : NO_LINK;
  return {
    name: submitName,
    disabled,
    // A disabled field is never shown invalid (Base UI suppresses its computed validity as well).
    invalid: active.invalid && !disabled,
    labelledBy: active.labelledBy,
    describedBy: active.describedBy,
    inputs,
    onLeave: () => field?.commitOnLeave(),
  };
}
