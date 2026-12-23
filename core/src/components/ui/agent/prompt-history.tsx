"use client";

import { useId, useRef, useState } from "react";
import { ArrowUpLinear, CloseCircleLinear, ShareLinear, PenLinear, FolderLinear, DocumentTextLinear, AltArrowDownLinear, WidgetLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type PromptRevision = {
  id: string;
  text: string;
  file?: string;
  /** Attachment names in display order. Falls back to file when empty. */
  files?: string[];
  cost?: string;
  answer?: string;
};

export type PromptHistoryItem = {
  id: string;
  current: string;
  versions: PromptRevision[];
};

export type PromptHistoryProps = {
  title: string;
  items: PromptHistoryItem[];
  summary?: string;
  onSelect: (itemId: string, versionId: string) => void;
  /** Append a new version to this prompt, keeping the source and its response. */
  onResend: (itemId: string, sourceId: string, text: string) => void;
  locale?: AgentLocale;
  className?: string;
};

/** Edit a prompt in place, preserving prior revisions on the same rail. */
export function PromptHistory({ title, items, summary, onSelect, onResend, locale = "zh", className }: PromptHistoryProps) {
  const [draft, setDraft] = useState<{ item: string; source: string; text: string }>();
  const historyId = useId();
  const restoreFocus = useRef<string | null>(null);
  const heading = pick(locale, "提示词历史", "Prompt history");
  const send = pick(locale, "重新发送", "Resend");
  const cancel = pick(locale, "取消编辑", "Cancel edit");
  const [reply, setReply] = useState<string>();
  return (
    <section className={cn("forge-surface-card w-full min-w-0 max-w-[580px] rounded-xl bg-background pb-2.5 text-[13px] leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}>
      <header className="flex flex-wrap items-center gap-x-2 pl-3.5 pr-4 pt-3 pb-1.5">
        <ShareLinear size={16} className="text-fg-grey-700" />
        <h3 className={cn("shrink-0 font-medium", labelTracking(heading))}>{heading}</h3>
        <span className={cn("min-w-0 flex-1 truncate text-fg-grey-700", labelTracking(title))} title={title}>{title}</span>
        <span aria-live="polite" className="ml-auto text-xs text-fg-grey-700 tabular-nums">{summary}</span>
      </header>
      <ol className="px-3.5">
        {items.map((item, row) => (
          <li key={item.id} className="relative pl-6">
            {item.versions.map((version, index) => {
              const active = version.id === item.current;
              const editing = draft?.item === item.id && draft.source === version.id;
              const edit = pick(locale, `编辑：${version.text}`, `Edit: ${version.text}`);
              const key = JSON.stringify([item.id, version.id]);
              const branch = item.versions.length > 1;
              const files = version.files?.length ? version.files : version.file ? [version.file] : [];
              const first = !index && !row;
              const last = index === item.versions.length - 1 && row === items.length - 1;
              const metaId = historyId + "-" + row + "-" + index;
              const marker = <>
                {!(first && last) && <span aria-hidden className={cn(
                  "absolute -left-4 w-px origin-top bg-fg-grey-300 motion-safe:animate-[forge-checkpoint-line_240ms_ease-out]",
                  first ? "top-[15px]" : "top-0", last ? "h-[15px]" : "bottom-0"
                )} />}
                <span aria-hidden className={cn("absolute", index
                  ? "-left-4 top-0 h-[15px] w-6 origin-top rounded-bl-lg border-b border-l border-fg-grey-300 motion-safe:animate-[forge-checkpoint-line_240ms_ease-out]"
                  : "-left-4 top-[15px] -translate-1/2 rounded-full ring-2 ring-background",
                  !index && (row === items.length - 1 ? "size-2 bg-foreground" : "size-1.5 bg-fg-grey-500"))} />
                <WidgetLinear aria-hidden size={16} className="shrink-0 text-fg-grey-700" />
              </>;
              if (editing) {
                const text = draft.text.trim();
                const valid = !!text && text !== version.text.trim();
                const finish = () => {
                  restoreFocus.current = item.id;
                  setDraft(undefined);
                };
                const submit = () => {
                  if (!valid) return;
                  onResend(item.id, version.id, text);
                  finish();
                };
                return (
                  <div key={version.id} className={cn("relative flex min-h-[30px] items-center gap-0.5", index > 0 && "pl-3")}>
                    {marker}
                    <div className="flex h-[26px] min-w-0 flex-1 items-center gap-1 rounded-[7px] bg-fg-grey-100 pr-[3px] pl-1.5 motion-safe:animate-[forge-tabs-content-in_200ms_ease-out]">
                      <input autoFocus aria-label={edit} className="h-full min-w-0 flex-1 bg-transparent font-medium outline-offset-1 focus-visible:outline-1" value={draft.text}
                        onChange={event => setDraft({ ...draft, text: event.target.value })}
                        onKeyDown={event => {
                          if (event.nativeEvent.isComposing) return;
                          if (event.key === "Enter") { event.preventDefault(); submit(); }
                          if (event.key === "Escape") { event.preventDefault(); finish(); }
                        }} />
                      <button type="button" aria-label={cancel} className="grid size-5 shrink-0 place-items-center rounded text-fg-grey-700 hover:text-fg-black" onClick={finish}><CloseCircleLinear size={16} /></button>
                      <button type="button" aria-label={send} className="grid size-5 shrink-0 place-items-center rounded-[5px] bg-foreground text-background disabled:opacity-40" disabled={!valid} onClick={submit}><ArrowUpLinear size={14} /></button>
                    </div>
                  </div>
                );
              }
              return (
                <div key={version.id} className="relative motion-safe:animate-[forge-fade-up_220ms_ease-out]">
                  <div className={cn("flex min-h-[30px] items-center gap-0.5", index > 0 && "pl-3")}>
                    {marker}
                    <button ref={node => {
                      if (node && active && restoreFocus.current === item.id) {
                        restoreFocus.current = null;
                        node.focus();
                      }
                    }} type="button" aria-pressed={active} aria-label={active ? edit : undefined} aria-describedby={active && (files.length || version.cost) ? metaId : undefined}
                      className={cn("group flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-x-1.5 rounded-[7px] px-1.5 py-[3px] text-left font-medium hover:bg-fg-grey-100 motion-safe:transition-colors motion-safe:duration-150", !active && "text-fg-grey-700 hover:text-fg-black")}
                      onClick={() => {
                        if (active) setDraft({ item: item.id, source: version.id, text: version.text });
                        else { setDraft(undefined); onSelect(item.id, version.id); }
                      }}>
                      {branch && <span className="text-xs text-fg-grey-700">v{index + 1}</span>}
                      <span className="flex min-w-0 items-center gap-1">
                        <span className="[overflow-wrap:anywhere]">{version.text}</span>
                        {active && <PenLinear aria-hidden size={12} className="shrink-0 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 motion-safe:transition-opacity" />}
                      </span>
                      {(files.length > 0 || version.cost) && <span id={metaId} className="ml-auto flex min-w-0 max-w-full items-center gap-2.5 text-xs text-fg-grey-700">
                        {files.length > 0 && <span title={files.join(", ")} className="flex h-[22px] min-w-0 items-center gap-[5px] rounded-md bg-fg-grey-100 pr-[7px] pl-[3px] motion-safe:animate-[forge-tabs-content-in_320ms_ease-out]">
                          <span aria-hidden className="flex shrink-0 gap-0.5">
                            {files.slice(0, 3).map((name, i) => name.includes(".") ? <DocumentTextLinear key={i} size={14} /> : <FolderLinear key={i} size={14} />)}
                          </span>
                          <span className="truncate">{files[0]}</span>
                          {files.length > 1 && <><span aria-hidden className="shrink-0">+{files.length - 1}</span><span className="sr-only">, {files.slice(1).join(", ")}</span></>}
                        </span>}
                        {version.cost && <span className="shrink-0 font-normal tabular-nums">{version.cost}</span>}
                      </span>}
                    </button>
                    {active && version.answer && <button type="button" className="grid size-6 shrink-0 place-items-center rounded-md hover:bg-fg-grey-100" aria-expanded={reply === key}
                      aria-label={pick(locale, "查看回答：", "Response: ") + version.text} onClick={() => setReply(reply === key ? undefined : key)}>
                      <AltArrowDownLinear size={14} className={cn("motion-safe:transition-transform", reply === key && "rotate-180")} />
                    </button>}
                  </div>
                  {active && version.answer && <p hidden={reply !== key} className="mt-0.5 pb-2 pl-6 text-xs leading-[18px] text-fg-grey-700 [overflow-wrap:anywhere]">{version.answer}</p>}
                </div>
              );
            })}
          </li>
        ))}
      </ol>
    </section>
  );
}
