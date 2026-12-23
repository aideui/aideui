"use client";

import { useLayoutEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowUpLinear, FileTextLinear, LinkLinear } from "../../../icons";
import { AgentMark } from "./agent-mark";
import { cn } from "../../../lib/utils";
import type { MotionPreference } from "../../../lib/motion";
import { useReducedMotion } from "../../../internal/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type CollaborationMessage = {
  id: string;
  from: string;
  to: string;
  time: string;
  body: string;
  kind?: "question" | "handoff" | "spawn";
  replyTo?: string;
  typing?: boolean;
  details?: ReactNode;
  previews?: Record<string, ReactNode>;
  quote?: string;
  files?: string[];
};
export type CollaborationStreamProps = {
  members: { id: string; name: string; icon?: ReactNode }[];
  messages: CollaborationMessage[];
  live?: boolean;
  self?: string;
  maxHeight?: number;
  /** Optional recipient used when the message is not addressed to a member. */
  broadcast?: string;
  onSend?: (recipient: string, body: string, replyTo?: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function CollaborationStream({ members, messages, live, onSend, broadcast, self = "me", maxHeight = 500, locale = "zh", motion, className }: CollaborationStreamProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const [filter, select] = useState("");
  const [recipient, address] = useState("");
  const [draft, edit] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const changingFilter = useRef(false);
  const latest = messages.at(-1)?.id;
  const previous = useRef<string | undefined>(live || onSend ? undefined : latest);
  const field = useRef<HTMLTextAreaElement>(null);
  const toolbar = useRef<HTMLDivElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [preview, show] = useState<{ title: string; body: ReactNode }>();
  const [reply, setReply] = useState<CollaborationMessage>();
  const [selected, pickMessage] = useState<string>();
  const [cursor, setCursor] = useState("");
  const [mention, highlight] = useState(0);
  const menuId = useId();
  const member = (id: string) => members.find(m => m.id === id);
  const everyone = t("全部", "Everyone");
  const name = (id: string) => member(id)?.name ?? (id === broadcast ? everyone : id);
  const mark = (id: string) => member(id)?.icon ?? <AgentMark className={cn("size-3.5", ["text-fg-grey-800", "text-fg-violet-600", "text-fg-cyan-600", "text-fg-black", "text-fg-yellow-600"][(members.findIndex(m => m.id === id) + 5) % 5])} />;
  const liveLabel=t("实时","Live");
  const replyLabel=t("回复","Reply");
  const tabs = [{ id: "", name: everyone }, ...members];
  const visible = messages.filter(m => !member(filter) || m.from === filter || m.to === filter || m.to === broadcast);
  const posts = visible.filter(m => m.kind !== "spawn");
  const focused = posts.find(m => m.id === cursor) ?? ((filter || !(live || onSend)) ? posts[0] : posts.at(-1));
  const match = draft.match(/(?:^|\s)@([^\s@]*)$/);
  const choices = match ? members.filter(m => m.id !== self && m.name.toLowerCase().includes(match[1].toLowerCase())) : [];
  const current = choices[mention] ?? choices[0];
  const target = recipient ? member(recipient)?.id : broadcast;
  const choose = (id: string) => {
    if (reply && reply.from !== id) setReply(undefined);
    address(id);
    edit(draft.slice(0, draft.lastIndexOf("@")));
    field.current?.focus();
  };
  useLayoutEffect(() => {
    const viewport=log.current;
    const changed=latest!==previous.current;
    const reset=changingFilter.current;
    previous.current=latest;
    changingFilter.current=false;
    if (!viewport) return;
    if (reset) viewport.scrollTop=filter ? 0 : viewport.scrollHeight;
    else if (changed && follow.current) viewport.scrollTop=viewport.scrollHeight;
    if (!changed || reduced || reset || !live) return;
    const item=viewport.lastElementChild;
    if (!latest || item?.getAttribute("data-message-id")!==latest) return;
    const effect=item.animate?.([{opacity:0,filter:"blur(3px)",transform:"translateY(6px)"},
      {opacity:1,filter:"none",transform:"none"}],{duration:420,easing:"cubic-bezier(.22,1,.36,1)"});
    return ()=>effect?.cancel();
  }, [latest,filter,reduced,live]);
  useLayoutEffect(()=>{
    if (current?.id) document.getElementById(menuId+"-"+current.id)?.scrollIntoView?.({block:"nearest"});
  },[current?.id,menuId]);
  function changeFilter(id: string) {
    if (filter!==id) changingFilter.current=true;
    else if(log.current) log.current.scrollTop=id ? 0 : log.current.scrollHeight;
    select(id);
    pickMessage(undefined);
    setCursor("");
    follow.current = !id;
  }
  function jump(index: number) {
    const node = log.current?.querySelectorAll<HTMLElement>("article")[index];
    node?.focus({ preventScroll: true });
    node?.scrollIntoView?.({ block: "nearest" });
  }
  return <section data-motion={reduced ? "none":"auto"} className={cn("@container w-full max-w-[756px] min-w-0 text-[13px] leading-5 text-fg-black",reduced && "[&_*]:animate-none! [&_*]:transition-none!",className)}>
    <div className="flex min-h-8 items-start justify-between gap-3">
      <div role="toolbar" ref={toolbar} aria-label={t("成员筛选", "Filter members")} className="flex min-w-0 gap-0.5 overflow-x-auto @[480px]:-ms-2">
        {tabs.map((m, i) => {
          const active = m.id === (member(filter)?.id ?? "");
          return <button type="button" key={m.id} aria-pressed={active} tabIndex={active ? 0 : -1} onClick={() => changeFilter(m.id)}
            onKeyDown={event => {
              const next = { ArrowLeft: (i + tabs.length - 1) % tabs.length, ArrowRight: (i + 1) % tabs.length, Home: 0, End: tabs.length - 1, Escape: 0 }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              changeFilter(tabs[next].id);
              toolbar.current?.querySelectorAll("button")[next]?.focus();
            }}
            title={m.name} className={cn("flex h-7 shrink-0 cursor-pointer items-center gap-[7px] rounded-[7px] px-2 text-[12.5px] leading-4 motion-safe:transition-colors motion-safe:duration-[160ms] text-fg-grey-700 hover:bg-fg-grey-50 focus-visible:-outline-offset-2 aria-pressed:bg-fg-grey-100 aria-pressed:text-fg-black",labelTracking(m.name))}>
            {m.id && mark(m.id)}{m.name}
          </button>;
        })}
      </div>
      {live && <span className={cn("flex h-7 shrink-0 items-center gap-1.5 text-xs text-fg-grey-700",labelTracking(liveLabel))}><i className="size-1.5 rounded-full bg-fg-black motion-safe:animate-pulse motion-safe:[animation-duration:1.4s]" />{liveLabel}</span>}
    </div>
    <div ref={log} role="log" aria-live={live ? "polite" : "off"} aria-label={t("协作记录", "Collaboration history")}
      onScroll={e => { const n = e.currentTarget; follow.current = !filter && n.scrollHeight - n.scrollTop - n.clientHeight < 16; }}
      className="overflow-y-auto overscroll-contain pt-[18px] pb-5 @[480px]:-mx-2 @[480px]:px-2 [mask-image:linear-gradient(transparent,black_16px,black_calc(100%_-_16px),transparent)]" style={onSend ? { height: maxHeight } : { maxHeight }}>
      {!visible.length && <p>{t("暂无消息", "No messages")}</p>}
      {visible.map(m => {
        if (m.kind === "spawn") return <p key={m.id} data-message-id={m.id} className="ms-[26px] py-[7px] text-xs text-fg-grey-600">{name(m.from)} {t("启动了", "started")} {name(m.to)}</p>;
        const index = posts.indexOf(m);
        const fromMe = m.from === self;
        const picked = selected === m.id;
        const stop = focused?.id === m.id ? 0 : -1;
        const original = posts.findIndex(row => row.id === m.replyTo);
        const quoted = original>=0 ? posts[original] : messages.find(row=>row.id===m.replyTo);
        const quote = m.quote ?? quoted?.body;
        const addressed = quoted?.from ?? m.to;
        const tag = m.kind === "question" ? t("需要回复", "Needs you") : m.kind === "handoff" ? t("交接", "Handoff") : "";
        const toggle = () => pickMessage(picked ? undefined : m.id);
        return <article key={m.id} data-message-id={m.id} tabIndex={stop} aria-label={[name(m.from), t("发给", "to"), name(m.to), m.time, tag, m.body].join(" ")}
          className={cn("group flex cursor-pointer items-start gap-2.5 rounded-xl py-1 focus-visible:-outline-offset-2 motion-safe:transition-opacity motion-safe:duration-[240ms]", fromMe && "justify-end", selected && !picked && "opacity-60")}
          onFocus={() => setCursor(m.id)}
          onClick={event => {
            if ((event.target as Element).closest("button,a,input") || window.getSelection()?.toString()) return;
            event.currentTarget.focus({ preventScroll: true });
            toggle();
          }}
          onKeyDown={event => {
            if (event.target !== event.currentTarget) return;
            const next = { ArrowUp: Math.max(0, index - 1), ArrowDown: Math.min(posts.length - 1, index + 1), Home: 0, End: posts.length - 1 }[event.key];
            if (next !== undefined) { event.preventDefault(); jump(next); }
            if (event.key === " " || event.key === "Enter") { event.preventDefault(); toggle(); }
            if (event.key === "Escape") { if (selected) pickMessage(undefined); else { changeFilter(""); toolbar.current?.querySelector("button")?.focus(); } }
          }}>
          {!fromMe && <span aria-hidden className={cn("grid h-[38px] w-4 shrink-0 place-items-center", m.typing && !reduced && "[&_rect]:motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]")}>{mark(m.from)}</span>}
          <div className="min-w-0 max-w-[min(560px,95%)] space-y-1.5">
            <div className={cn("min-w-0 space-y-[7px] rounded-xl px-3 pt-2.5 pb-[11px] shadow-xs ring-1 motion-safe:transition-shadow motion-safe:duration-200 [overflow-wrap:anywhere]", fromMe ? "bg-fg-grey-100/60" : "bg-background", picked ? "ring-fg-grey-500" : "ring-fg-grey-200/60")}>
              <div className="flex flex-wrap items-center gap-1.5">
                <strong className={cn("font-medium motion-safe:transition-colors motion-safe:duration-[160ms]",labelTracking(name(m.from)))}>{name(m.from)}</strong>
                {tag && <span className={cn("rounded-[5px] px-1.5 text-xs font-medium leading-[18px]",labelTracking(tag),m.kind === "question" ? "bg-fg-yellow-50 text-fg-yellow-700" : "bg-fg-grey-100 text-fg-grey-700")}>{tag}</span>}
                {onSend && !fromMe && !m.typing && <button type="button" tabIndex={stop} className={cn("cursor-pointer rounded-[5px] px-1.5 text-xs text-fg-grey-700 hover:bg-fg-grey-100 motion-safe:transition-colors motion-safe:duration-[140ms]",labelTracking(replyLabel),m.kind !== "question" && "group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0")} onClick={() => {
                  setReply(m); address(m.from); field.current?.focus();
                }}>{replyLabel}</button>}
                <time className="ml-auto pl-3 text-xs text-fg-grey-600 tabular-nums">{m.time}</time>
              </div>
              <div className={cn("space-y-0.5 rounded-lg ps-2 pe-2.5 text-xs leading-[18px] text-fg-grey-700 motion-safe:transition-colors motion-safe:duration-[140ms]", fromMe ? "bg-background" : "bg-fg-grey-100", quote ? "py-1" : "w-fit py-1")}>
                <div className="flex items-center gap-1.5 text-xs leading-4 [&_svg]:size-3.5">
                  <span className="text-fg-grey-600">{t("发给", "to")}</span>
                  {member(addressed) && mark(addressed)}<span className={cn("min-w-0 truncate font-medium",labelTracking(name(addressed)))}>{name(addressed)}</span>
                </div>
                {quote && (original >= 0 ? <button type="button" tabIndex={stop} title={quote} aria-label={t("查看原消息","Show original")+" · "+name(addressed)+" · "+quote} className="block max-w-full cursor-pointer text-left [overflow-wrap:anywhere] hover:underline @[480px]:truncate" onClick={() => { pickMessage(posts[original].id); jump(original); }}>{quote}</button> : <blockquote>{quote}</blockquote>)}
              </div>
              <p className={cn("whitespace-pre-wrap text-fg-grey-800 motion-safe:transition-colors motion-safe:duration-[160ms]",m.typing && !reduced && "forge-text-shimmer")}>{m.typing ? t("正在写作…", "Writing…") : m.body}</p>
              {!!m.files?.length && <div className="flex flex-wrap gap-1.5 pt-px">{m.files.map(file => <button key={file} type="button" tabIndex={stop}
                aria-label={t("预览","Preview")+" · "+file} className="flex h-6 max-w-full cursor-pointer items-center gap-[5px] rounded-[7px] bg-fg-grey-100 px-2 text-xs text-fg-grey-800 hover:bg-fg-grey-200 motion-safe:transition-colors motion-safe:duration-[140ms]"
                onClick={e => { trigger.current = e.currentTarget; show({ title: file, body: m.previews?.[file] ?? m.body }); modal.current?.showModal(); }}>
                {/^PR #/.test(file) ? <LinkLinear size={13} className="shrink-0"/> : <FileTextLinear className="size-3.5 shrink-0" />}<span className="truncate">{file}</span></button>)}</div>}
            </div>
            {picked && m.details && <div className="rounded-xl border border-fg-grey-200 bg-background px-3 pt-2.5 pb-3 [overflow-wrap:anywhere] motion-safe:animate-[forge-surface-in_260ms_ease-out]">{m.details}</div>}
          </div>
        </article>;
      })}
    </div>
    <dialog ref={modal} aria-label={preview?.title} className="fixed inset-0 m-auto max-h-[70vh] w-[min(480px,90vw)] overflow-auto rounded-xl bg-background p-4 text-fg-black shadow-xl backdrop:bg-black/30"
      onClose={() => { show(undefined); trigger.current?.focus(); }}>
      <div className="mb-3 flex items-center justify-between gap-3"><strong className="truncate">{preview?.title}</strong>
        <button type="button" className="size-6 cursor-pointer" aria-label={t("关闭预览", "Close preview")} onClick={() => modal.current?.close()}>×</button></div>
      <div className="whitespace-pre-wrap [overflow-wrap:anywhere]">{preview?.body}</div>
    </dialog>
    {onSend && <form className="relative mt-1.5 rounded-2xl bg-background px-2.5 pt-3 pb-2.5 shadow-xs ring-1 ring-fg-grey-200/60 motion-safe:transition-shadow motion-safe:duration-200 focus-within:ring-fg-grey-400" onSubmit={e => {
      e.preventDefault();
      if (!target || !draft.trim() || match) return;
      follow.current = true;
      if (reply) onSend(target, draft.trim(), reply.id);
      else onSend(target, draft.trim());
      edit(""); changeFilter(""); setReply(undefined); address(""); field.current?.focus({preventScroll:true});
    }}>
      {reply && <div className="mb-1 truncate text-xs leading-[18px] text-fg-grey-700">{t("回复", "Reply")} {name(reply.from)} · {reply.body}</div>}
      <textarea ref={field} aria-label={t("消息", "Message")} placeholder={t("给助手发消息，输入 @ 选择成员", "Message the agents — @ to name one")}
        value={draft} onChange={e => { edit(e.target.value); highlight(0); }} rows={2}
        aria-controls={current ? menuId : undefined} aria-haspopup="listbox" aria-activedescendant={current ? menuId + "-" + current.id : undefined}
        className="block h-10 w-full resize-none bg-transparent px-1 outline-none placeholder:text-fg-grey-700"
        onKeyDown={event => {
          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (event.key === "Escape") {
            if (match) edit(draft.slice(0, draft.lastIndexOf("@")));
            else { setReply(undefined); address(""); }
            event.preventDefault();
          } else if (current && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
            event.preventDefault(); highlight((mention + (event.key === "ArrowDown" ? 1 : -1) + choices.length) % choices.length);
          } else if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            if (current) choose(current.id);
            else event.currentTarget.form?.requestSubmit();
          }
        }} />
      <div className="mt-2 flex h-7 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-xs text-fg-grey-700">
          {broadcast && <button type="button" aria-label={t("提及成员", "Mention member")} aria-expanded={!!current} aria-haspopup="listbox"
            aria-controls={current ? menuId : undefined} className="size-7 shrink-0 cursor-pointer rounded-lg text-sm hover:bg-fg-grey-100 motion-safe:transition-colors motion-safe:duration-[160ms]"
            onClick={() => {
              edit(match ? draft.slice(0, draft.lastIndexOf("@")) : draft + (draft && !/\s$/.test(draft) ? " @" : "@"));
              highlight(0);
              field.current?.focus();
            }}>@</button>}
          <span className="shrink-0">{t("发给","to")}</span>
          <select aria-label={t("收件人", "Recipient")} className="min-w-0 cursor-pointer appearance-none truncate bg-background"
          value={member(recipient)?.id ?? ""} onChange={e => { address(e.target.value); setReply(undefined); }}>
          <option value="">{broadcast ? everyone : t("选择成员", "Mention")}</option>
          {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select></div>
        <button aria-label={t("发送", "Send")} className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full bg-fg-black text-background disabled:cursor-default disabled:bg-fg-grey-100 disabled:text-fg-grey-600 motion-safe:transition-colors motion-safe:duration-200" disabled={!target || !draft.trim() || !!match}><ArrowUpLinear size={16} /></button>
      </div>
      {match && !current && <p role="status" className="mt-1 text-xs leading-[18px] text-fg-grey-700">{t("未找到成员，按 Esc 取消提及", "Member not found. Press Esc to cancel.")}</p>}
      {current && <div id={menuId} role="listbox" aria-label={t("提及成员", "Mention member")} className="absolute bottom-full left-0 z-10 mb-1 max-h-48 w-48 max-w-full overflow-auto rounded-xl border border-fg-grey-200 bg-background p-1 shadow-lg">
        {choices.map(m => <button key={m.id} id={menuId + "-" + m.id} type="button" tabIndex={-1} role="option" aria-selected={m.id === current.id} className={cn("flex w-full cursor-pointer items-center gap-2 rounded-lg p-2 hover:bg-fg-grey-100 aria-selected:bg-fg-grey-100",labelTracking(m.name))} onClick={() => choose(m.id)}>{mark(m.id)}{m.name}</button>)}
      </div>}
    </form>}
  </section>;
}
