"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { ArrowRightLinear, CopyLinear, MagniferLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type SavedPrompt = {
  id: string;
  title: string;
  category?: string;
  /** Single braces denote inline variables. Repeated names share one value. */
  template: string;
  /** Initial variable values. Clearing a field overrides its default with an empty string. */
  defaultValues?: Record<string, string>;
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
  const listId = useId();
  const reduced = useReducedMotion();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(prompts[0]?.id);
  const [values, setValues] = useState<Record<string, string>>({});
  const [copy, setCopy] = useState<{ template: string; text: string; ok: boolean }>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const matches = prompts.filter(item => [item.title, item.category, item.template].some(value => value?.toLowerCase().includes(search.trim().toLowerCase())));
  const prompt = matches.find(item => item.id === selected) ?? matches[0];
  const parts = prompt?.template.split(/\{([^{}\n]+)\}/) ?? [];
  const keys = [...new Set(parts.filter((_, i) => i % 2))];
  const id = (key: string) => JSON.stringify([prompt?.id, key]);
  const value = (key: string) => {
    const defaults = prompt?.defaultValues;
    return values[id(key)] ?? (defaults && Object.prototype.hasOwnProperty.call(defaults, key) ? defaults[key] : "");
  };
  const filled = keys.filter(key => value(key).trim()).length;
  const text = parts.map((part, i) => i % 2 ? value(part).trim() || `{${part}}` : part).join("");
  const ready = !!text.trim() && filled === keys.length;
  const copyText = async () => {
    if (!prompt || !ready) return;
    try {
      if (onCopy) await onCopy(text);
      else await navigator.clipboard.writeText(text);
      setCopy({ template: prompt.id, text, ok: true });
    } catch { setCopy({ template: prompt.id, text, ok: false }); }
  };
  const tokenEstimate = Math.ceil(Array.from(text).reduce((n, ch) => n + (ch.charCodeAt(0) > 127 ? 1 : 0.25), 0));
  const action = "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 font-medium disabled:opacity-45 enabled:cursor-pointer motion-safe:transition-colors motion-safe:duration-160";
  const category = (name?: string) => name && <span className={cn("max-w-[50%] rounded-[5px] bg-fg-grey-100 px-1.5 text-xs leading-[18px] font-medium text-fg-grey-700", labelTracking(name))}>{name}</span>;
  const title = t("提示词库", "Prompts");
  const preview = t("预览", "Preview");
  return <section aria-label={title} className={cn("forge-surface-card @container w-full min-w-0 max-w-[620px] rounded-[10px] bg-background text-sm leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}>
    <div className="grid min-h-[250px] @lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="min-w-0 border-b border-fg-grey-200 px-2 pt-3 pb-2 @lg:border-r @lg:border-b-0">
        <h3 className="flex items-center gap-1.5 px-2 font-medium"><span className={labelTracking(title)}>{title}</span><span className="text-xs font-normal text-fg-grey-700">{matches.length}</span></h3>
        <label className="mt-2.5 flex h-7 items-center gap-2 rounded-md border border-fg-grey-200 pr-2 pl-1.5 text-fg-grey-700 motion-safe:transition-colors motion-safe:duration-160 focus-within:border-foreground">
          <MagniferLinear size={16} />
          <input type="search" aria-controls={listId} className="min-w-0 flex-1 bg-transparent text-fg-black outline-none" aria-label={t("搜索模板", "Search templates")} placeholder={t("搜索模板", "Search templates")}
            value={search} onChange={event => setSearch(event.target.value)}
            onKeyDown={event => {
              if (event.nativeEvent.isComposing || !prompt || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
              event.preventDefault();
              const index = (matches.indexOf(prompt) + (event.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length;
              setSelected(matches[index].id);
              event.currentTarget.closest("aside")?.querySelectorAll("button")[index]?.scrollIntoView?.({ block: "nearest" });
            }} />
        </label>
        <div id={listId} role="group" aria-label={t("模板", "Templates")} className="mt-2 flex max-h-40 flex-col gap-0.5 overflow-y-auto">
          {matches.map(item => <button key={item.id} type="button" aria-pressed={item.id === prompt?.id}
            className="relative isolate flex min-h-8 shrink-0 cursor-pointer items-center justify-between gap-2 rounded-md py-1 pr-1.5 pl-2 text-left text-fg-grey-700 [overflow-wrap:anywhere] hover:bg-fg-grey-50 focus-visible:-outline-offset-2 motion-safe:transition-colors motion-safe:duration-140 aria-pressed:text-fg-black"
            onClick={() => { setSelected(item.id); setCopy(undefined); }}>
            {item.id === prompt?.id && <motion.span aria-hidden layoutId={reduced ? undefined : listId}
              transition={{ duration: 0.09 }} className="absolute inset-0 -z-10 rounded-md bg-fg-grey-100" />}
            <span className={labelTracking(item.title)}>{item.title}</span>{category(item.category)}
          </button>)}
        </div>
      </aside>
      {prompt ? <AnimatePresence initial={false}>
        <motion.div key={prompt.id} initial={reduced ? false : { opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.36, ease: "easeOut" }}
          className="min-w-0 px-4 pt-3 pb-4 [overflow-wrap:anywhere]">
        <header className="flex flex-wrap items-center gap-x-2">
          <h4 className={cn("mr-auto font-medium", labelTracking(prompt.title))}>{prompt.title}</h4>
          {category(prompt.category)}
          {keys.length > 0 && <span role="status" className="flex items-center gap-1.5 text-xs leading-[18px] text-fg-grey-700">
            <span aria-hidden className="flex flex-wrap gap-0.5">{keys.map(key => <span key={key} className={cn("size-1.5 rounded-[1.5px] motion-safe:transition-colors motion-safe:duration-300", value(key).trim() ? "bg-foreground" : "bg-fg-grey-200")} />)}</span>
            {filled}/{keys.length} {t("已填写", "filled")}
          </span>}
        </header>
        <div className="mt-2.5 whitespace-pre-wrap leading-7">{parts.map((part, i) => i % 2 ?
          <span key={`${id(part)}-${i}`} className="relative mx-1 inline-block h-[22px] max-w-[calc(100%-0.5rem)] align-middle leading-[22px]">
            <span aria-hidden className="block overflow-hidden pr-[13px] whitespace-pre invisible">{value(part) || part}</span>
            <input value={value(part)} aria-label={part} placeholder={part} autoComplete="off"
              className="absolute inset-0 h-full w-full min-w-0 rounded-[5px] bg-fg-grey-100 px-1.5 text-fg-black placeholder:text-fg-grey-700 focus:ring-1 focus:ring-foreground focus:outline-none motion-safe:transition-shadow motion-safe:duration-200"
              onChange={event => { setValues({ ...values, [id(part)]: event.target.value }); setCopy(undefined); }} />
          </span> : part)}</div>
        <p className={cn("mt-3 text-xs leading-[18px] text-fg-grey-700", labelTracking(preview))}>{preview}</p>
        <p role="region" aria-label={preview} className="mt-0.5 rounded-lg bg-fg-grey-50 px-3 py-2 whitespace-pre-wrap text-fg-grey-700 ring-1 ring-inset ring-fg-grey-200">{parts.map((part,i) => i % 2 ?
          <span key={i} className={value(part).trim() ? "font-medium text-fg-black" : "text-fg-grey-600"}>{value(part).trim() || `{${part}}`}</span> : part)}</p>
        </motion.div>
      </AnimatePresence> : <p role="status" className="p-4 text-fg-grey-700">{t("没有匹配的模板", "No matching templates")}</p>}
    </div>
    {prompt && <footer className="flex min-h-11 flex-wrap items-center justify-end gap-2 border-t border-fg-grey-200 px-2 py-1.5 text-[13px]">
      <span className="mr-auto pl-2 text-xs text-fg-grey-700">
        <AnimatePresence initial={false}>
          <motion.span key={tokenEstimate} className="inline-block" initial={reduced ? false : { opacity: 0, y: 2 }}
            animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.32 }}>~{tokenEstimate} tokens</motion.span>
        </AnimatePresence>
      </span>
      <button type="button" className={cn(action, labelTracking(t("复制", "Copy")), "pl-2 ring-1 ring-inset ring-fg-grey-200 enabled:hover:bg-fg-grey-50")} disabled={!ready} onClick={() => void copyText()}>
        <CopyLinear size={16} />{copy?.template === prompt.id && copy.text === text ? copy.ok ? t("已复制", "Copied") : t("重试复制", "Retry copy") : t("复制", "Copy")}
      </button>
      <button type="button" className={cn(action, labelTracking(t("使用提示词", "Use prompt")), "pr-2 bg-foreground text-background enabled:hover:opacity-85")} disabled={!ready} onClick={() => onUse(text, prompt)}>{t("使用提示词", "Use prompt")}<ArrowRightLinear size={16} /></button>
    </footer>}
  </section>;
}
