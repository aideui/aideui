"use client";

import { useState } from "react";

import { UserLinear, ChatRoundLinear, StarsLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import { pick, type AgentLocale } from "./agent-utils";

export type AgentRouterProps = {
  title: string;
  count: number;
  request: { id: string; subject: string; sender: string; body: string };
  model: string;
  /** Confidence between 0 and 1. Uncertain or unknown destinations go to review. */
  confidence: number;
  threshold?: number;
  destination?: string;
  agents: { id: string; name: string; model: string; queue: number; activity: string; score?: number; reason?: string }[];
  locale?: AgentLocale;
  className?: string;
};

export function AgentRouter({ title, count, request, model, confidence, threshold = 0.8, destination, agents, locale = "zh", className }: AgentRouterProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [expanded, expand] = useState<string>();
  const valid = confidence >= 0 && confidence <= 1;
  const chosen = valid && threshold >= 0 && confidence >= threshold ? agents.find(a => a.id === destination) : undefined;
  const edge = (to: string, active: boolean, horizontal = false) => ({
    from: "router", to, horizontal, active: active || undefined,
    revision: active ? request.id : undefined, color: active ? "text-fg-blue" : "text-fg-grey-400",
  });
  const card = "min-w-0 space-y-1.5 rounded-xl border border-fg-grey-200 bg-background p-3 wrap-anywhere";
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-3 text-xs text-fg-black", className)}>
    <header className="flex justify-between gap-2"><strong>{title}</strong><span>{t("已路由", "Routed")} {count}</span></header>
    <p aria-live="polite">{request.subject} → {chosen?.name ?? t("人工复核", "Human review")}</p>
    <div className="overflow-x-auto">
      <div className="relative grid grid-cols-3 items-center gap-x-6 gap-y-9 p-1" style={{ minWidth: Math.max(36, agents.length * 11) + "rem" }}>
        <div data-link-node="request" className={cn(card, "col-start-2")}>
          <strong className="flex items-center gap-2"><ChatRoundLinear size={15} />{request.subject}</strong>
          <p className="text-fg-grey-800">{request.sender}</p><p>{request.body}</p>
        </div>
        <div data-link-node="router" className={cn(card, "col-start-2")}>
          <strong className="flex items-center gap-2"><StarsLinear size={15} />{t("路由助手", "Router")}</strong>
          <p className="text-fg-grey-800">{model}</p>
          <div className="h-1 overflow-hidden rounded bg-fg-grey-100"><div className="h-full bg-fg-blue" style={{ width: (valid ? confidence * 100 : 0) + "%" }} /></div>
          <p>{t("置信度", "Confidence")} {valid ? Math.round(confidence * 100) + "%" : "—"}</p>
        </div>
        <div data-link-node="review" className={cn(card, !chosen && "border-fg-blue bg-fg-grey-50")}>
          <strong className="flex gap-2"><UserLinear size={15} />{t("人工复核", "Human review")}</strong>
          {!chosen && <p>{request.subject}</p>}
        </div>
        <div className="col-span-3 grid auto-cols-fr grid-flow-col gap-3">
          {agents.map(a => <button type="button" aria-expanded={expanded === a.id} onClick={() => expand(expanded === a.id ? undefined : a.id)} key={a.id} data-link-node={"agent-" + a.id} className={cn(card, chosen === a && "border-fg-blue bg-fg-grey-50")}>
            <strong>{a.name}</strong><p className="text-fg-grey-800">{a.model}</p><p>{a.activity}</p>
            <p>{t("队列", "Queue")} {a.queue}</p>
            {expanded === a.id && <span className="block border-t border-fg-grey-200 pt-2">
              {t("匹配度", "Match")} {a.score == null ? "—" : Math.round(a.score * 100) + "%"} · {a.reason ?? a.activity}
            </span>}
          </button>)}
        </div>
        <AgentLinks edges={[{ from: "request", to: "router", color: "text-fg-grey-400" }, edge("review", !chosen, true), ...agents.map(a => edge("agent-" + a.id, a === chosen))]} />
      </div>
    </div>
  </section>;
}
