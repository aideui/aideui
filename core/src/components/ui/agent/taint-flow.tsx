"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type FlowMessage = {
  id: string;
  from: string;
  to: string;
  label: string;
  detail: ReactNode;
  untrusted?: boolean;
  blocked?: boolean;
};
export type TaintFlowProps = {
  title: ReactNode;
  actors: string[];
  messages: FlowMessage[];
  locale?: AgentLocale;
  className?: string;
};

export function TaintFlow({ title, actors, messages, locale = "zh", className }: TaintFlowProps) {
  const [open, expand] = useState<string>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const touched = new Set<string>();
  const events = messages.map((message) => {
    if (message.untrusted) touched.add(message.from);
    const danger = touched.has(message.from);
    if (danger && !message.blocked) touched.add(message.to);
    return { ...message, danger };
  });
  const last = events.at(-1);
  const blocked = last?.blocked;
  return (
    <AgentCard
      title={title}
      className={cn("w-full", className)}
      action={
        <output className={cn("text-xs", touched.size || blocked ? "text-fg-red" : "text-fg-green-500")}>
          {blocked
            ? text("已拦截", "Blocked")
            : touched.size
              ? text("发现风险", "At risk")
              : text("安全", "Clean")}
        </output>
      }
    >
      <div className="overflow-x-auto pb-2">
        <div className="text-xs" style={{ minWidth: actors.length * 112 }}>
          <div className="flex">
            {actors.map((actor) => (
              <span
                key={actor}
                className={cn(
                  "min-w-0 flex-1 truncate text-center font-medium",
                  touched.has(actor) && "text-fg-red",
                )}
              >
                {actor}
              </span>
            ))}
          </div>
          <div className="relative">
            <div aria-hidden className="absolute inset-0 flex justify-around">
              {actors.map((a) => (
                <span key={a} className="border-l border-dashed border-fg-grey-300" />
              ))}
            </div>
            {events.map(({ id, label, from, to, detail, danger, blocked }, i) => {
              const a = actors.indexOf(from),
                b = actors.indexOf(to);
              if (a < 0 || b < 0) return null;
              const width = 100 / actors.length;
              const visible = open === id;
              return (
                <div key={id} className="relative py-2">
                  <span className="absolute top-3 text-fg-grey-600">{i + 1}</span>
                  <button
                    type="button"
                    aria-expanded={visible}
                    aria-label={from + " → " + to + " · " + label}
                    onClick={() => expand(visible ? undefined : id)}
                    style={{
                      marginLeft: (Math.min(a, b) + (a === b ? 0 : 0.5)) * width + "%",
                      width: Math.max(1, Math.abs(b - a)) * width + "%",
                    }}
                    className={cn(
                      "relative block cursor-pointer border-b py-1 transition-colors",
                      danger || blocked ? "text-fg-red" : "text-fg-blue",
                      blocked && "border-dashed",
                    )}
                  >
                    <span className="rounded bg-background px-1">{label}</span>
                    <span
                      aria-hidden
                      className={cn("absolute -bottom-2 bg-background", a <= b ? "right-0" : "left-0")}
                    >
                      {blocked ? "⊘" : a <= b ? "▶" : "◀"}
                    </span>
                  </button>
                  {visible && (
                    <div role="status" className="relative mx-3 mt-3 rounded-lg bg-fg-grey-50 p-3">
                      <strong>
                        {from} → {to} ·{" "}
                        {blocked
                          ? text("已拦截", "Blocked")
                          : danger
                            ? text("不可信", "Untrusted")
                            : text("正常", "Clean")}
                      </strong>
                      <div className="mt-1 break-words">{detail}</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AgentCard>
  );
}
