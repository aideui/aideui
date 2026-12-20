"use client";

import { useState } from "react";
import { ArrowUpLinear, CloseCircleLinear, PenLinear } from "../../../icons";
import { AgentCard, sendAction, fieldInput, iconAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type PromptRevision = {
  id: string;
  text: string;
  file?: string;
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
  const send = pick(locale, "重新发送", "Resend");
  const cancel = pick(locale, "取消编辑", "Cancel edit");
  return (
    <AgentCard title={pick(locale, "提示词历史", "Prompt history")} subtitle={title} action={summary && <span className="text-xs text-fg-grey-700">{summary}</span>} className={className}>
      <ol className="ml-1 border-l border-fg-grey-200">
        {items.map(item => (
          <li key={item.id} className="relative space-y-1 pb-2 pl-4 last:pb-0">
            <span aria-hidden="true" className="absolute -left-[4.5px] top-3 size-2 rounded-full bg-accent ring-2 ring-background" />
            {item.versions.map((version, index) => {
              const active = version.id === item.current;
              const editing = draft?.item === item.id && draft.source === version.id;
              const edit = pick(locale, `编辑：${version.text}`, `Edit: ${version.text}`);
              if (editing) {
                const text = draft.text.trim();
                const valid = !!text && text !== version.text.trim();
                const submit = () => {
                  if (!valid) return;
                  onResend(item.id, version.id, text);
                  setDraft(undefined);
                };
                return (
                  <div key={version.id} className="flex items-center gap-1">
                    <input autoFocus aria-label={edit} className={fieldInput} value={draft.text}
                      onChange={event => setDraft({ ...draft, text: event.target.value })}
                      onKeyDown={event => {
                        if (event.nativeEvent.isComposing) return;
                        if (event.key === "Enter") { event.preventDefault(); submit(); }
                        if (event.key === "Escape") { event.preventDefault(); setDraft(undefined); }
                      }} />
                    <button type="button" aria-label={cancel} className={iconAction} onClick={() => setDraft(undefined)}><CloseCircleLinear size={16} /></button>
                    <button type="button" aria-label={send} className={sendAction} disabled={!valid} onClick={submit}><ArrowUpLinear size={16} /></button>
                  </div>
                );
              }
              return (
                <div key={version.id} className={cn(!active && "ml-2 border-l border-fg-grey-200 pl-2")}>
                  <div className="flex items-center gap-2">
                    <button type="button" aria-pressed={active} className={cn("flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 rounded-lg py-1 text-left text-sm hover:bg-fg-grey-50", active ? "text-fg-black" : "text-fg-grey-500 hover:text-fg-black")}
                      onClick={() => {
                        if (active) return;
                        setDraft(undefined);
                        onSelect(item.id, version.id);
                      }}>
                      {item.versions.length > 1 && <span className="text-xs tabular-nums">v{index + 1}</span>}
                      <span className="min-w-0 flex-auto break-words [overflow-wrap:anywhere]">{version.text}</span>
                      {version.file && <span className="max-w-full truncate rounded-md bg-fg-grey-100 px-1.5 py-0.5 text-xs">{version.file}</span>}
                      {version.cost && <span className="text-xs tabular-nums">{version.cost}</span>}
                    </button>
                    {active && <button type="button" className={iconAction} aria-label={edit} onClick={() => setDraft({ item: item.id, source: version.id, text: version.text })}><PenLinear size={14} /></button>}
                  </div>
                  {active && version.answer && <p className="pb-1 text-xs leading-5 text-fg-grey-700 [overflow-wrap:anywhere]">{version.answer}</p>}
                </div>
              );
            })}
          </li>
        ))}
      </ol>
    </AgentCard>
  );
}
