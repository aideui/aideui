"use client";

import { Input as InputPrimitive } from "@base-ui/react/input";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { CloseCircleLinear } from "../../../icons";
import { useInheritedDisabled } from "../../../internal/disabled-scope";
import { useAgentControl } from "../../../lib/agent-control";
import { cn } from "../../../lib/utils";
import { FieldFrame } from "./field-utils";
import { floatingFieldClass, floatingInputClass, type FloatingFieldShape } from "./floating-field";
import { formAccents, type FormAccentColor } from "./form-utils";

export interface TagInputProps {
  value?: string[];
  defaultValue?: string[];
  onChange?: (tags: string[]) => void;
  label?: string;
  placeholder?: string;
  /** Upper limit; the input disables when reached. */
  max?: number;
  /** Return an error message to reject a tag, e.g. an invalid email. */
  validate?: (tag: string) => string | null | undefined;
  /** Keys that commit the typed text, besides Enter. */
  separators?: string[];
  /** Split a pasted address list on whitespace without splitting typed labels. */
  pasteWhitespace?: boolean;
  /** Navigate tags with arrow keys. Backspace selects before removing. */
  keyboardSelection?: boolean;
  disabled?: boolean;
  errorMessage?: string;
  name?: string;
  color?: FormAccentColor;
  shape?: FloatingFieldShape;
  locale?: "zh" | "en";
  className?: string;
}

/** Free-form multiple values: keywords, email recipients, labels. Paste a list to add several at once. */
export function TagInput({ value, defaultValue = [], onChange, label, placeholder, max, validate, separators = [",", "，"], pasteWhitespace = false, keyboardSelection = false, disabled: ownDisabled = false, errorMessage, name, color = "blue", shape = "rounded", locale = "zh", className }: TagInputProps) {
  const disabled = useInheritedDisabled(ownDisabled);
  const [inner, setInner] = useState(defaultValue);
  const tags = value ?? inner;
  const [draft, setDraft] = useState("");
  const [rejected, setRejected] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const chipRefs = useRef(new Map<string, HTMLSpanElement>());
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const errorId = useId();
  const accent = formAccents[color];
  const full = max !== undefined && tags.length >= max;
  const message = rejected ?? errorMessage;
  const state = disabled ? "disabled" : message ? "error" : "idle";

  function update(next: string[]) {
    if (disabled) return;
    setSelected(null);
    if (value === undefined) setInner(next);
    onChange?.(next);
  }

  // The agent replaces the whole list; values the field would reject are left out and the reason shown.
  const splitter = new RegExp(`[${separators.map(char => char.replace(/[\\\]^-]/g, "\\$&")).join("")}\\n]`);
  // Trimmed and deduplicated as typing them would be; validation still decides what is kept.
  const agentTags = (next: unknown) => [...new Set((Array.isArray(next) ? next.map(String) : String(next).split(splitter)).map(text => text.trim()).filter(Boolean))].slice(0, max);
  useAgentControl(fieldRef, {
    kind: "tags",
    label: label ?? placeholder,
    value: tags,
    maxCount: max,
    disabled,
    normalize: agentTags,
    set: (next) => {
      if (disabled) return;
      let problem: string | null = null;
      const accepted = agentTags(next).filter(tag => {
        const message = validate?.(tag);
        if (message) problem ??= message;
        return !message;
      });
      setRejected(problem);
      update(accepted);
    },
  });

  /** Adds every valid value; invalid ones stay in the input with the first error shown. */
  function add(raw: string, pasted = false) {
    setSelected(null);
    const candidates = raw.split(splitter).flatMap(part => pasted && pasteWhitespace ? part.split(/\s+/) : [part]).map(text => text.trim()).filter(Boolean);
    const next = [...tags];
    const invalid: string[] = [];
    let problem: string | null = null;
    for (const tag of candidates) {
      if (max !== undefined && next.length >= max) break;
      if (next.includes(tag)) {
        const chip = chipRefs.current.get(tag);
        if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
          chip?.animate?.([{ opacity: 1 }, { opacity: .35 }, { opacity: 1 }], { duration: 320 });
        }
        continue;
      }
      const message = validate?.(tag);
      if (message) { invalid.push(tag); problem ??= message; continue; }
      next.push(tag);
    }
    setRejected(problem);
    setDraft(invalid.join(separators[0] ?? ","));
    if (next.length !== tags.length) update(next);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (keyboardSelection && !draft && tags.length) {
      const index = selected === null ? -1 : tags.indexOf(selected);
      if (event.key === "ArrowLeft" || event.key === "ArrowRight" || event.key === "Escape") {
        if (index === -1 && event.key !== "ArrowLeft") return;
        event.preventDefault();
        setSelected(event.key === "Escape" ? null : event.key === "ArrowLeft"
          ? tags[index < 0 ? tags.length - 1 : Math.max(0, index - 1)] : tags[index + 1] ?? null);
        return;
      }
      if (event.key === "Backspace" || (event.key === "Delete" && index >= 0)) {
        event.preventDefault();
        if (event.repeat) return;
        if (index < 0) setSelected(tags[tags.length - 1]);
        else update(tags.filter((_, i) => i !== index));
        return;
      }
    }
    if (event.key === "Enter" || separators.includes(event.key)) {
      if (!draft.trim()) return;
      event.preventDefault();
      add(draft);
    } else if (event.key === "Backspace" && !draft && tags.length) {
      update(tags.slice(0, -1));
    }
  }

  return (
    <FieldFrame label={label} errorMessage={message ?? undefined} showError={state === "error"} errorId={errorId} inputId={inputId} className={cn("max-w-full", className)}>
      <div
        ref={fieldRef}
        onClick={() => inputRef.current?.focus()}
        className={cn(floatingFieldClass({ state, shape, color }), "min-h-12 flex-wrap gap-1.5 py-2 cursor-text")}
      >
        {tags.map(tag => (
          <span key={tag} ref={node => { if (node) chipRefs.current.set(tag, node); else chipRefs.current.delete(tag); }}
            data-selected={selected === tag || undefined} className={cn(selected === tag && "ring-2 ring-current", "inline-flex max-w-full items-center gap-0.5 rounded-full py-1 pl-2.5 pr-1.5 text-xs font-medium leading-[18px] tracking-fg", accent.bgTint, accent.text)}>
            <span className="truncate">{tag}</span>
            {!disabled && (
              <button type="button" aria-label={`${locale === "en" ? "Remove" : "移除"} ${tag}`} onClick={event => { event.stopPropagation(); update(tags.filter(item => item !== tag)); inputRef.current?.focus(); }} className="flex size-[18px] shrink-0 cursor-pointer items-center justify-center">
                <CloseCircleLinear size={14} />
              </button>
            )}
            {name && <input type="hidden" name={name} value={tag} disabled={disabled || undefined} />}
          </span>
        ))}
        {keyboardSelection && <span role="status" className="sr-only">{selected && tags.includes(selected) ? (locale === "en" ? "Selected " : "已选中 ") + selected : ""}</span>}
        <InputPrimitive
          ref={inputRef}
          id={inputId}
          value={draft}
          disabled={disabled || full}
          aria-invalid={state === "error" || undefined}
          aria-describedby={state === "error" ? errorId : undefined}
          placeholder={tags.length ? undefined : placeholder ?? (locale === "en" ? "Type and press Enter" : "输入后按回车添加")}
          onValueChange={next => { setSelected(null); setDraft(next); if (rejected) setRejected(null); }}
          onKeyDown={onKeyDown}
          onBlur={() => { setSelected(null); if (draft.trim()) add(draft); }}
          onPaste={event => {
            const text = event.clipboardData.getData("text");
            if (!splitter.test(text) && !(pasteWhitespace && /\s/.test(text))) return;
            event.preventDefault();
            add(text, true);
          }}
          className={cn(floatingInputClass(state), "h-7")}
        />
      </div>
    </FieldFrame>
  );
}
