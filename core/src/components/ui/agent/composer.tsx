"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { AnimatePresence, motion } from "motion/react";
import { createContext, useContext, useLayoutEffect, useRef, useState, type ClipboardEvent, type DragEvent, type KeyboardEvent, type ReactNode } from "react";
import { PlusLinear } from "../../../icons";
import { QuickActionFan, QuickActionGlyph, composerMorph } from "../../../internal/composer-quick-actions";
import { SendButton } from "../../../internal/composer-send";
import { useReducedMotion } from "../../../internal/motion";
import { PromptModelMenu } from "../../../internal/prompt-model-menu";
import { cn } from "../../../lib/utils";
import type { ChatInputBarQuickAction } from "../chat-input-bar";
import type { ComposerModel, ComposerStatus } from "../composer-types";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

/** Where attached files came from. */
export type ComposerFileSource = "drop" | "paste" | "picker";

/** A file the composer turned away before onFiles, and why. */
export type ComposerFileRejection = { file: File; reason: "type" | "size" | "count" };

type ComposerContextValue = {
  value: string;
  setValue: (value: string) => void;
  /** Typing in the field: also ends a walk through history. */
  editValue: (value: string) => void;
  /** Steps through history; false when there is nothing to step to. */
  recallHistory: (direction: -1 | 1) => boolean;
  /** Checks files against the limits and hands on the rest; returns how many were taken. */
  takeFiles: (files: File[], source: ComposerFileSource) => number;
  openFilePicker?: () => void;
  send: () => void;
  canSend: boolean;
  status: ComposerStatus;
  stop?: () => void;
  disabled: boolean;
  placeholder: string;
  quickActions: ChatInputBarQuickAction[];
  quickOpen: boolean;
  setQuickOpen: (open: boolean) => void;
  selectedQuick?: ChatInputBarQuickAction;
  clearQuick: () => void;
  bindInput: (element: HTMLTextAreaElement | null) => void;
  focusInput: () => void;
  locale: AgentLocale;
};

const ComposerContext = createContext<ComposerContextValue | null>(null);

function useComposer(part: string) {
  const context = useContext(ComposerContext);
  if (!context) throw new Error(`${part} must be inside <Composer>`);
  return context;
}

export type ComposerProps = {
  children: ReactNode;
  /**
   * Called with the trimmed text and the quick action picked for it, if any. The text is empty only for an
   * attachment-only send (see hasAttachments). Return a promise to have the message put back when it rejects
   * (see restoreOnError).
   */
  onSend: ((text: string, quickAction?: ChatInputBarQuickAction) => void) | ((text: string, quickAction?: ChatInputBarQuickAction) => Promise<unknown>);
  /** Controlled draft; omit to let the composer keep it. */
  value?: string;
  onValueChange?: (value: string) => void;
  /** "running" turns send into stop. */
  status?: ComposerStatus;
  onStop?: () => void;
  disabled?: boolean;
  placeholder?: string;
  /** Cards that fan out above the input on an empty conversation, as in ChatInputBar. */
  quickActions?: ChatInputBarQuickAction[];
  /** Set false to start with a compact toolbar. The toggle can still open the cards. */
  defaultQuickActionsOpen?: boolean;
  /** Folds the quick-action cards once the conversation has messages. */
  hasMessages?: boolean;
  /** Keep the draft after sending, e.g. until the host confirms. */
  keepOnSend?: boolean;
  /**
   * When onSend returns a promise that rejects, put the text and quick action back, but only for the latest
   * send and only if nothing was edited since. The composer only puts the draft back: the error is rethrown and
   * still surfaces as an unhandled rejection, so the host should show it. Defaults to true; false leaves the
   * promise untouched.
   */
  restoreOnError?: boolean;
  /** The host has attachments ready, so send is allowed with an empty text, as in ChatInputBar. */
  hasAttachments?: boolean;
  /**
   * Files dropped on the composer, pasted into the field or picked through a `pickFiles` action. Turns those
   * three on; the host uploads them and shows them in ComposerHeader.
   */
  onFiles?: (files: File[], source: ComposerFileSource) => void;
  /** Accepted files, in the input accept syntax: ".pdf,image/*". */
  accept?: string;
  /** Most files taken from one drop, paste or pick; pass the room left, e.g. `5 - files.length`. */
  maxFiles?: number;
  /** Largest file in bytes. */
  maxFileSize?: number;
  /** Files left out by accept, maxFileSize or maxFiles. */
  onFilesRejected?: (rejections: ComposerFileRejection[], source: ComposerFileSource) => void;
  /** Shown over the composer while files are dragged over it. */
  dropLabel?: string;
  /** Earlier messages, oldest first. ↑ on the first line and ↓ on the last walk through them; off when omitted. */
  history?: string[];
  locale?: AgentLocale;
  className?: string;
};

/**
 * The composer in parts: pick ComposerInput, ComposerToolbar, ComposerAction, ComposerModelMenu and
 * ComposerSend and lay them out yourself. Same surface, quick-action fan and send button as
 * ChatInputBar, which stays the ready-made version.
 */
export function Composer({ children, onSend, value: controlled, onValueChange, status = "idle", onStop, disabled = false, placeholder, quickActions = [], defaultQuickActionsOpen = true, hasMessages = false, keepOnSend = false, restoreOnError = true, hasAttachments = false, onFiles, accept, maxFiles, maxFileSize, onFilesRejected, dropLabel, history, locale = "zh", className }: ComposerProps) {
  const [draft, setDraft] = useState("");
  const value = controlled ?? draft;
  const setValue = (next: string) => { if (controlled === undefined) setDraft(next); onValueChange?.(next); };
  // A failed send resolves later, so it reads the draft and setters as they are then.
  const latest = useRef({ value, setValue });
  useLayoutEffect(() => { latest.current = { value, setValue }; });
  // A failed send only comes back if it is still the latest send and nothing was edited after it.
  const sends = useRef(0);
  const edits = useRef(0);
  // Where ↑/↓ stand in history, and the draft to come back to past the newest entry.
  const [recall, setRecall] = useState<{ index: number; draft: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const picker = useRef<HTMLInputElement | null>(null);
  // The fan follows the conversation: optionally open while empty, folded once it has messages; a toggle holds until that changes.
  const [quick, setQuick] = useState({ hasMessages, open: defaultQuickActionsOpen && !hasMessages });
  if (quick.hasMessages !== hasMessages) setQuick({ hasMessages, open: defaultQuickActionsOpen && !hasMessages });
  const [selectedId, setSelectedId] = useState<string>();
  const selectedQuick = quickActions.find(action => action.id === selectedId);
  const input = useRef<HTMLTextAreaElement | null>(null);
  const focusInput = () => input.current?.focus();
  const canSend = !disabled && status === "idle" && (value.trim().length > 0 || hasAttachments);
  const setQuickOpen = (open: boolean) => setQuick({ hasMessages, open });
  const quickOpen = quick.open && !disabled;
  const takesFiles = Boolean(onFiles) && !disabled;
  // Losing onFiles or turning disabled mid-drag would otherwise leave the drop target up for the next drag.
  if (!takesFiles && dragging) setDragging(false);

  const takeFiles = (files: File[], source: ComposerFileSource) => {
    if (!onFiles || disabled || !files.length) return 0;
    const rejected: ComposerFileRejection[] = [];
    const taken: File[] = [];
    for (const file of files) {
      if (accept && !matchesAccept(file, accept)) rejected.push({ file, reason: "type" });
      else if (maxFileSize !== undefined && file.size > maxFileSize) rejected.push({ file, reason: "size" });
      else if (maxFiles !== undefined && taken.length >= maxFiles) rejected.push({ file, reason: "count" });
      else taken.push(file);
    }
    if (rejected.length) onFilesRejected?.(rejected, source);
    if (taken.length) onFiles(taken, source);
    return taken.length;
  };

  // If the host shortens or replaces history mid-walk, ↑ starts again from its newest entry and ↓ returns to the draft.
  const recallHistory = (direction: -1 | 1) => {
    const entries = history ?? [];
    const from = recall && recall.index < entries.length ? recall.index : entries.length;
    const index = direction === -1 ? from - 1 : recall ? recall.index + 1 : entries.length;
    if (direction === -1 && index < 0) return false;
    if (direction === 1 && !recall) return false;
    edits.current += 1;
    if (index >= entries.length) { setRecall(null); setValue(recall?.draft ?? value); return true; }
    setRecall({ index, draft: recall?.draft ?? value });
    setValue(entries[index]);
    return true;
  };

  const dragHandlers = takesFiles ? {
    onDragEnter: (event: DragEvent<HTMLDivElement>) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth.current = dragging ? dragDepth.current + 1 : 1;
      setDragging(true);
    },
    onDragOver: (event: DragEvent<HTMLDivElement>) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    },
    onDragLeave: (event: DragEvent<HTMLDivElement>) => {
      if (!hasFiles(event)) return;
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (dragDepth.current === 0) setDragging(false);
    },
    onDrop: (event: DragEvent<HTMLDivElement>) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth.current = 0;
      setDragging(false);
      takeFiles([...event.dataTransfer.files], "drop");
    },
  } : {};

  const context: ComposerContextValue = {
    value,
    setValue,
    editValue: next => { edits.current += 1; setRecall(null); setValue(next); },
    recallHistory,
    takeFiles,
    openFilePicker: takesFiles ? () => picker.current?.click() : undefined,
    canSend,
    status,
    stop: onStop,
    disabled,
    placeholder: selectedQuick?.placeholder ?? placeholder ?? pick(locale, "输入消息…", "Type a message…"),
    quickActions,
    quickOpen,
    setQuickOpen,
    selectedQuick,
    clearQuick: () => { edits.current += 1; setSelectedId(undefined); setQuickOpen(true); focusInput(); },
    bindInput: element => { input.current = element; },
    focusInput,
    locale,
    send: () => {
      if (!canSend) return;
      const sentText = value;
      const sentQuickId = selectedQuick?.id;
      const result = onSend(value.trim(), selectedQuick);
      const after = keepOnSend ? sentText : "";
      if (!keepOnSend) setValue("");
      setSelectedId(undefined);
      setQuickOpen(false);
      setRecall(null);
      const sendNumber = ++sends.current;
      const edited = edits.current;
      if (!restoreOnError || !isPromise(result)) return;
      result.then(undefined, (error: unknown) => {
        const current = latest.current;
        if (sendNumber === sends.current && edited === edits.current && current.value === after) {
          current.setValue(sentText);
          if (sentQuickId) setSelectedId(sentQuickId);
        }
        // Restoring the draft is not handling the error: let it surface as before.
        throw error;
      });
    },
  };

  return (
    <ComposerContext.Provider value={context}>
      <div
        role="group"
        aria-label={pick(locale, "组合输入框", "Message composer")}
        data-has-quick={quickActions.length > 0 || undefined}
        data-quick-open={(quickActions.length > 0 && quickOpen) || undefined}
        data-multiline
        data-prompt-status={status}
        className={cn("forge-composer-shell", className)}
      >
        {quickActions.length > 0 && (
          <QuickActionFan
            actions={quickActions}
            open={quickOpen}
            selectedId={selectedId}
            disabled={disabled}
            label={pick(locale, "快捷操作", "Quick actions")}
            onChoose={action => { edits.current += 1; setSelectedId(action.id); setQuickOpen(false); action.onClick?.(); focusInput(); }}
            onClose={() => { setQuickOpen(false); focusInput(); }}
          />
        )}
        <div
          {...dragHandlers}
          data-dragging={dragging || undefined}
          onPointerDown={event => { if (event.target === event.currentTarget) { event.preventDefault(); focusInput(); } }}
          className="forge-composer-surface relative flex min-w-0 flex-col gap-3 rounded-2xl bg-background p-4 outline outline-1 outline-border focus-within:outline-foreground/30"
        >
          {children}
          {takesFiles && (
            <input
              ref={picker}
              type="file"
              hidden
              tabIndex={-1}
              accept={accept}
              multiple={maxFiles !== 1}
              onChange={event => { takeFiles([...(event.currentTarget.files ?? [])], "picker"); event.currentTarget.value = ""; }}
            />
          )}
          {takesFiles && dragging && (
            <div aria-hidden="true" className="forge-composer-drop pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-background/90 text-sm font-medium tracking-fg text-foreground outline-dashed outline-2 outline-offset-[-2px] outline-foreground/60">
              {dropLabel ?? pick(locale, "松开即可添加文件", "Drop files to attach")}
            </div>
          )}
        </div>
      </div>
    </ComposerContext.Provider>
  );
}

function isPromise(value: unknown): value is Promise<unknown> {
  return typeof (value as Promise<unknown> | undefined)?.then === "function";
}

/** Only file drags open the drop target; dragged text keeps the browser's own handling. */
function hasFiles(event: DragEvent) {
  return [...event.dataTransfer.types].includes("Files");
}

/** The input accept syntax: extensions, exact MIME types and type/* wildcards. */
function matchesAccept(file: File, accept: string) {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept.split(",").map(token => token.trim().toLowerCase()).filter(Boolean).some(token => {
    if (token.startsWith(".")) return name.endsWith(token);
    if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
    return type === token;
  });
}

/** Anything above the input inside the surface: attachments, a reply quote, the prompt queue. */
export function ComposerHeader({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex min-w-0 flex-col gap-2", className)}>{children}</div>;
}

export type ComposerInputProps = {
  /** Visible rows before the field grows. */
  rows?: number;
  /** Rows it grows to before scrolling. */
  maxRows?: number;
  /** Enter sends and Shift+Enter breaks the line; off makes Enter a line break and ⌘/Ctrl+Enter sends. */
  sendOnEnter?: boolean;
  label?: string;
  className?: string;
};

/** The text field: grows with its text, shows the picked quick action as a removable chip. */
export function ComposerInput({ rows = 2, maxRows = 8, sendOnEnter = true, label, className }: ComposerInputProps) {
  const composer = useComposer("ComposerInput");
  const reduced = useReducedMotion();
  const { value, bindInput } = composer;
  const field = useRef<HTMLTextAreaElement | null>(null);
  const caretToEnd = useRef(false);
  useLayoutEffect(() => {
    const element = field.current;
    if (!element) return;
    if (caretToEnd.current) { caretToEnd.current = false; element.setSelectionRange(element.value.length, element.value.length); }
    const fit = () => {
      element.style.height = "auto";
      const line = parseFloat(getComputedStyle(element).lineHeight) || 20;
      element.style.height = `${Math.min(element.scrollHeight, line * maxRows)}px`;
    };
    fit();
    // Selecting a card or resizing the container changes line wrapping without editing the draft.
    if (typeof ResizeObserver === "undefined") return;
    let width = element.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width === element.clientWidth) return;
      width = element.clientWidth;
      fit();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [value, rows, maxRows]);
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Escape" && composer.quickActions.length && composer.quickOpen) {
      event.preventDefault();
      event.stopPropagation();
      composer.setQuickOpen(false);
      return;
    }
    if (composer.selectedQuick && (event.key === "Escape" || (event.key === "Backspace" && !value))) { event.preventDefault(); event.stopPropagation(); composer.clearQuick(); return; }
    const submit = sendOnEnter ? event.key === "Enter" && !event.shiftKey : event.key === "Enter" && (event.metaKey || event.ctrlKey);
    if (submit) { event.preventDefault(); composer.send(); return; }
    if ((event.key === "ArrowUp" || event.key === "ArrowDown") && !event.shiftKey && !event.altKey && !event.metaKey && !event.ctrlKey) {
      // Only from the first or last line, so arrows still move the caret inside a longer message.
      const { selectionStart, selectionEnd, value: text } = event.currentTarget;
      if (selectionStart !== selectionEnd) return;
      const edge = event.key === "ArrowUp" ? !text.slice(0, selectionStart).includes("\n") : !text.slice(selectionEnd).includes("\n");
      if (edge && composer.recallHistory(event.key === "ArrowUp" ? -1 : 1)) { event.preventDefault(); caretToEnd.current = true; }
    }
  };
  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = [...event.clipboardData.files];
    // Keep the browser's paste when nothing was taken, so text copied with rejected files still lands.
    if (files.length && composer.takeFiles(files, "paste") > 0) event.preventDefault();
  };
  return (
    <div className="flex min-w-0 flex-wrap items-start gap-2">
      <AnimatePresence initial={false}>
        {composer.selectedQuick && (
          <motion.button
            key={composer.selectedQuick.id}
            type="button"
            onClick={composer.clearQuick}
            aria-label={pick(composer.locale, `移除操作：${composer.selectedQuick.label}`, `Remove ${composer.selectedQuick.label}`)}
            className={`forge-quick-chip forge-quick-chip--${composer.selectedQuick.kind ?? "custom"}`}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={reduced ? { duration: 0 } : composerMorph}
          >
            {composer.selectedQuick.icon ?? (composer.selectedQuick.kind && <QuickActionGlyph id={composer.selectedQuick.kind} />)}<span>{composer.selectedQuick.label}</span><span aria-hidden="true">×</span>
          </motion.button>
        )}
      </AnimatePresence>
      <textarea
        ref={element => { field.current = element; bindInput(element); }}
        dir="auto"
        rows={rows}
        value={value}
        disabled={composer.disabled}
        placeholder={composer.placeholder}
        aria-label={label ?? pick(composer.locale, "消息内容", "Message")}
        onChange={event => composer.editValue(event.target.value)}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        className={cn("min-w-0 flex-1 basis-[8rem] resize-none bg-transparent text-sm leading-6 tracking-fg text-fg-black outline-none placeholder:text-fg-grey-600 disabled:cursor-not-allowed", className)}
      />
    </div>
  );
}

/** The row under the input. Put actions first and wrap the right-hand group in `<span className="ml-auto">`. */
export function ComposerToolbar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex min-w-0 flex-wrap items-center gap-2", className)}>{children}</div>;
}

export type ComposerActionProps = {
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
  /** Toggles the quick-action cards instead of calling onClick. */
  toggleQuickActions?: boolean;
  /** Opens the file picker; picked files go to Composer onFiles. */
  pickFiles?: boolean;
  active?: boolean;
  /** Shows the label next to the icon. */
  showLabel?: boolean;
};

/** A toolbar button: attach, dictate, web search, or the + that brings the quick-action cards back. */
export function ComposerAction({ label, icon, onClick, toggleQuickActions = false, pickFiles = false, active, showLabel = false }: ComposerActionProps) {
  const composer = useComposer("ComposerAction");
  const opener = useRef<HTMLButtonElement>(null);
  const moveToCards = useRef(false);
  useLayoutEffect(() => {
    if (!toggleQuickActions || !moveToCards.current) return;
    moveToCards.current = false;
    if (composer.quickOpen) opener.current?.closest(".forge-composer-shell")?.querySelector<HTMLButtonElement>(".forge-quick-card:enabled")?.focus();
  }, [composer.quickOpen, toggleQuickActions]);
  const pressed = toggleQuickActions ? composer.quickOpen : active;
  const press = () => (toggleQuickActions ? composer.setQuickOpen(!composer.quickOpen) : pickFiles ? composer.openFilePicker?.() : onClick?.());
  // A plain action stays a button; an on/off action is a Base UI toggle (aria-pressed).
  const Element = pressed === undefined ? "button" : TogglePrimitive;
  return (
    <Element
      ref={opener}
      onKeyDown={event => {
        if (!toggleQuickActions) return;
        if (event.key === "ArrowUp") {
          event.preventDefault();
          if (composer.quickOpen) opener.current?.closest(".forge-composer-shell")?.querySelector<HTMLButtonElement>(".forge-quick-card:enabled")?.focus();
          else {
            moveToCards.current = true;
            composer.setQuickOpen(true);
          }
        } else if (event.key === "Escape" && composer.quickOpen) {
          event.preventDefault();
          event.stopPropagation();
          composer.setQuickOpen(false);
          composer.focusInput();
        }
      }}
      type="button"
      aria-label={label}
      title={label}
      {...(pressed === undefined ? { onClick: press } : { pressed, onPressedChange: press })}
      disabled={composer.disabled || (toggleQuickActions ? !composer.quickActions.length : pickFiles ? !composer.openFilePicker : !onClick)}
      className={cn("forge-composer-plus inline-flex h-[34px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-[13px] leading-5 font-medium text-fg-grey-700 hover:bg-foreground/5 hover:text-foreground aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-[background-color,color,scale] motion-safe:duration-[160ms] motion-safe:active:scale-95", showLabel ? "px-2.5" : "w-[34px]", showLabel && labelTracking(label))}
    >
      {icon ?? <PlusLinear size={18} className={cn("motion-safe:transition-transform motion-safe:duration-[200ms]", toggleQuickActions && composer.quickOpen && "rotate-45")} />}
      {showLabel && label}
    </Element>
  );
}

export type ComposerModelMenuProps = {
  models: ComposerModel[];
  model?: string;
  onModelChange?: (id: string) => void;
  label?: string;
};

/** The model picker from ChatInputBar, as a toolbar part. */
export function ComposerModelMenu({ models, model, onModelChange, label }: ComposerModelMenuProps) {
  const composer = useComposer("ComposerModelMenu");
  const [open, setOpen] = useState(false);
  if (!models.length) return null;
  return <PromptModelMenu models={models} model={model} label={label ?? pick(composer.locale, "选择模型", "Model")} disabled={composer.disabled || !onModelChange} open={open} onOpenChange={setOpen} onModelChange={onModelChange} />;
}

/** Send, or stop while a reply streams. */
export function ComposerSend({ label, stopLabel, stoppingLabel }: { label?: string; stopLabel?: string; stoppingLabel?: string }) {
  const composer = useComposer("ComposerSend");
  return (
    <SendButton
      status={composer.status}
      onStop={composer.stop}
      stopLabel={stopLabel ?? pick(composer.locale, "停止生成", "Stop")}
      stoppingLabel={stoppingLabel ?? pick(composer.locale, "正在停止…", "Stopping…")}
      onClick={composer.send}
      disabled={!composer.canSend}
      sendLabel={label}
      compact
    />
  );
}
