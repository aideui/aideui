"use client";

import { useState } from "react";
import { Avatar } from "../avatar";
import { cn } from "../../../lib/utils";
import { accentButton } from "../../../internal/agent-kit";
import { pick, type AgentLocale } from "./agent-utils";

export type ProjectTask = { id: string; title: string; member: string; done: boolean };
export type ProjectTaskCardProps = {
  title: string;
  due: string;
  tasks: ProjectTask[];
  status: "planned" | "running" | "done";
  onStatusChange: (status: ProjectTaskCardProps["status"]) => void;
  onToggle: (id: string) => void;
  onOpen?: () => void;
  locale?: AgentLocale;
  className?: string;
};

export function ProjectTaskCard({ title, due, tasks, status, onStatusChange, onToggle, onOpen, locale = "zh", className }: ProjectTaskCardProps) {
  const [pinned, setPinned] = useState(false);
  const [hover, setHover] = useState(false);
  const [member, setMember] = useState<string>();
  const [highlight, setHighlight] = useState<string>();
  const [person, setPerson] = useState<string>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const members = [...new Set(tasks.map(item => item.member))];
  const filter = members.includes(member ?? "") ? member : undefined;
  const visible = tasks.filter(task => !filter || task.member === filter);
  const remaining = visible.filter(task => !task.done).length;
  const expanded = pinned || hover;
  const segment = 100 / Math.max(1, tasks.length);
  const labels = { planned: t("未开始", "Planned"), running: t("进行中", "In progress"), done: t("已完成", "Done") };
  return <section className={cn("forge-surface-card w-full min-w-0 rounded-2xl border border-fg-grey-200 bg-background p-4 text-xs text-fg-black [overflow-wrap:anywhere]", className)}
    onPointerEnter={e => { if (e.pointerType === "mouse") setHover(true); }}
    onPointerLeave={() => { setHover(false); setHighlight(undefined); setPerson(undefined); }}
    onKeyDown={e => { if (e.key === "Escape") { setPinned(false); setHover(false); } }}>
    <header className="flex flex-wrap items-center gap-3">
      <div className="relative grid size-11 shrink-0 place-items-center">
        <svg aria-hidden="true" viewBox="0 0 44 44" className="absolute inset-0 size-full -rotate-90">
          {tasks.map((task, i) => <circle key={task.id} cx="22" cy="22" r="18" fill="none" pathLength={100}
            stroke="currentColor" strokeWidth={highlight === task.id || person === task.member ? 6 : 4}
            strokeDasharray={`${segment * 0.9} ${100 - segment * 0.9}`} strokeDashoffset={-i * segment}
            onPointerEnter={() => setHighlight(task.id)} onPointerLeave={() => setHighlight(undefined)}
            className={cn("transition-colors", task.done ? "text-fg-blue-500" : "text-fg-grey-300",
              ((highlight && highlight !== task.id) || ((person || filter) && (person || filter) !== task.member)) && "opacity-30")} />)}
        </svg>
        <span className="pointer-events-none tabular-nums">{visible.length - remaining}</span>
      </div>
      <div className="min-w-0 flex-[1_1_8rem]">
        <button type="button" className="block w-full text-left text-sm font-medium" aria-expanded={expanded} onClick={() => {
          if (pinned) setHover(false);
          setPinned(!pinned);
        }}>{title}</button>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <select aria-label={t("项目状态", "Project status")} className="rounded-lg bg-fg-grey-100 px-1.5 py-1"
            value={status} onChange={e => onStatusChange(e.target.value as ProjectTaskCardProps["status"])}>
            {(["planned", "running", "done"] as const).map(key => <option key={key} value={key}>{labels[key]}</option>)}
          </select>
          <span className="text-fg-grey-700">{due}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-1">
        {members.map(name => <button key={name} type="button" aria-label={t("筛选 ", "Filter ") + name} title={name}
          aria-pressed={filter === name} onPointerEnter={() => setPerson(name)} onPointerLeave={() => setPerson(undefined)}
          onFocus={() => setPerson(name)} onBlur={() => setPerson(undefined)}
          onClick={() => { setPinned(true); setMember(filter === name ? undefined : name); }}
          className={cn("rounded-full", (filter === name || tasks.some(task => task.id === highlight && task.member === name)) && "ring-2 ring-fg-blue-400")}>
          <Avatar size="xs" initials={name.slice(0, 1)} />
        </button>)}
      </div>
    </header>
    {expanded && <div className="mt-3 space-y-3 motion-safe:animate-[forge-fade-up_180ms_ease-out]">
      <ul>
        {visible.map(task => <li key={task.id} className={cn("rounded-lg p-2", (highlight === task.id || person === task.member) && "bg-fg-grey-50")}
          onPointerEnter={() => setHighlight(task.id)} onPointerLeave={() => setHighlight(undefined)}
          onFocus={() => setHighlight(task.id)} onBlur={() => setHighlight(undefined)}>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={task.done} onChange={() => onToggle(task.id)} />
            <span className={cn("min-w-0 flex-1", task.done && "text-fg-grey-700 line-through")}>{task.title}</span>
            <span className="text-fg-grey-700">{task.member}</span>
          </label>
        </li>)}
      </ul>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-fg-grey-200 pt-3">
        <span role="status">{t("剩余 " + remaining + " 项", remaining + " left")}</span>
        {onOpen && <button type="button" className={accentButton} onClick={onOpen}>{t("打开项目", "Open project")}</button>}
      </footer>
    </div>}
  </section>;
}
