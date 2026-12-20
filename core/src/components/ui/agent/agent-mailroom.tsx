"use client";

import { useState } from "react";
import { ChatRoundLinear, DocumentTextLinear, LetterLinear } from "../../../icons";
import { Modal } from "../modal";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import { pick, type AgentLocale } from "./agent-utils";

export type MailroomItem = {
  id: string;
  subject: string;
  sender: string;
  channel: "mail" | "chat" | "ticket";
  status: "inbox" | "reading" | "review" | "assigned";
  teamId?: string;
  reason?: string;
};
export type AgentMailroomProps = {
  items: MailroomItem[];
  teams: { id: string; name: string }[];
  /** Most recently moved item, used to animate the delivery path. */
  movedId?: string;
  onAssign?: (itemId: string, teamId: string) => void;
  locale?: AgentLocale;
  className?: string;
};

export function AgentMailroom({ items, teams, movedId, onAssign, locale = "zh", className }: AgentMailroomProps) {
  const [selected, select] = useState<string>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const teamOf = (item: MailroomItem) => teams.find(team => team.id === item.teamId);
  const needsReview = (item: MailroomItem) => item.status === "review" || (item.status === "assigned" && !teamOf(item));
  const inbox = items.filter(i => i.status === "inbox");
  const reading = items.filter(i => i.status === "reading");
  const review = items.filter(needsReview);
  const moved = items.find(i => i.id === movedId);
  const chosen = items.find(i => i.id === selected);
  const target = moved && (needsReview(moved) ? "review" : moved.status === "assigned" ? "team-" + moved.teamId : moved.status);
  const edge = (from: string, to: string, horizontal = false) => {
    const active = target === to;
    return { from, to, horizontal, color: active ? "text-fg-blue" : "text-fg-grey-400", revision: active ? movedId : undefined, active: active || undefined };
  };
  const edges = [edge("inbox", "reading", true), edge("reading", "review", true), ...teams.map(team => edge("reading", "team-" + team.id))];
  function card(id: string, label: string, messages: MailroomItem[]) {
    return <section key={id} data-link-node={id}
      className={cn("min-w-0 space-y-2 rounded-xl border border-fg-grey-200 bg-background p-2", target === id && "border-fg-blue")}>
      <h4 className="flex justify-between px-1 text-xs font-semibold">{label}<span>{messages.length}</span></h4>
      {!messages.length && <p className="p-2 text-xs text-fg-grey-800">{id === "review" ? t("暂无待处理", "Nothing to review") : t("暂无消息", "No messages")}</p>}
      {messages.map(item => {
        const Icon = item.channel === "chat" ? ChatRoundLinear : item.channel === "mail" ? LetterLinear : DocumentTextLinear;
        return <button key={item.id} type="button" aria-haspopup="dialog" aria-expanded={chosen === item} onClick={() => select(chosen === item ? undefined : item.id)}
          className="flex w-full items-start gap-1.5 rounded-lg bg-fg-grey-50 p-2 text-left text-xs aria-expanded:outline-1 aria-expanded:outline-fg-blue">
          <Icon size={15} className="shrink-0" />
          <span className="min-w-0 space-y-1 wrap-anywhere">
            <span className="block font-medium">{item.subject}</span>
            <span className="block text-fg-grey-800">{item.status === "reading" ? t("读取中…", "Reading…") : item.sender}</span>
          </span>
        </button>;
      })}
    </section>;
  }
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-3 text-sm text-fg-black", className)}>
    <div className="overflow-x-auto">
      <div className="relative space-y-12 p-1" style={{ minWidth: Math.max(36, teams.length * 12) + "rem" }}>
        <div className="grid grid-cols-3 gap-6">
          {card("inbox", t("收件箱", "Inbox"), inbox)}
          {card("reading", t("分派助手", "Dispatcher"), reading)}
          {card("review", t("待你判断", "Your review"), review)}
        </div>
        <div className="grid auto-cols-fr grid-flow-col gap-3">
          {teams.map(team => card("team-" + team.id, team.name, items.filter(i => i.status === "assigned" && i.teamId === team.id)))}
        </div>
        <AgentLinks edges={edges} />
      </div>
    </div>
    <Modal open={!!chosen} onOpenChange={open => { if (!open) select(undefined); }} locale={locale} title={chosen?.subject ?? ""}>
      {chosen && <div className="space-y-3 text-sm text-fg-black">
      <p className="text-xs text-fg-grey-800">{chosen.sender} · {teamOf(chosen)?.name ?? t("等待分类", "Awaiting classification")}</p>
      <p>{t("分派依据", "Routing reason")} · {chosen.reason ?? t("等待分派助手读取消息并判断归属。", "Waiting for the dispatcher to classify this message.")}</p>
      {needsReview(chosen) && onAssign && <div className="flex flex-wrap gap-2">
        {teams.map(team => <button key={team.id} type="button" className="rounded-lg border border-fg-grey-200 px-2 py-1.5 text-xs hover:bg-fg-grey-50"
          onClick={() => { onAssign(chosen.id, team.id); select(undefined); }}>{t("分给", "Assign to")} {team.name}</button>)}
      </div>}
    </div>}
    </Modal>
  </section>;
}
