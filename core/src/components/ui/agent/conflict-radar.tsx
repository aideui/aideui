"use client";

import { useId, type ReactNode } from "react";
import { AgentCard, SoftBadge } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type ConflictFile = {
  path: string;
  /** One proposed change per agent. */
  changes: { agent: string; summary: string }[];
};

export type ConflictRadarProps = {
  title: ReactNode;
  agents: string[];
  files: ConflictFile[];
  /** Agents still working. Merge stays unavailable until they finish. */
  pending?: string[];
  choices: Record<string, string>;
  onChoose: (path: string, agent: string) => void;
  onMerge: (resolved: Record<string, string>) => void;
  disabled?: boolean;
  locale?: AgentLocale;
  className?: string;
};

export function ConflictRadar({ title, agents, files, pending = [], choices, onChoose, onMerge, disabled, locale = "zh", className }: ConflictRadarProps) {
  const id = useId();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const conflicts = files.filter(file => file.changes.length > 1);
  const resolved = conflicts.filter(file => file.changes.some(change => change.agent === choices[file.path]));
  const ready = pending.length === 0 && resolved.length === conflicts.length && files.some(file => file.changes.length);
  function merge() {
    if (!ready || disabled) return;
    onMerge(Object.fromEntries(resolved.map(file => [file.path, choices[file.path]])));
  }
  return <AgentCard title={title} className={cn("w-full", className)}
    action={<SoftBadge tone={ready ? "green" : "grey"}>{pending.length ? text("等待 ", "Waiting for ") + pending.length : resolved.length + "/" + conflicts.length}</SoftBadge>}
    footer={<div className="flex flex-wrap items-center justify-between gap-2 text-xs">
      <span role="status">{pending.length ? pending.join(" · ") : text("未解决 ", "Unresolved ") + (conflicts.length - resolved.length)}</span>
      <button type="button" disabled={!ready || disabled} onClick={merge}
        className="cursor-pointer rounded-lg bg-fg-blue px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-50">{text("合并", "Merge")}</button>
    </div>}>
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead><tr><th className="min-w-28 py-2">{text("文件", "File")}</th>
          {agents.map(agent => <th key={agent} className="min-w-20 px-2 text-center font-medium">{agent}</th>)}
        </tr></thead>
        <tbody>{files.map(file => <tr key={file.path} className="border-t border-fg-grey-100">
          <th scope="row" className="max-w-60 break-all py-3 pr-2 font-normal">{file.path}</th>
          {agents.map(agent => {
            const change = file.changes.find(entry => entry.agent === agent);
            const kept = choices[file.path] === agent && file.changes.length > 1;
            return <td key={agent} title={change?.summary} className="p-2 text-center">
              {!change ? "·" : <SoftBadge tone={kept ? "green" : file.changes.length > 1 ? "yellow" : "blue"}>
                {kept ? text("保留", "Kept") : file.changes.length > 1 ? text("冲突", "Conflict") : text("改动", "Changed")}
              </SoftBadge>}
            </td>;
          })}
        </tr>)}</tbody>
      </table>
    </div>
    {conflicts.map(file => <fieldset key={file.path} className="mt-4 grid gap-1 text-sm" disabled={disabled}>
      <legend className="mb-1 break-all font-medium">{file.path}</legend>
      {file.changes.map(change => <label key={change.agent}
        className="flex cursor-pointer items-start gap-2 rounded-lg p-2 text-xs leading-5 has-checked:bg-accent-soft">
        <input type="radio" className="mt-1" name={id + file.path} value={change.agent} checked={choices[file.path] === change.agent}
          onChange={() => onChoose(file.path, change.agent)} />
        <span><strong>{change.agent}</strong> · {change.summary}</span>
      </label>)}
    </fieldset>)}
  </AgentCard>;
}
