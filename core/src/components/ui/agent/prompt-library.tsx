"use client";

import { useState } from "react";
import { AgentCard, CardActions, accentButton, fieldInput, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type SavedPrompt = {
  id: string;
  title: string;
  category?: string;
  /** Single braces denote inline variables. Repeated names share one value. */
  template: string;
};
export type PromptLibraryProps = {
  prompts: SavedPrompt[];
  onUse: (text: string, prompt: SavedPrompt) => void;
  onCopy?: (text: string) => void | Promise<void>;
  locale?: AgentLocale;
  className?: string;
};

/** Fill saved prompts in context, with a separate work-in-progress draft per template. */
export function PromptLibrary({ prompts, onUse, onCopy, locale = "zh", className }: PromptLibraryProps) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(prompts[0]?.id);
  const [values, setValues] = useState<Record<string, string>>({});
  const [copy, setCopy] = useState<{ text: string; ok: boolean }>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const matches = prompts.filter(item => [item.title, item.category, item.template].some(value => value?.toLowerCase().includes(search.trim().toLowerCase())));
  const prompt = matches.find(item => item.id === selected) ?? matches[0];
  const parts = prompt?.template.split(/\{([^{}\n]+)\}/) ?? [];
  const keys = [...new Set(parts.filter((_, i) => i % 2))];
  const id = (key: string) => JSON.stringify([prompt?.id, key]);
  const value = (key: string) => values[id(key)] ?? "";
  const filled = keys.filter(key => value(key).trim()).length;
  const text = parts.map((part, i) => i % 2 ? value(part).trim() || `{${part}}` : part).join("");
  const ready = !!text.trim() && filled === keys.length;
  const copyText = async () => {
    try {
      if (onCopy) await onCopy(text);
      else await navigator.clipboard.writeText(text);
      setCopy({ text, ok: true });
    } catch { setCopy({ text, ok: false }); }
  };
  return <AgentCard title={t("提示词库", "Prompt library")} className={cn("w-full", className)}
    footer={prompt && <CardActions aside={t(`已填写 ${filled}/${keys.length} 项`, `${filled} of ${keys.length} filled`)}>
      <button type="button" className={rowAction} disabled={!ready} onClick={() => void copyText()}>
        {copy?.text === text ? copy.ok ? t("已复制", "Copied") : t("重试复制", "Retry copy") : t("复制", "Copy")}
      </button>
      <button type="button" className={accentButton} disabled={!ready} onClick={() => onUse(text, prompt)}>{t("使用提示词", "Use prompt")}</button>
    </CardActions>}>
    <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="min-w-0">
        <input type="search" className={fieldInput} aria-label={t("搜索模板", "Search templates")} placeholder={t("搜索模板…", "Search templates…")}
          value={search} onChange={event => setSearch(event.target.value)} />
        <div className="mt-2 flex max-h-52 flex-col gap-1 overflow-y-auto">
          {matches.map(item => <button key={item.id} type="button" aria-pressed={item.id === prompt?.id}
            className="flex flex-wrap items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-left text-sm [overflow-wrap:anywhere] hover:bg-fg-grey-50 aria-pressed:bg-accent-soft"
            onClick={() => { setSelected(item.id); setCopy(undefined); }}>
            {item.title}<span className="text-xs text-fg-grey-700">{item.category}</span>
          </button>)}
        </div>
      </div>
      {prompt ? <div className="min-w-0 text-sm [overflow-wrap:anywhere]">
        <h4 className="font-medium">{prompt.title}</h4>
        <div className="mt-2 whitespace-pre-wrap leading-9">{parts.map((part, i) => i % 2 ?
          <input key={`${id(part)}-${i}`} value={value(part)} aria-label={part} placeholder={part} autoComplete="off"
            style={{ width: `${Math.max(4, Math.min(22, (value(part) || part).length + 1))}em` }}
            className="mx-1 h-7 max-w-[calc(100%-0.5rem)] rounded-md bg-accent-soft px-1.5 text-fg-black placeholder:text-fg-grey-700 focus:outline-accent"
            onChange={event => { setValues({ ...values, [id(part)]: event.target.value }); setCopy(undefined); }} /> : part)}</div>
        <p className="mt-3 text-xs text-fg-grey-700">{t("预览", "Preview")}</p>
        <p className="mt-1 whitespace-pre-wrap rounded-xl bg-fg-grey-50 p-3 leading-6">{text}</p>
      </div> : <p role="status" className="text-sm text-fg-grey-700">{t("没有匹配的模板", "No matching templates")}</p>}
    </div>
  </AgentCard>;
}
