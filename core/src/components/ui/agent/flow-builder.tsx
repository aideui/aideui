"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { accentButton, rowAction } from "../../../internal/agent-kit";
import { ChatDotsLinear, MagniferLinear, ClockCircleLinear, DocumentTextLinear, LetterLinear, PlusLinear, StopBold, ShareLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { AgentLinks } from "./agent-links";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type BuilderStep = {
  id: string;
  title: string;
  detail?: string;
  description?: string;
  kind?: "agent" | "email" | "message" | "record" | "http" | "wait" | "action";
  branches?: [BuilderPath, BuilderPath];
};
export type BuilderPath = { name: string; steps: BuilderStep[] };
export type FlowBuilderProps = {
  title: string;
  trigger: BuilderStep;
  steps: BuilderStep[];
  onChange?: (steps: BuilderStep[]) => void;
  /** Start with a previously completed path without dispatching test callbacks. */
  defaultCompleted?: boolean;
  defaultChoices?: Record<string, 0 | 1>;
  motion?: MotionPreference;
  actions?: ReactNode;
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

// A fork needs enough horizontal space for its widest nested split.
function columns(steps: BuilderStep[]): number {
  return steps.reduce((width,step) => step.branches
    ? Math.max(width, columns(step.branches[0].steps) + columns(step.branches[1].steps))
    : width, 1);
}

// Keep the button geometry stable while its face animates so AgentLinks measures the final position.
function entrance(transform: string, duration: number) {
  return (element: HTMLElement | null) => {
    if (!element?.animate || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    element.animate([{ opacity: 0, transform }, { opacity: 1, transform: "none" }], {
      duration, easing: "cubic-bezier(.32,.72,.24,1)", delay: Number(element.dataset.delay ?? 0), fill: "backwards",
    });
  };
}
const reveal = entrance("translateY(8px) scale(.97)",420);
const pop = entrance("scale(.5)",300);
const tag = entrance("scale(.85)",320);

function StepTime() {
  const [tenths, setTenths] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTenths(n => Math.min(n+1,10)),100);
    return () => window.clearInterval(id);
  }, []);
  return <>{(tenths / 10).toFixed(1)}s</>;
}

export function FlowBuilder({ title, trigger, steps, onChange, defaultChoices, defaultCompleted, motion, actions, onTestStep, locale = "zh", className }: FlowBuilderProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [choices, setChoices] = useState<Record<string, number>>(defaultChoices ?? {});
  const [kind, setKind] = useState("action");
  const condition = kind === "condition";
  const [inspected, inspect] = useState<string>();
  const viewport = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(motion);
  const panel = useRef<HTMLFormElement>(null);
  const panelId = useId();
  const overlays: ReactNode[] = [];
  const restore = useRef<string | undefined>(undefined);
  const templates = {
    action:t("操作","Action"), agent:t("让助手处理","Ask an agent"), email:t("发送邮件","Send email"),
    message:t("发布消息","Post message"), record:t("更新记录","Update record"), http:t("HTTP 请求","HTTP request"),
    condition:t("条件分支","If / else"), wait:t("等待","Wait"),
  };
  const hints = {
    agent:t("阅读、分类、写作", "Reads, sorts, writes"), email:"Gmail", message:"Slack", record:t("数据库","Database"),
    http:t("任意 API","Any API"), condition:t("拆分为两条路径","Split into two paths"), wait:t("1 小时","1 hour"),
  };
  const [editor, setEditor] = useState<string>();
  useLayoutEffect(() => {
    const area = viewport.current;
    const menu = panel.current;
    const source = area && Array.from(area.querySelectorAll<HTMLButtonElement>("[data-slot]")).find(button => button.dataset.slot === editor);
    if (!editor || !area || !menu || !source) return;
    // Clamp the floating editor to the visible canvas, including zoomed showcases.
    const position = () => {
      const rect = area.getBoundingClientRect();
      const link = source.getBoundingClientRect();
      const scale = rect.width / area.offsetWidth || 1;
      const left = (link.left + link.width / 2 - rect.left) / scale - menu.offsetWidth / 2;
      const below = (link.bottom - rect.top) / scale + 6;
      const above = (link.top - rect.top) / scale - menu.offsetHeight - 6;
      const top = below + menu.offsetHeight <= area.clientHeight - 6 ? below : above >= 6 ? above : (area.clientHeight - menu.offsetHeight) / 2;
      menu.style.left = Math.max(0, Math.min(left, area.clientWidth - menu.offsetWidth)) + "px";
      menu.style.top = Math.max(0, top) + "px";
    };
    position();
    area.addEventListener("scroll", position, { passive: true });
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(position) : null;
    observer?.observe(area);
    observer?.observe(menu);
    return () => { area.removeEventListener("scroll", position); observer?.disconnect(); };
  }, [editor]);
  useEffect(() => {
    if (!editor) return;
    const close = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !(event.target instanceof Element && event.target.closest<HTMLElement>("[data-slot]")?.dataset.slot === editor)) {
        restore.current = undefined;
        setEditor(undefined);
      }
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [editor]);
  const [run, setRun] = useState<{ route: BuilderStep[]; index: number } | undefined>(() => {
    if (!defaultCompleted) return;
    const route = [trigger, ...flatten(steps, choices)];
    return { route, index: route.length };
  });
  const prefix = useId();
  const nextId = useRef(0);
  const active = run?.route[run.index];
  const completed = new Set(run?.route.slice(0, run.index).map(step => step.id));
  for (const step of run?.route ?? []) {
    if (step.branches && completed.has(step.id)) completed.add(JSON.stringify([step.id, choices[step.id] ?? 0]));
  }
  const order = new Map([trigger, ...flatten(steps)].map((step,index) => [step.id,index]));
  const count = order.size;
  const delay = (id: string) => Math.min(12,order.get(id) ?? count) * 45;
  const edges: Array<{ from: string; to: string; color: string; active?: boolean; revision?: number }> = [];
  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => {
      setRun(prev => prev && { ...prev, index: prev.index + 1 });
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [active, run]);
  useEffect(() => {
    const area = viewport.current;
    if (!area) return;
    if (restore.current && !editor) {
      const previous = restore.current;
      restore.current = undefined;
      Array.from(area.querySelectorAll<HTMLButtonElement>("[data-slot]")).find(el=>el.dataset.slot===previous)?.focus({preventScroll:true});
    }
    const target = active ? Array.from(area.querySelectorAll<HTMLElement>("[data-link-node]")).find(el=>el.dataset.linkNode===active.id)
      : null;
    if (!target || !area.scrollTo) return;
    const a = area.getBoundingClientRect(), b = target.getBoundingClientRect();
    // Background tabs can suspend smooth scrolling while the run timer continues.
    area.scrollTo({
      top: area.scrollTop + b.top - a.top - (a.height - b.height) / 2,
      left: area.scrollLeft + b.left - a.left - (a.width - b.width) / 2,
      behavior: reduced || document.hidden ? "instant" : "smooth",
    });
  },[active,editor,reduced]);
  const callback = useRef(onTestStep);
  useEffect(() => { callback.current = onTestStep; }, [onTestStep]);
  useEffect(() => { if (active) callback.current?.(active); }, [active]);

  function line(from: string, to: string) {
    const hit = active?.id === to && completed.has(from);
    const passed = completed.has(from) && completed.has(to);
    edges.push({ from, to, color: hit || passed ? "text-fg-black/65" : "text-fg-grey-600", active: run ? hit || passed : undefined, revision: hit && !reduced ? run?.index : undefined });
  }

  function node(step: BuilderStep, initial = false) {
    const running = active?.id === step.id;
    const done = completed.has(step.id);
    const skipped = run && !run.route.some(item=>item.id===step.id);
    const label = initial ? t("触发","Trigger") : step.branches ? templates.condition : templates[step.kind ?? "action"];
    const status = running ? t("运行中","Running") : done ? t("已通过","Passed") : skipped ? t("已跳过","Skipped") : label;
    const opened = inspected === step.id;
    const Icon = step.branches ? ShareLinear : step.kind === "message" ? ChatDotsLinear : step.kind === "wait" ? ClockCircleLinear : step.kind === "email" ? LetterLinear : DocumentTextLinear;
    return <button type="button" data-link-node={step.id} data-state={running ? "running" : done ? "passed" : skipped ? "skipped" : "ready"}
      aria-expanded={opened} onClick={() => inspect(opened ? undefined : step.id)}
      onKeyDown={e => { if (opened && e.key === "Escape") { e.stopPropagation(); inspect(undefined); } }}
      className="group relative mx-auto block w-full cursor-pointer max-w-[256px] rounded-lg text-left text-[13px] leading-4 focus-visible:outline-accent">
      <span ref={motion === "none" ? undefined : reveal} data-delay={delay(step.id)} className={cn("grid min-h-[92px] content-center gap-y-1 rounded-lg bg-background px-2.5 py-2 shadow-sm ring-1 ring-fg-grey-200 group-hover:ring-fg-grey-400 motion-safe:transition-[box-shadow,opacity] motion-safe:duration-200",
        running && "ring-foreground",skipped && "opacity-50 group-hover:opacity-100 group-focus-visible:opacity-100")}>
      <span className="flex items-start gap-2 @max-[204px]:flex-col @max-[204px]:gap-1">
        <span aria-hidden="true" className={cn("grid size-6 shrink-0 place-items-center self-center rounded-[7px] shadow-sm ring-1 ring-fg-grey-200 @max-[204px]:hidden", initial && "bg-foreground text-background")}>
          {step.kind === "agent" && !step.branches ? <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
            {[0,1,2,4,6,8].map(i => <rect key={i} x={1 + i%3 * 4.5} y={1 + Math.floor(i/3)*4.5} rx=".65" width="3" height="3"/>)}
          </svg> : <Icon size={14}/>}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block font-medium",labelTracking(step.title))}>{step.title}</span>
          <span className="mt-0.5 block text-xs leading-[18px] text-fg-grey-600">{step.detail ?? label}</span>
        </span>
        <span ref={motion === "none" ? undefined : tag} key={status} className={cn("inline-flex shrink-0 items-center gap-1 rounded px-1.5 text-[11px] font-medium leading-[18px]",labelTracking(status),done ? "bg-fg-green-50 text-fg-green-700" : running ? "bg-foreground text-background" : "bg-fg-grey-100 text-fg-grey-700")}>{done && <svg aria-hidden width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="m1.5 5 2.3 2.3 4.7-4.7" /></svg>}{status}</span>
      </span>
      <span className="block text-xs leading-[18px] text-fg-grey-700">{step.description ?? step.title}</span>
      <span className="flex items-center gap-2 text-[11px] leading-[14px] tabular-nums text-fg-grey-700">
        <span className="h-[3px] flex-1 overflow-hidden rounded bg-fg-grey-200">
          {(running || done) && <span className={cn("block size-full origin-left bg-foreground/65",!done && "motion-safe:animate-[forge-meter-fill_1s_linear_both]")}/>}
        </span>
        <span className="min-w-[23px] text-right">{done ? initial ? "" : "1.0s" : running ? <StepTime/> : "–"}</span>
      </span>
      {opened && <span className="block border-t border-fg-grey-200 pt-2 motion-safe:animate-[forge-comment-in_200ms_ease-out]">{t("类型","Type")} · {label}
        {step.branches && " · "+step.branches[choices[step.id] ?? 0].name}</span>}
      </span>
      <span ref={motion === "none" ? undefined : pop} data-delay={delay(step.id)+125} aria-hidden="true" className="absolute -bottom-[3.5px] left-1/2 size-[7px] -translate-x-1/2 rounded-full border-[1.5px] border-fg-grey-600 bg-background"/>
    </button>;
  }

  const icons = { agent: MagniferLinear, email: LetterLinear, message: ChatDotsLinear, record: DocumentTextLinear,
    http: ShareLinear, condition: ShareLinear, wait: ClockCircleLinear };
  function sequence(list: BuilderStep[], parent: string, key: string, update: (next: BuilderStep[]) => void): { elements: ReactNode[]; tails: string[] } {

    let previous = [parent];
    const elements = [];
    for (let i = 0; i <= list.length; i++) {
      const slot = key + "-" + i;
      const step = list[i];
      const adding = editor === slot;
      const insert = (type: string, name: string, yes = t("满足","Yes"), no = t("不满足","No")) => {
        const item: BuilderStep = { id: prefix + "-" + ++nextId.current, title: name };
        if (type === "condition") item.branches = [{ name: yes, steps: [] }, { name: no, steps: [] }];
        else item.kind = type as BuilderStep["kind"];
        if (type in hints) item.detail = hints[type as keyof typeof hints];
        update([...list.slice(0, i), item, ...list.slice(i)]);
      };
      const merge = !step && list.at(-1)?.branches;
      if (onChange && adding) overlays.push(<form key={slot} id={panelId} ref={panel} onKeyDown={e=>{if(e.key==="Escape" && !e.nativeEvent.isComposing) { e.stopPropagation(); setEditor(undefined); }}} aria-label={t("添加步骤","Add step")} className="absolute top-0 left-0 z-20 max-h-[calc(100%-16px)] w-full max-w-[248px] space-y-2 overflow-auto overscroll-contain rounded-xl bg-background p-1 text-left shadow-lg ring-1 ring-fg-grey-200 [scrollbar-width:thin] motion-safe:animate-[forge-comment-in_180ms_ease-out]" onSubmit={e => {
          e.preventDefault();
          const data = new window.FormData(e.currentTarget);
          const name = String(data.get("title") ?? "").trim();
          const yes = String(data.get("yes") ?? "").trim();
          const no = String(data.get("no") ?? "").trim();
          if (!name || (condition && (!yes || !no))) return;
          insert(kind, name, yes, no);
        }}>
          <div role="group" aria-label={t("快捷插入","Quick insert")} className="grid border-b border-fg-grey-200 pb-1"
            onKeyDown={event => {
              if (!["ArrowDown","ArrowUp","Home","End"].includes(event.key)) return;
              event.preventDefault();
              const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
              const index = buttons.findIndex(el => el === event.target);
              const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length-1 :
                (index + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
              buttons[next]?.focus();
            }}>
            {(Object.keys(hints) as Array<keyof typeof hints>).map((type,index) => {
              const Icon = icons[type];
              return <button type="button" data-flow-template={type} key={type} autoFocus={index === 0} onClick={() => insert(type,templates[type])}
                className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-2 py-0.5 text-left hover:bg-fg-grey-100 focus-visible:-outline-offset-2 focus-visible:outline-accent">
                <span className="grid size-6 shrink-0 place-items-center rounded-[7px] ring-1 ring-fg-grey-200"><Icon size={14}/></span>
                <span className="min-w-0"><span className={cn("block font-medium leading-4",labelTracking(templates[type]))}>{templates[type]}</span>
                  <span className="mt-0.5 block text-xs leading-[18px] text-fg-grey-600">{hints[type]}</span></span>
              </button>;
            })}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <input name="title" required pattern=".*\S.*" aria-label={t("步骤名称", "Step title")} placeholder={t("步骤名称", "Step title")} className="min-w-0 flex-1 basis-24 rounded-md border border-fg-grey-300 bg-background p-1.5" />
            <select name="kind" value={kind} onChange={e => setKind(e.target.value)} aria-label={t("步骤类型", "Step kind")} className="min-w-0 flex-1 basis-24 rounded-md border border-fg-grey-300 bg-background p-1.5">
              {Object.entries(templates).map(([key,label])=><option key={key} value={key}>{label}</option>)}
            </select>
          </div>
          {condition && <div className="flex gap-2 @max-[204px]:flex-col">
            <input required pattern=".*\S.*" name="yes" defaultValue={t("满足", "Yes")} aria-label={t("满足路径", "Yes path")} className="min-w-0 flex-1 rounded-lg border border-fg-grey-300 bg-background p-2" />
            <input required pattern=".*\S.*" name="no" defaultValue={t("不满足", "No")} aria-label={t("不满足路径", "No path")} className="min-w-0 flex-1 rounded-lg border border-fg-grey-300 bg-background p-2" />
          </div>}
          <div className="flex flex-wrap items-center gap-2">
            <button className={accentButton}>{t("插入", "Insert")}</button>
            <button type="button" className={rowAction} onClick={() => setEditor(undefined)}>{t("取消", "Cancel")}</button>
          </div>
      </form>);
      elements.push(<div key={slot} className={cn("flex items-center justify-center",merge ? "absolute bottom-0 left-1/2 -translate-x-1/2" : "relative", !step ? "min-h-10" : !i && key !== "root" ? "min-h-9" : "min-h-12")}>
        {onChange && <button aria-expanded={adding} aria-controls={adding ? panelId : undefined} type="button" ref={motion === "none" ? undefined : pop} data-delay={delay(step?.id ?? "") + 200} data-slot={slot} className="grid size-5 cursor-pointer place-items-center rounded-full bg-background text-fg-grey-600 shadow-sm ring-1 ring-fg-grey-200 motion-safe:transition-[color,box-shadow,background-color,scale] motion-safe:duration-[160ms] enabled:hover:scale-110 hover:text-foreground hover:ring-foreground focus-visible:outline-accent disabled:opacity-60 pointer-coarse:size-8" disabled={!!active} aria-label={t("添加步骤", "Add step") + " · " + (step?.title ?? t("末尾", "End"))} onClick={() => { restore.current=slot; setKind("action"); setEditor(adding ? undefined : slot); }}><PlusLinear size={13}/></button>}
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
          return <div key={id} className="@container relative min-w-0 text-center" style={{flex:columns(path.steps)}}>
            <button type="button" data-link-node={id} aria-pressed={(choices[step.id] ?? 0) === side} disabled={!!active}
              className={cn("relative mx-auto block max-w-full cursor-pointer rounded-full bg-fg-grey-100 px-[7px] text-xs leading-[18px] text-fg-grey-700 hover:bg-fg-grey-200 focus-visible:outline-accent aria-pressed:bg-foreground/10 aria-pressed:font-medium aria-pressed:text-foreground motion-safe:transition-[opacity,background-color] motion-safe:duration-300",labelTracking(path.name),run && (choices[step.id] ?? 0) !== side && "opacity-55 line-through hover:opacity-100 focus-visible:opacity-100")}
              onClick={() => { setRun(undefined); setChoices(prev => ({ ...prev, [step.id]: side })); }}>{path.name}</button>
            {nested.elements}
          </div>;
        });
        elements.push(<div key={"paths-" + step.id} className="mx-auto flex w-full gap-3 pt-9 sm:gap-7" style={{maxWidth:270 * (columns(branches[0].steps) + columns(branches[1].steps))}}>{paths}</div>);
      }
    }
    return { elements, tails: previous };
  }
  const content = sequence(steps, trigger.id, "root", next => {
    setRun(undefined);
    setEditor(undefined);
    onChange?.(next);
  });
  return <section data-motion={motion ?? "auto"} data-flow-builder={active ? "running" : run ? "passed" : "ready"} className={cn("forge-surface-card @container w-full min-w-0 max-w-[620px] text-[13px] text-fg-black [overflow-wrap:anywhere]", className)}>
    <header className="flex min-h-8 flex-wrap items-center gap-2">
      <h3 className={cn("font-medium leading-5",labelTracking(title))}>{title}</h3>
      <span className="mr-auto text-xs text-fg-grey-600">{t(count + " 步", count + " steps")}</span>
      <button type="button" className={cn(accentButton,"h-7 cursor-pointer px-2.5! py-1! text-[13px]! duration-[160ms]", locale === "zh" && "tracking-[0.04em]!")} onClick={() => {
        setEditor(undefined);
        inspect(undefined);
        setRun(active ? undefined : { route: [trigger, ...flatten(steps, choices)], index: 0 });
      }}>{active ? <StopBold size={12}/> : <svg aria-hidden="true" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="M2 3Q2 1 4 2L9 5Q11 6 9 7L4 10Q2 11 2 9Z"/></svg>}{active ? t("停止", "Stop") : t("试运行", "Test run")}</button>
    </header>
    <div className="relative my-1">
    <div ref={viewport} role="region" aria-label={title} tabIndex={0} className="h-[420px] overflow-auto overscroll-contain pt-6 pb-7 [scrollbar-width:thin] [mask-image:linear-gradient(transparent,black_16px,black_calc(100%-16px),transparent)]">
      <div className="relative mx-auto w-full text-center [&>svg]:block!" style={{minWidth:columns(steps)*136}}>
        <AgentLinks edges={edges} relay durationMs={600} />
        {node(trigger, true)}
        {content.elements}
      </div>
    </div>
    {overlays}
    </div>
    <footer className="flex min-h-8 items-center gap-2 text-xs text-fg-grey-700">
      <span key={active?.id ?? (run ? "passed" : "idle")} role="status" className="mr-auto motion-safe:animate-[forge-tabs-content-in_240ms_ease]">
      {active ? <>{active.title} · {run!.index + 1} / {run!.route.length}</> : run ? <><span className={cn("mr-2 inline-block rounded bg-fg-green-50 px-1.5 text-[11px] font-medium leading-[18px] text-fg-green-700",labelTracking(t("试运行完成","Passed")))}>{t("试运行完成","Passed")}</span>{run.route.length+t(" 步"," steps ran")}</> :
        onChange ? t("点击连线上的 + 添加步骤","Add steps with the + on each line") : t("查看流程","View workflow")}
      </span>
      {actions}
    </footer>
  </section>;
}
