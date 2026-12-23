"use client";

import { Menu } from "@base-ui/react/menu";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AltArrowDownLinear, ArrowUpLinear, CheckCircleBold, CheckCircleLinear, PlayBoldDuotone } from "../../../icons";
import { Disclosure, DisclosurePanel, DisclosureTrigger, iconAction, Spinner } from "../../../internal/agent-kit";
import { useInheritedScope } from "../../../internal/floating";
import { cn } from "../../../lib/utils";
import { AgentMark } from "./agent-mark";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type DiscussionComment = {
  id: string;
  author: string;
  text: string;
  time?: string;
  /** ISO timestamp. Entries without one retain the supplied newest-first order. */
  createdAt?: string;
  avatar?: ReactNode;
  assistant?: boolean;
  details?: string;
  resolved?: boolean;
  editState?: "running" | "applied" | "failed";
};

type DiscussionProps = {
  comments: DiscussionComment[];
  title?: string;
  onClose?: () => void;
  locale?: AgentLocale;
  className?: string;
};
export type CommentThreadProps = DiscussionProps & {
  /** Mention handle without the leading @. */
  assistant?: string;
  thinking?: boolean;
  motion?: MotionPreference;
  onReply: (text: string, mentioned: boolean) => void;
};
export type CommentsPanelProps = DiscussionProps & {
  onComment: (text: string) => void;
  onResolve: (id: string, resolved: boolean) => void;
  /** Only invoked on an explicit click, never on submission of a comment. */
  onRunEdit: (id: string, instruction: string) => void;
  onUndoEdit?: (id: string) => void;
};

function Close({ onClose, locale }: { onClose?: () => void; locale: AgentLocale }) {
  return onClose && <button type="button" className={iconAction} aria-label={pick(locale, "关闭", "Close")} onClick={onClose}><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="m4.5 4.5 7 7m0-7-7 7" /></svg></button>;
}

function Composer({ placeholder, onSubmit, locale, panel }: { panel?: boolean; placeholder: string; onSubmit: (text: string) => void; locale: AgentLocale }) {
  const [draft, setDraft] = useState("");
  const submit = () => {
    if (!draft.trim()) return;
    onSubmit(draft.trim());
    setDraft("");
  };
  return <div className={cn("flex items-center gap-2 pr-2.5 pl-4", panel ? "h-[44.5px] border-t border-fg-grey-100" : "pt-1 pb-2.5")}>
    {panel && <span aria-hidden="true" className="size-5 shrink-0 rounded-full ring-1 ring-fg-grey-200" />}
    <input className="h-7 min-w-0 flex-1 rounded-md bg-transparent placeholder:text-fg-grey-700 focus-visible:outline-2 focus-visible:outline-foreground" value={draft} aria-label={placeholder} placeholder={placeholder} onChange={event => setDraft(event.target.value)}
      onKeyDown={event => {
        if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229 || event.repeat) return;
        event.preventDefault();
        submit();
      }} />
    <button type="button" className={cn("flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md bg-fg-black text-background motion-safe:transition-colors motion-safe:duration-[180ms] disabled:cursor-default",
      panel ? "disabled:opacity-30" : "disabled:bg-fg-black/[0.06] disabled:text-fg-grey-600")}
      aria-label={pick(locale, "发送", "Send")} disabled={!draft.trim()} onClick={submit}><ArrowUpLinear size={16} /></button>
  </div>;
}

const surface = "forge-surface-card mx-auto flex w-full min-w-0 flex-col overflow-hidden rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-[0_0_0_0.5px_rgba(0,0,0,0.06),0_1px_1px_-1px_rgba(0,0,0,0.1),0_1px_2px_rgba(0,0,0,0.05)] dark:ring-1 dark:ring-fg-grey-200";

const enter = "motion-safe:animate-[forge-change-in_420ms_cubic-bezier(0.22,1,0.36,1)_both]";

function Message({ item, action, delay = 0, thinking, motion = "auto" }: { item: DiscussionComment; action?: ReactNode; delay?: number; thinking?: boolean; motion?: MotionPreference }) {
  const [open, setOpen] = useState(false);
  const command = item.text.match(/^\s*\/edit(?=\s)/i)?.[0];
  const animate = !action && motion !== "none";
  const bodyStyle = animate ? { animationDelay: delay + 80 + "ms" } : undefined;
  return <div className="min-w-0 wrap-anywhere">
    <div className={cn("flex items-center gap-2", animate && enter)} style={animate ? { animationDelay: delay + "ms" } : undefined}>
      <span aria-hidden="true" className={cn("grid size-5 shrink-0 place-items-center overflow-hidden rounded-full text-[11px] ring-1 ring-fg-grey-100 [&>img]:size-full",
        item.assistant ? "bg-foreground text-background" : "bg-fg-black/[0.04]")}>
        {item.avatar ?? (item.assistant ? <AgentMark /> : Array.from(item.author)[0])}
      </span>
      <span className={cn("min-w-0 flex-1 truncate font-medium", !action && labelTracking(item.author))} title={item.author}>{item.author}</span>
      {item.time && <time dateTime={item.createdAt} className={cn("shrink-0 text-xs", action ? "text-fg-grey-600" : "leading-4 text-fg-grey-700 tabular-nums", !action && labelTracking(item.time))}>{item.time}</time>}
      {action}
    </div>
    {item.details ? <Disclosure open={open} onOpenChange={setOpen} className={cn("mt-1 ms-[22px]", animate && enter)} style={bodyStyle}>
      <DisclosureTrigger className="flex min-h-7 max-w-full cursor-pointer items-center gap-1.5 rounded-md ps-1.5 pe-1 text-left hover:bg-fg-black/[0.04] focus-visible:outline-2 focus-visible:outline-foreground motion-safe:transition-colors motion-safe:duration-[160ms]">
        <CheckCircleBold size={16} color="var(--fg-green-700)" className="shrink-0" /><span className={cn("min-w-0 font-medium", !action && labelTracking(item.text))}>{item.text}</span>
        <AltArrowDownLinear size={16} className={cn("shrink-0 text-fg-grey-700 motion-safe:transition-transform motion-safe:duration-[260ms]", open && "rotate-180")} />
      </DisclosureTrigger>
      <DisclosurePanel motion={motion} className="data-[motion=auto]:duration-[320ms]!">
        <div className={cn("space-y-1 pt-0.5 text-fg-grey-800", !action && "text-xs leading-[18px]")}>
          {item.details.split("\n").map((line, index) => <div key={index} className="flex gap-1.5 whitespace-pre-wrap">
            <span aria-hidden="true" className="ms-3 mt-0.5 h-3 w-2 shrink-0 rounded-bl-md border-b border-l border-fg-grey-200" />
            <span className="min-w-0">{line}</span>
          </div>)}
        </div>
      </DisclosurePanel>
    </Disclosure> : <p className={cn("ms-7 whitespace-pre-wrap", action ? "mt-1.5 text-balance" : "mt-1 text-pretty", animate && enter)} style={bodyStyle}>
      {thinking ? <span className={motion === "none" ? undefined : "forge-text-shimmer"} style={{ animationDuration: "1400ms" }}>{item.text}</span>
        : command ? <><code className={cn("font-sans text-fg-grey-800", !action && "inline-block rounded-[5px] bg-fg-black/[0.06] px-[5px] text-xs font-medium leading-[18px]")}>{command.trim()}</code>{item.text.slice(command.length)}</> : item.text}
    </p>}
  </div>;
}

/** Controlled reply list. The host can answer mentions after adding the user's reply. */
export function CommentThread({ comments, title, thinking, assistant = "Atlas", onReply, onClose, motion = "auto", locale = "zh", className }: CommentThreadProps) {
  const heading = title ?? pick(locale, "评论", "Comment");
  const list = useRef<HTMLOListElement>(null);
  const [initialResult] = useState(() => comments[1]?.details ? comments[1].id : undefined);
  const last = comments.at(-1)?.id;
  useEffect(() => {
    const node = list.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [last, thinking]);
  const reply = (text: string) => {
    const handles = text.matchAll(/(?:^|[^\p{L}\p{N}_.@-])@([\p{L}\p{N}_.-]+)/gu);
    onReply(text, [...handles].some(match => match[1].replace(/\.$/, "").toLowerCase() === assistant.toLowerCase()));
  };
  return <section data-ask-ai-response="compact" data-motion={motion} aria-label={heading}
    className={cn(surface, "max-w-[420px] [&_button]:focus-visible:outline-2 [&_button]:focus-visible:outline-foreground [&_header_button]:motion-safe:transition-colors [&_header_button]:motion-safe:duration-[160ms]",
      motion === "none" && "[&_*]:animate-none! [&_*]:transition-none!", className)}>
    <header className="flex h-[48.5px] shrink-0 items-center gap-2 border-b border-foreground/[0.06] pr-2.5 pl-4">
      <h3 className={cn("min-w-0 truncate font-medium", labelTracking(heading))} title={heading}>{heading}</h3>
      <span className="mr-auto shrink-0 text-xs leading-4 text-fg-grey-700 tabular-nums">{pick(locale, comments.length + " 条消息", comments.length + (comments.length === 1 ? " message" : " messages"))}</span>
      <Close locale={locale} onClose={onClose} />
    </header>
    <ol ref={list} aria-label={pick(locale, "评论记录", "Comment history")} tabIndex={0} aria-live="polite" aria-relevant="additions text" className="flex h-[290px] flex-col gap-4 overflow-y-auto overscroll-contain px-4 pt-4 pb-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground [&>li]:shrink-0">
      {comments.map(item => <li key={item.id}><Message item={item} motion={motion} delay={item.id === initialResult ? 700 : 0} /></li>)}
      {thinking && <li><Message thinking motion={motion} item={{ id: "thinking", assistant: true, author: assistant, text: pick(locale, "思考中…", "Thinking…") }} /></li>}
    </ol>
    <Composer locale={locale} onSubmit={reply} placeholder={pick(locale, `回复或询问 @${assistant}…`, `Reply or ask @${assistant}…`)} />
  </section>;
}

const instruction = (text: string) => text.trim().match(/^\/edit\s+([\s\S]+)$/i)?.[1].trim();

/** Filter comments and run individual edit suggestions independently from resolution. */
export function CommentsPanel({ comments, title, onClose, onComment, onResolve, onRunEdit, onUndoEdit, locale = "zh", className }: CommentsPanelProps) {
  const [filter, setFilter] = useState<"all" | "questions" | "edits" | "resolved">("all");
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const heading = title ?? t("评论", "Comments");
  const tracking = locale === "zh" && "tracking-[0.04em]";
  const labels = { all: t("全部", "All"), questions: t("问题", "Questions"), edits: t("修改", "Edits"), resolved: t("已解决", "Resolved") };
  const [oldest, setOldest] = useState(false);
  const [menu, setMenu] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const scope = useInheritedScope(trigger, menu);
  const id = useId();
  const shown = comments.filter(item => {
    if (filter === "resolved") return item.resolved;
    if (filter === "edits") return !!instruction(item.text);
    if (filter === "questions") return !instruction(item.text) && /[?？]/.test(item.text);
    return true;
  });
  if (shown.every(item => item.createdAt && Number.isFinite(Date.parse(item.createdAt)))) {
    shown.sort((a,b) => Date.parse(b.createdAt!) - Date.parse(a.createdAt!));
  }
  if (oldest) shown.reverse();
  const list = useRef<HTMLOListElement>(null);
  const submitted = useRef(false);
  // Keep keyboard focus in the panel when the action is removed or disabled.
  function retainFocus(button: HTMLButtonElement) {
    if (button.ownerDocument.activeElement === button) list.current?.focus({ preventScroll: true });
  }
  const submit = (text: string) => {
    submitted.current = true;
    setFilter("all");
    onComment(text);
  };
  const latest = comments[0]?.id;
  useEffect(() => {
    if (list.current) list.current.scrollTop = oldest && submitted.current ? list.current.scrollHeight : 0;
    submitted.current = false;
  }, [filter, oldest, latest]);
  const tabs: (keyof typeof labels)[] = ["all", "questions", "edits"];
  if (filter === "resolved" || comments.some(item => item.resolved)) tabs.push("resolved");
  const count = comments.filter(item => !item.resolved && item.editState !== "applied" && instruction(item.text)).length;
  return <section aria-labelledby={id + "-heading"} data-ask-ai-response="compact"
    className={cn(surface, "@container max-w-[400px] rounded-[10px] dark:ring-fg-grey-300! [&_time]:leading-[18px] [&_time]:whitespace-nowrap",
      "[&>header_button]:cursor-pointer [&>header_button]:rounded-md [&>header_button]:duration-[120ms]",
      "[&>div:last-child]:pr-2 [&>div:last-child>button]:bg-foreground! [&>div:last-child>button]:duration-[160ms]",
      "[&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-foreground", className)}>
    <header className="flex h-10 items-center justify-between gap-3 pr-3 pl-4 pt-3">
      <h3 id={id + "-heading"} title={heading} className={cn("truncate text-[15px] leading-6 font-medium", labelTracking(heading))}>{heading}</h3>
      <Close locale={locale} onClose={onClose} />
    </header>
    <div className="flex min-h-[50.5px] items-start justify-between gap-2 border-b border-fg-grey-100 pr-3 pl-4 pt-2.5 pb-[11.5px] dark:border-fg-grey-200">
      <div role="tablist" aria-label={t("筛选评论", "Filter comments")} className="flex min-w-0 flex-wrap gap-1 @[360px]:gap-2">
        {tabs.map((key,i) => <button key={key} type="button" role="tab" id={id + key} aria-controls={id} aria-label={labels[key]} aria-describedby={key === "edits" ? id + "-count" : undefined} aria-selected={filter === key} tabIndex={filter === key ? 0 : -1} onClick={() => setFilter(key)}
          onKeyDown={event => {
            if (event.altKey || event.metaKey || event.ctrlKey || event.nativeEvent.isComposing || !["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
            event.preventDefault();
            const rtl = event.currentTarget.ownerDocument.defaultView?.getComputedStyle(event.currentTarget).direction === "rtl";
            const direction = (event.key === "ArrowRight") !== rtl ? 1 : -1;
            const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (i + direction + tabs.length) % tabs.length;
            setFilter(tabs[next]);
            event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
          }}
          className={cn("flex min-h-7 cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 text-fg-grey-700 ring-1 ring-inset ring-fg-black/[0.06] motion-safe:transition-colors motion-safe:duration-[90ms] hover:bg-fg-black/[0.04] aria-selected:bg-fg-black/[0.06] @[360px]:px-2.5 aria-selected:text-fg-black dark:ring-fg-grey-300 dark:aria-selected:bg-fg-grey-200", tracking)}>
          {labels[key]}{key === "edits" && <span key={count} id={id + "-count"} className="min-w-4 rounded-[5px] bg-fg-black/[0.06] px-1 text-xs leading-4 tracking-normal tabular-nums motion-safe:animate-[forge-comment-count_220ms_cubic-bezier(0.22,1,0.36,1)_both]">{count}</span>}
        </button>)}
      </div>
      <Menu.Root open={menu} onOpenChange={setMenu} modal={false}>
        <Menu.Trigger ref={trigger} aria-label={t("排序","Sort")} className={cn(iconAction, "cursor-pointer rounded-md! duration-[120ms] aria-expanded:bg-fg-grey-100")}><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"><path d="M2.5 4.5h11M5 8h6M7 11.5h2" /></svg></Menu.Trigger>
        <Menu.Portal {...scope}>
          <Menu.Positioner side="bottom" align="end" sideOffset={4} collisionPadding={8} className="z-50">
            <Menu.Popup className="forge-popup rounded-xl bg-background p-1 text-[13px] text-fg-black shadow-lg ring-1 ring-fg-grey-200">
              <Menu.RadioGroup value={oldest ? "old" : "new"} onValueChange={value => setOldest(value === "old")}>
                {["new","old"].map(value => <Menu.RadioItem key={value} value={value} className={cn("flex min-w-32 cursor-pointer items-center justify-between gap-3 rounded-lg p-2 leading-5 outline-none data-highlighted:bg-fg-grey-100", tracking)}>
                  {value === "old" ? t("最早优先","Oldest first") : t("最新优先","Newest first")}
                  <Menu.RadioItemIndicator><CheckCircleLinear size={14} /></Menu.RadioItemIndicator>
                </Menu.RadioItem>)}
              </Menu.RadioGroup>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </div>
    <div role="tabpanel" id={id} aria-labelledby={id + filter}>
      <ol ref={list} aria-label={labels[filter]} tabIndex={0} className="h-[260px] divide-y-[0.5px] divide-fg-black/[0.06] overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground dark:divide-fg-grey-200" aria-live="polite">
        {!shown.length && <li className="py-4 text-center text-fg-grey-700">{t("没有匹配的评论", "No matching comments")}</li>}
        {shown.map(item => {
          const edit = instruction(item.text);
          const running = item.editState === "running";
          const resolve = item.resolved ? t("重新打开", "Reopen") : t("解决", "Resolve");
          return <li key={item.id} data-comment={item.id} aria-busy={running} className="group px-4 pt-3 pb-3.5 motion-safe:transition-colors motion-safe:duration-[220ms] motion-safe:animate-[forge-comment-in_360ms_cubic-bezier(0.22,1,0.36,1)_both]">
            <Message item={item} action={<button type="button" title={resolve} aria-label={resolve} aria-pressed={!!item.resolved} disabled={running}
              className={cn("-my-0.5 -mr-1 grid size-6 shrink-0 cursor-pointer place-items-center rounded-md text-fg-grey-700 motion-safe:transition-opacity motion-safe:duration-[120ms] hover:bg-fg-grey-100", item.resolved ? "text-fg-green-700" : "[@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100")}
              onClick={event => {
                if (filter === "resolved") retainFocus(event.currentTarget);
                onResolve(item.id, !item.resolved);
              }}><CheckCircleLinear size={16} /></button>} />
            {edit && <div className="mt-2.5 flex flex-wrap items-center gap-2.5 pl-7">
              {item.editState === "applied" ? <>
                <span role="status" className={cn("inline-flex min-h-7 items-center gap-1.5 rounded-md bg-fg-green-500/[0.08] pr-2.5 pl-2 text-fg-green-700 motion-safe:animate-[forge-comment-in_300ms_cubic-bezier(0.22,1,0.36,1)_both]", tracking)}>
                  <CheckCircleLinear size={16} />{t("已应用", "Applied")}
                </span>
                {onUndoEdit && <button type="button" className={cn("min-h-7 cursor-pointer rounded-md px-1 text-fg-grey-700 motion-safe:transition-colors motion-safe:duration-[120ms] hover:bg-fg-grey-100 hover:text-fg-black", tracking)} onClick={event => { retainFocus(event.currentTarget); onUndoEdit(item.id); }}>{t("撤销", "Undo")}</button>}
              </>
                : <button type="button" className={cn("inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-md bg-background pr-2.5 pl-2 font-medium shadow-xs ring-1 ring-fg-black/[0.06] motion-safe:transition-colors motion-safe:duration-[120ms] hover:bg-fg-grey-100 disabled:cursor-default disabled:opacity-50 dark:ring-fg-grey-300", tracking, item.editState === "failed" && "text-fg-red-700")} disabled={running || item.resolved} onClick={event => { retainFocus(event.currentTarget); onRunEdit(item.id, edit); }}>
                  {running ? <Spinner size={12} /> : <PlayBoldDuotone size={16} className="text-fg-grey-700" />}
                  {running ? t("执行中", "Running") : item.editState === "failed" ? t("重试修改", "Retry edit") : t("执行修改", "Run edit")}
                </button>}
            </div>}
          </li>;
        })}
      </ol>
    </div>
    <Composer panel locale={locale} onSubmit={submit} placeholder={t("添加评论或 /edit 指令…", "Add a comment or /edit…")} />
  </section>;
}
