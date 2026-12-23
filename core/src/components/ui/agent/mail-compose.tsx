"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AltArrowDownLinear, CloseCircleLinear, PaperclipLinear, PlainLinear, StarsLinear, SunLinear, WidgetLinear, UserPlusLinear, TrashBinTrashLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { Popover } from "../popover";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";
import { panel, Pixels } from "./routing-parts";

export type MailPerson = { id: string; name: string; email: string; avatar?: ReactNode };
export type MailSegment = string | { variable: string } | { chip: string; href?: string };
export type MailDraft = { subject: string; text: string };

export type MailComposeProps = {
  from: MailPerson;
  to: MailPerson[];
  contacts?: MailPerson[];
  subject: string;
  lines: MailSegment[][];
  writing?: boolean;
  speed?: number;
  activity?: string;
  models?: string[];
  model?: string;
  onModelChange?: (name: string) => void;
  onDraft?: () => void;
  onPrompt?: (prompt: string) => void;
  onWritten?: () => void;
  onChange?: (draft: MailDraft) => void;
  onRecipientsChange?: (to: MailPerson[]) => void;
  onAttach?: (files: File[]) => void;
  onSend?: (mail: MailDraft & { to: MailPerson[]; model?: string; files: File[] }) => void;
  onDiscard?: () => void;
  locale?: AgentLocale;
  className?: string;
};

const plain = (part: MailSegment) => typeof part === "string" ? part : "variable" in part ? "{" + part.variable + "}" : part.chip;
const action = "inline-flex h-7 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md px-2 text-[13px] font-medium hover:bg-fg-grey-100 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-colors motion-safe:duration-[160ms]";
const chip = "inline-flex h-7 min-w-0 cursor-pointer items-center gap-1.5 rounded-md bg-fg-grey-100 pr-2 pl-1.5 font-medium hover:bg-fg-grey-200 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[140ms]";

function Face({ person }: { person: MailPerson }) {
  return <span aria-hidden="true" className="grid size-[18px] shrink-0 place-items-center overflow-hidden rounded-full bg-fg-grey-200 text-[11px] text-fg-black [&_img]:size-full">{person.avatar ?? person.name.slice(0,1)}</span>;
}

function MailPixels() {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || !ref.current) return;
    const animations = Array.from(ref.current.children, pixel => pixel.animate?.(
      [1, 0.2, 1].map(opacity => ({ opacity, easing: "ease-in-out" })),
      { duration: 1200, delay: Number(pixel.getAttribute("data-delay")), iterations: Infinity },
    ));
    return () => animations.forEach(animation => animation?.cancel());
  }, [reduced]);
  return <span ref={ref} aria-hidden="true" className="grid size-4 shrink-0 grid-cols-3 grid-rows-3 gap-px p-0.5 text-fg-blue-500 dark:text-fg-blue-400">
    {[0,1,2,4,6,8].map((pos,i) => <span key={pos} data-delay={[0,120,240,240,240,480][i]} className="rounded-[1px] bg-current" style={{gridArea: (1 + Math.floor(pos/3)) + " / " + (1 + pos%3)}} />)}
  </span>;
}

function InlineToken({ children, animate, variable }: { children: ReactNode; animate: boolean; variable: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || !animate) return;
    const animation = ref.current?.animate?.([{ opacity: 0, transform: "scale(0.97)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    return () => animation?.cancel();
  }, [reduced, animate]);
  return <span ref={ref} className={cn("inline-block max-w-full rounded-[5px] px-[5px] font-medium leading-5",
    variable ? "bg-fg-blue-500/10 text-fg-blue-700 dark:text-fg-blue-300" : "bg-fg-grey-100 text-fg-black")}>{children}</span>;
}

function PersonChip({ person, onRemove, remove }: { person: MailPerson; onRemove?: () => void; remove?: string }) {
  return <span className="group/person relative flex min-w-0 max-w-[174px]">
    <Popover trigger={<button type="button" title={person.email} className={cn(chip, "w-full", onRemove && "pointer-coarse:pr-5")}>
      <Face person={person} />
      <span className={cn("truncate", labelTracking(person.name))}>{person.name}</span>
    </button>}><div className="text-[13px] leading-5 wrap-anywhere">{person.name}<p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{person.email}</p></div></Popover>
    {onRemove && <button type="button" className="absolute top-1 right-1 grid size-5 cursor-pointer place-items-center rounded bg-fg-grey-100 text-fg-grey-700 opacity-0 group-hover/person:opacity-100 group-focus-within/person:opacity-100 hover:text-fg-red focus-visible:outline-2 motion-safe:transition-[background-color,opacity,color] motion-safe:duration-[140ms] pointer-coarse:opacity-100" aria-label={remove + person.name} onClick={onRemove}><CloseCircleLinear size={13} /></button>}
  </span>;
}

// Keep unchanged chips and links when a plain-text edit adds or removes surrounding prose.
function editedLines(value: string, lines: MailSegment[][]): MailSegment[][] {
  const tokens = lines.flat().filter(part => typeof part !== "string" && plain(part));
  let start = 0;
  const result: MailSegment[][] = [[]];
  function append(text: string) {
    text.split("\n").forEach((line,i) => {
      if (i) result.push([]);
      if (line) result[result.length - 1].push(line);
    });
  }
  for (const token of tokens) {
    const index = value.indexOf(plain(token), start);
    if (index === -1) continue;
    append(value.slice(start,index));
    result[result.length - 1].push(token);
    start = index + plain(token).length;
  }
  append(value.slice(start));
  return result;
}

function MessageRows({ lines, visible }: { lines: MailSegment[][]; visible: number }) {
  let remaining = visible;
  return lines.map((line,i) => {
    const rowStart = remaining;
    const parts = line.map((part,j) => {
      const size = plain(part).length;
      const shown = remaining;
      remaining -= size;
      if (shown <= 0) return null;
      if (typeof part === "string" || shown < size) return plain(part).slice(0,shown);
      return <InlineToken key={j} variable={"variable" in part} animate={Number.isFinite(visible)}>{"variable" in part ? plain(part) :
        part.href && /^https?:\/\//i.test(part.href) ? <a href={part.href} className="underline">{part.chip}</a> : part.chip}</InlineToken>;
    });
    if (visible > 0 && remaining <= 0 && rowStart >= 0) parts.push(<span key="cursor" aria-hidden="true" className="inline-block h-4 w-[1.5px] align-middle bg-fg-blue-500 dark:bg-fg-blue-400 motion-safe:animate-pulse" />);
    remaining--;
    return <div key={i} className="min-h-6">{parts}</div>;
  });
}

export function MailCompose({ from, to, contacts = [], subject, lines, writing = false, speed = 26, activity, models = [], model, onModelChange, onDraft, onPrompt, onWritten, onChange, onRecipientsChange, onAttach, onSend, onDiscard, locale = "zh", className }: MailComposeProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion();
  const text = lines.map(line => line.map(plain).join("")).join("\n");
  const [edit, setEdit] = useState<MailDraft>();
  const [editing, setEditing] = useState(false);
  const [people, setPeople] = useState(to);
  const [files, setFiles] = useState<File[]>([]);
  const [choice, setChoice] = useState(model ?? models[0]);
  const [prompt, setPrompt] = useState<string>();
  const [count, setCount] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [limit, setLimit] = useState(2);
  const complete = useRef(onWritten);
  useEffect(() => { complete.current = onWritten; }, [onWritten]);
  useEffect(() => {
    const el = row.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setLimit(Math.max(1, Math.floor((el.clientWidth - 110) / 140))));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!writing) return;
    let timer: ReturnType<typeof setTimeout>;
    let index = 0;
    const full = subject + text;
    const tick = () => {
      if (!index) { setEdit(undefined); setEditing(false); }
      const token = index >= subject.length && full[index] === "{" ? full.indexOf("}", index) : -1;
      const advance = (full.codePointAt(index) ?? 0) > 65535 ? 2 : 1;
      index = reduced ? full.length : Math.min(full.length, token >= 0 ? token + 1 : index + advance);
      setCount(index);
      if (index === full.length) { complete.current?.(); return; }
      timer = setTimeout(tick, Math.max(1, speed) * (index === subject.length || /[}\n]/.test(full[index - 1]) ? 5 : 1));
    };
    timer = setTimeout(tick, 0);
    return () => clearTimeout(timer);
  }, [writing, speed, reduced, subject, text]);
  const busy = writing && count < subject.length + text.length;
  const draft = edit ?? { subject, text };
  const canSend = !busy && prompt === undefined && !!onSend && !!people.length && !!draft.subject.trim() && !!draft.text.trim();
  const send = () => { if (canSend) onSend?.({ ...draft, to: people, model: choice, files }); };
  const change = (next: MailDraft) => { setEdit(next); onChange?.(next); };
  const recipients = (next: MailPerson[]) => { setPeople(next); onRecipientsChange?.(next); };
  const attach = (next: File[]) => { setFiles(next); onAttach?.(next); };
  const available = (email: string) => !people.some(p => p.email.toLowerCase() === email.toLowerCase());
  const remove = t("移除", "Remove ");
  const ModelIcon = choice?.includes("GPT") ? WidgetLinear : choice?.includes("Gemini") ? StarsLinear : SunLinear;
  const caret = <span aria-hidden="true" className="inline-block h-4 w-[1.5px] align-middle bg-fg-blue-500 dark:bg-fg-blue-400 motion-safe:animate-pulse" />;
  const label = cn("w-[52px] shrink-0 font-normal leading-7 text-fg-grey-700",locale === "zh" && "tracking-[.04em]");
  return <section aria-label={t("撰写邮件", "Compose email")} className={cn(panel, "@container mx-auto w-full max-w-[560px] rounded-[10px]", className)}
    onKeyDown={event => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !event.repeat && !event.nativeEvent.isComposing && event.keyCode !== 229 && prompt === undefined && event.currentTarget.contains(event.target as Node)) {
        event.preventDefault(); event.stopPropagation(); send();
      }
    }}>
    <div className="flex flex-col gap-1.5 pt-3 pr-3.5 pb-2.5 pl-4">
      <div className="flex items-center gap-1.5"><span className={label}>{t("发件人","From")}</span><PersonChip person={from} /></div>
      <div className="flex items-center gap-1.5"><span className={label}>{t("收件人","To")}</span>
        <div ref={row} className="flex h-7 min-w-0 flex-1 items-center gap-1.5">
          {people.slice(0,limit).map(p => <PersonChip key={p.id} person={p} remove={remove} onRemove={() => recipients(people.filter(person => person !== p))} />)}
          {people.length > limit && <Popover trigger={<button type="button" className={cn(chip, "shrink-0")}><span className="hidden -space-x-1.5 @min-[360px]:flex">{people.slice(limit,limit+3).map(p => <Face key={p.id} person={p} />)}</span>+{people.length - limit}</button>}>
            <div className="flex flex-col gap-2">{people.slice(limit).map(p => <PersonChip key={p.id} person={p} remove={remove} onRemove={() => recipients(people.filter(person => person !== p))} />)}</div>
          </Popover>}
          <Popover align="end" width="248px" trigger={<button type="button" className={action} aria-label={t("添加收件人", "Add recipient")}><UserPlusLinear size={15} /><span className={cn("hidden @min-[360px]:inline",labelTracking(t("添加","Add")))}>{t("添加", "Add")}</span></button>}>
            {close => <form className="flex flex-col gap-2" onSubmit={event => {
              event.preventDefault();
              const email = String(new FormData(event.currentTarget).get("email")).trim();
              if (!email || !available(email)) return;
              recipients([...people, { id: email, name: email, email }]); close();
            }}>
              <input type="email" required name="email" aria-label={t("邮箱", "Email")} placeholder="name@example.com" className="rounded-lg border border-fg-grey-200 p-2 text-sm" />
              <button type="submit" className={action}>{t("添加", "Add")}</button>
              {contacts.filter(p => available(p.email)).map(p => <button type="button" className={action} key={p.id} onClick={() => { recipients([...people,p]); close(); }}>{p.name}</button>)}
            </form>}
          </Popover>
        </div>
      </div>
    </div>
    <label className="flex h-[41px] items-center gap-1.5 border-y border-fg-grey-200 pr-3.5 pl-4 font-medium"><span className={label}>{t("主题", "Subject")}</span>
      {busy ? <span className="truncate">{subject.slice(0,count)}{count <= subject.length && caret}</span> :
        <input className="h-8 min-w-0 flex-1 rounded bg-transparent leading-8 focus-visible:outline-2" value={draft.subject} onChange={e => change({ ...draft, subject: e.target.value })} />}
    </label>
    <div className="h-[194px] overflow-y-auto px-4 pt-3 pb-3.5 text-[13px] leading-6">
      {editing && !busy ? <textarea autoFocus aria-label={t("正文","Message")} className="size-full resize-none rounded bg-transparent focus-visible:outline-2" value={draft.text} onChange={e => change({ ...draft, text: e.target.value })} onBlur={() => setEditing(false)} /> :
        <div role="textbox" aria-label={t("正文", "Message")} aria-readonly={busy} aria-multiline tabIndex={busy ? -1 : 0} className="min-h-full cursor-text rounded whitespace-pre-wrap wrap-anywhere focus-visible:outline-2 [&_a]:cursor-pointer"
          onClick={e => { if (!busy && !(e.target as Element).closest("a")) setEditing(true); }}
          onKeyDown={e => { if (!busy && !e.metaKey && !e.ctrlKey && e.key === "Enter" && !(e.target as Element).closest("a")) { e.preventDefault(); setEditing(true); } }}>
          <MessageRows lines={!busy && draft.text !== text ? editedLines(draft.text, lines) : lines} visible={busy ? count - subject.length : Infinity} />
        </div>}
    </div>
    {!!files.length && <div className="flex flex-wrap gap-1 px-3 pb-2">{files.map((file,i) => <button key={i} type="button" className={cn(chip,"max-w-full")} aria-label={remove + file.name} onClick={() => attach(files.filter((_,j) => j !== i))}><span className="truncate">{file.name}</span><CloseCircleLinear size={14} /></button>)}</div>}
    {prompt !== undefined && <div className="px-3 pb-2"><input autoFocus aria-label={t("写作要求","Prompt")} className="h-9 w-full rounded-lg border border-fg-grey-200 px-2" value={prompt} placeholder={t("希望写些什么？", "What should it say?")} onChange={e => setPrompt(e.target.value)}
      onKeyDown={e => {
        if (e.nativeEvent.isComposing || e.keyCode === 229) return;
        if (e.key === "Escape") { e.stopPropagation(); setPrompt(undefined); }
        if (e.key === "Enter" && prompt.trim()) { e.preventDefault(); e.stopPropagation(); setCount(0); onPrompt?.(prompt.trim()); setPrompt(undefined); }
      }} /></div>}
    <footer className="flex min-h-11 items-start gap-1.5 px-3 pt-1 pb-3">
      <input type="file" hidden multiple ref={input} onChange={event => { attach([...files,...Array.from(event.target.files ?? [])]); event.target.value = ""; }} />
      <button type="button" className={cn(action,"size-7 p-0")} aria-label={t("附件","Attach")} onClick={() => input.current?.click()}><PaperclipLinear size={16} /></button>
      <div className="flex h-7 min-w-0 items-center rounded-lg bg-background p-0.5 shadow-sm ring-1 ring-inset ring-fg-grey-200">
        {busy ? <span role="status" className="flex min-w-0 items-center gap-1.5 px-2 text-[13px] motion-safe:animate-[forge-delegate-in_260ms_cubic-bezier(.22,1,.36,1)]"><MailPixels /><span className="forge-text-shimmer truncate" style={{animationDuration:"2s"}}>{activity ?? t("正在撰写…","Writing…")}</span></span> :
          (onPrompt || onDraft) && <button type="button" className={cn(action,"h-6 min-w-0 shrink")} aria-label={t("AI 起草","Draft with AI")} onClick={() => onPrompt ? setPrompt("") : onDraft?.()}><Pixels /><span className="truncate">{t("AI 起草","Draft with AI")}</span></button>}
        {!!models.length && <Popover trigger={<button type="button" disabled={busy} aria-label={t("模型", "Model") + " " + choice} title={choice} className={cn(action,"h-6 gap-0.5 px-1.5 disabled:opacity-100 before:mr-1 before:h-3 before:w-px before:bg-fg-grey-200")}><ModelIcon size={16} className={choice?.includes("Sonnet") ? "text-fg-yellow-700" : "text-fg-black"} /><AltArrowDownLinear size={12} /></button>}>
          {close => <div className="flex flex-col">{models.map(m => <button type="button" aria-pressed={choice === m} className={cn(action,"aria-pressed:bg-fg-grey-100")} key={m} onClick={() => { setChoice(m); onModelChange?.(m); close(); }}>{m}</button>)}</div>}
        </Popover>}
      </div>
      <div className="ml-auto flex shrink-0 gap-1">
        {onDiscard && <button type="button" disabled={busy} aria-label={t("丢弃","Discard")} className={cn(action,"w-7 p-0 text-fg-grey-700 @min-[420px]:w-auto @min-[420px]:px-2",labelTracking(t("丢弃","Discard")))} onClick={() => { change({ subject: "", text: "" }); attach([]); setPrompt(undefined); onDiscard(); }}><TrashBinTrashLinear aria-hidden size={15} className="@min-[420px]:hidden" /><span className="hidden @min-[420px]:inline">{t("丢弃","Discard")}</span></button>}
        <button type="button" className={cn(action,"gap-1.5 bg-foreground pr-2.5 text-background hover:bg-foreground/90 disabled:opacity-30 motion-safe:transition-[opacity,background-color] motion-safe:duration-[240ms,160ms]",labelTracking(t("发送","Send")))} aria-label={t("发送","Send")} disabled={!canSend} onClick={send}><PlainLinear size={15} /><span className="hidden @min-[340px]:inline">{t("发送","Send")}</span></button>
      </div>
    </footer>
  </section>;
}
