"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { accentButton, rowAction, SoftBadge } from "../../../internal/agent-kit";
import { AgentLinks } from "./agent-links";
import { pick, type AgentLocale } from "./agent-utils";

export type BuilderStep = {
  id: string;
  title: string;
  detail?: string;
  branches?: [BuilderPath, BuilderPath];
};
export type BuilderPath = { name: string; steps: BuilderStep[] };
export type FlowBuilderProps = {
  title: string;
  trigger: BuilderStep;
  steps: BuilderStep[];
  onChange?: (steps: BuilderStep[]) => void;
  onTestStep?: (step: BuilderStep) => void;
  locale?: AgentLocale;
  className?: string;
};

function flatten(steps: BuilderStep[], choices?: Record<string, number>): BuilderStep[] {
  return steps.flatMap(step => {
    if (!step.branches) return [step];
    const paths = choices ? [step.branches[choices[step.id] ?? 0]] : step.branches;
    return [step, ...paths.flatMap(path => flatten(path.steps, choices))];
  });
}

export function FlowBuilder({ title, trigger, steps, onChange, onTestStep, locale = "zh", className }: FlowBuilderProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [choices, setChoices] = useState<Record<string, number>>({});
  const [condition, setCondition] = useState(false);
  const [editor, setEditor] = useState<string>();
  const [run, setRun] = useState<{ route: BuilderStep[]; index: number }>();
  const prefix = useId();
  const nextId = useRef(0);
  const active = run?.route[run.index];
  const completed = new Set(run?.route.slice(0, run.index).map(step => step.id));
  for (const step of run?.route ?? []) {
    if (step.branches && completed.has(step.id)) completed.add(JSON.stringify([step.id, choices[step.id] ?? 0]));
  }
  const count = flatten(steps).length + 1;
  const edges: Array<{ from: string; to: string; color: string; active?: boolean; revision?: number }> = [];
  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => {
      setRun(prev => prev && { ...prev, index: prev.index + 1 });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [active, run]);
  const callback = useRef(onTestStep);
  useEffect(() => { callback.current = onTestStep; }, [onTestStep]);
  useEffect(() => { if (active) callback.current?.(active); }, [active]);

  function line(from: string, to: string) {
    const hit = active?.id === to && completed.has(from);
    edges.push({ from, to, color: "text-fg-blue-400", active: run ? hit || (completed.has(from) && completed.has(to)) : undefined, revision: hit ? run?.index : undefined });
  }

  function node(step: BuilderStep, initial = false) {
    return <div data-link-node={step.id} className={cn("relative mx-auto w-full max-w-xs space-y-1 rounded-xl border bg-background p-3 text-left", active?.id === step.id ? "border-fg-blue-400" : "border-fg-grey-200")}>
      <div className="flex flex-wrap items-center justify-between gap-1">
        <strong className="text-sm font-medium">{step.title}</strong>
        {active?.id === step.id ? <SoftBadge tone="blue">{t("运行中", "Running")}</SoftBadge>
          : completed.has(step.id) ? <SoftBadge tone="green">{t("已通过", "Passed")}</SoftBadge>
          : <span className="text-fg-grey-700">{initial ? t("触发", "Trigger") : step.branches ? t("条件", "If / else") : t("操作", "Action")}</span>}
      </div>
      {step.detail && <p className="text-fg-grey-700">{step.detail}</p>}
    </div>;
  }

  function sequence(list: BuilderStep[], parent: string, key: string, update: (next: BuilderStep[]) => void): { elements: ReactNode[]; tails: string[] } {

    let previous = [parent];
    const elements = [];
    for (let i = 0; i <= list.length; i++) {
      const slot = key + "-" + i;
      const step = list[i];
      const adding = editor === slot;
      elements.push(<div key={slot} className="relative flex min-h-12 items-center justify-center py-2">
        {onChange && (adding ? <form className="w-full max-w-xs space-y-2 rounded-xl border border-fg-grey-200 bg-background p-3" onSubmit={e => {
          e.preventDefault();
          const data = new window.FormData(e.currentTarget);
          const name = String(data.get("title") ?? "").trim();
          const yes = String(data.get("yes") ?? "").trim();
          const no = String(data.get("no") ?? "").trim();
          if (!name || (condition && (!yes || !no))) return;
          const item: BuilderStep = { id: prefix + "-" + ++nextId.current, title: name };
          if (data.get("kind") === "condition") item.branches = [{ name: yes, steps: [] }, { name: no, steps: [] }];
          update([...list.slice(0, i), item, ...list.slice(i)]);
        }}>
          <input name="title" autoFocus required pattern=".*\S.*" aria-label={t("步骤名称", "Step title")} placeholder={t("步骤名称", "Step title")} className="w-full rounded-lg border border-fg-grey-300 bg-background p-2" />
          <select name="kind" onChange={e => setCondition(e.target.value === "condition")} aria-label={t("步骤类型", "Step kind")} className="w-full rounded-lg border border-fg-grey-300 bg-background p-2">
            <option value="action">{t("操作", "Action")}</option>
            <option value="condition">{t("条件分支", "If / else")}</option>
          </select>
          {condition && <div className="flex gap-2">
            <input required pattern=".*\S.*" name="yes" defaultValue={t("满足", "Yes")} aria-label={t("满足路径", "Yes path")} className="min-w-0 flex-1 rounded-lg border border-fg-grey-300 bg-background p-2" />
            <input required pattern=".*\S.*" name="no" defaultValue={t("不满足", "No")} aria-label={t("不满足路径", "No path")} className="min-w-0 flex-1 rounded-lg border border-fg-grey-300 bg-background p-2" />
          </div>}
          <div className="flex flex-wrap items-center gap-2">
            <button className={accentButton}>{t("插入", "Insert")}</button>
            <button type="button" className={rowAction} onClick={() => setEditor(undefined)}>{t("取消", "Cancel")}</button>
          </div>
        </form> : <button type="button" className={rowAction} disabled={!!active} aria-label={t("添加步骤", "Add step") + " · " + (step?.title ?? t("末尾", "End"))} onClick={() => { setRun(undefined); setCondition(false); setEditor(slot); }}>+</button>)}
      </div>);
      if (!step) break;
      previous.forEach(from => line(from, step.id));
      previous = [step.id];
      elements.push(<div key={step.id}>{node(step)}</div>);
      const branches = step.branches;
      if (branches) {
        previous = [];
        const paths = branches.map((path, side) => {
          const id = JSON.stringify([step.id, side]);
          line(step.id, id);
          const nested = sequence(path.steps, id, id, next => {
            const changed: [BuilderPath, BuilderPath] = [...branches];
            changed[side] = { ...path, steps: next };
            update(list.map(s => s.id === step.id ? { ...s, branches: changed } : s));
          });
          previous.push(...nested.tails);
          return <div key={id} className="min-w-[10rem] flex-1 text-center">
            <button type="button" data-link-node={id} aria-pressed={(choices[step.id] ?? 0) === side} disabled={!!active}
              className={cn(rowAction, "relative h-auto min-h-7 max-w-full", (choices[step.id] ?? 0) === side && "bg-fg-blue-50 text-fg-blue-800 outline-fg-blue-400")}
              onClick={() => { setRun(undefined); setChoices(prev => ({ ...prev, [step.id]: side })); }}>{path.name}</button>
            {nested.elements}
          </div>;
        });
        elements.push(<div key={"paths-" + step.id} className="flex gap-4 pt-10">{paths}</div>);
      }
    }
    return { elements, tails: previous };
  }
  const content = sequence(steps, trigger.id, "root", next => {
    setRun(undefined);
    setEditor(undefined);
    onChange?.(next);
  });
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-3 text-xs text-fg-black [overflow-wrap:anywhere]", className)}>
    <header className="flex flex-wrap items-center gap-2">
      <h3 className="text-sm font-medium">{title}</h3>
      <span className="mr-auto">{t(count + " 步", count + " steps")}</span>
      <span role="status">{active?.title ?? (run && t("试运行完成", "Test complete"))}</span>
      <button type="button" className={rowAction} onClick={() => {
        setEditor(undefined);
        setRun(active ? undefined : { route: [trigger, ...flatten(steps, choices)], index: 0 });
      }}>{active ? t("停止", "Stop") : t("试运行", "Test run")}</button>
    </header>
    <div className="overflow-x-auto pb-2">
      <div className="relative mx-auto w-max min-w-full text-center">
        <AgentLinks edges={edges} />
        {node(trigger, true)}
        {content.elements}
      </div>
    </div>
  </section>;
}
