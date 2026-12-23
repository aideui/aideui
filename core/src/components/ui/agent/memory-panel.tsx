"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { InfoCircleLinear, CloseCircleLinear, MagniferLinear, PauseLinear, PlusLinear, PenLinear, PlayCircleBold, TrashBinMinimalisticLinear } from "../../../icons";
import { Toggle } from "../forms/selection-control";
import { accentButton, iconAction, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

const easing = "cubic-bezier(.22,1,.36,1)";
function reveal(duration: number, scale = false) {
  return (node: HTMLElement | null) => {
    if (!node?.animate || node.closest("[inert]") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const frames = duration === 320
      ? [{ opacity: 0, filter: "blur(2px)", transform: "translateY(3px)" }, { opacity: 1, filter: "blur(0px)", transform: "none" }]
      : scale
      ? [{ opacity: 0, transform: "scale(.9)" }, { opacity: 1, transform: "none" }]
      : [{ opacity: 0 }, { opacity: 1 }];
    node.animate(frames, { duration, easing: duration === 280 ? easing : "ease" });
  };
}
const enterSearch = reveal(220);
const enterPaused = reveal(280, true);
const enterAction = reveal(260, true);
const enterUndo = reveal(300);
const enterCaption = reveal(320);

export type MemoryItem = { id: string; text: string; category: string; source: string; paused?: boolean };
export type MemoryPanelProps = {
  items: MemoryItem[];
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  onChange: (items: MemoryItem[]) => void;
  onAdd?: (text: string, category: string) => void;
  locale?: AgentLocale;
  className?: string;
};

export function MemoryPanel({ items, enabled, onEnabledChange, onChange, onAdd, locale = "zh", className }: MemoryPanelProps) {
  const titleId = useId();
  const list = useRef<HTMLDivElement>(null);
  const restoring = useRef<string | null>(null);
  const undo = useRef<HTMLButtonElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const [filter, setFilter] = useState<string>();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState(false);
  const [draft, setDraft] = useState<{ id?: string; text: string; category: string }>();
  const [removed, setRemoved] = useState<{ item: MemoryItem; index: number }>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const categories = [...new Set(items.map(item => item.category))];
  const selected = categories.find(name => name === filter);
  const matches = items.filter(item => [item.text, item.source, item.category].some(value => value.toLowerCase().includes(query.trim().toLowerCase())));
  const shown = matches.filter(item => selected == null || selected === item.category);
  const lastHeight = useRef(0);
  const visibleIds = JSON.stringify(shown.map(item => item.id));
  useLayoutEffect(() => {
    const node = list.current;
    if (!node?.animate || node.closest("[inert]") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const from = lastHeight.current;
    const to = node.offsetHeight;
    lastHeight.current = to;
    if (!from || from === to) return;
    const fold = node.animate([{ height: from + "px" }, { height: to + "px" }], { duration: 420, easing });
    return () => fold.cancel();
  }, [visibleIds, draft?.id]);
  const paused = items.filter(item => item.paused).length;
  const forgotten = removed && !items.some(item => item.id === removed.item.id);
  const title = t("使用记忆", "Use memory");
  const heading = t("记忆","Memory");
  const all = t("全部","All");
  const buttonMotion = "cursor-pointer motion-safe:transition-colors motion-safe:duration-[90ms] focus-visible:outline-2 focus-visible:outline-accent";
  const action = cn(iconAction, buttonMotion, "rounded-md text-fg-grey-600 motion-reduce:transition-none");
  const resetList = () => { if (list.current) list.current.scrollTop = 0; };
  const closeSearch = () => {
    setQuery("");
    setSearch(false);
    resetList();
    window.requestAnimationFrame(() => searchButton.current?.focus({preventScroll:true}));
  };
  const endEdit = () => {
    const id = draft?.id;
    setDraft(undefined);
    window.requestAnimationFrame(() => {
      const rows = list.current?.querySelectorAll<HTMLButtonElement>("[data-edit-memory]");
      const edit = rows && Array.from(rows).find(button=>button.dataset.editMemory===id);
      (edit ?? addButton.current ?? searchButton.current)?.focus({preventScroll:true});
    });
  };
  const input = "min-w-0 w-full rounded-lg border border-fg-grey-300 bg-background px-2 py-2 text-sm";
  const restoreRow = (node: HTMLLIElement | null) => {
    if (!node || node.dataset.memoryId !== restoring.current) return;
    restoring.current = null;
    node.querySelector<HTMLButtonElement>("[data-edit-memory]")?.focus({ preventScroll: true });
    node.scrollIntoView?.({block:"nearest"});
    if (!node.animate || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    node.animate([{height:"0px"},{height:node.offsetHeight+"px"}],{duration:420,easing});
    node.animate([{opacity:0},{opacity:1}],{duration:320,delay:80,easing:"ease",fill:"backwards"});
  };
  const editor = draft && <form className="flex flex-col gap-2 px-2.5 py-1.5" onKeyDown={e=>{
    if (e.key==="Escape" && !e.nativeEvent.isComposing) { e.preventDefault(); endEdit(); }
  }} onSubmit={e => {
    e.preventDefault();
    const text = draft.text.trim();
    const category = draft.category.trim();
    if (!text || !category) return;
    if (draft.id == null) onAdd?.(text, category);
    else onChange(items.map(item => item.id === draft.id ? { ...item, text, category } : item));
    setFilter(category);
    setQuery("");
    setSearch(false);
    if (draft.id == null) resetList();
    endEdit();
  }}>
    <textarea autoFocus aria-label={t("记忆内容", "Memory text")} className={input} rows={2} value={draft.text} onChange={e => setDraft({ ...draft, text: e.target.value })} />
    <div className="flex flex-wrap items-center gap-1">
      {categories.map(category => <button key={category} type="button" className={cn(buttonMotion,"min-h-7 max-w-full rounded-md px-2 text-xs leading-5 text-fg-grey-700 hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100 aria-pressed:text-foreground",labelTracking(category))}
        aria-pressed={draft.category===category} onClick={()=>setDraft({...draft,category})}>{category}</button>)}
      <input aria-label={t("分类", "Category")} placeholder={t("自定义分类","Category")} className={cn(input,"h-7 min-w-20 flex-1 basis-20 py-1 text-[13px]")} value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })} />
      <button type="button" className={cn(rowAction,buttonMotion,"outline-none",locale==="zh" && "tracking-[0.04em]")} onClick={endEdit}>{t("取消", "Cancel")}</button>
      <button className={cn(accentButton,"h-7 px-2.5 py-1 text-[13px] disabled:cursor-not-allowed",locale==="zh" && "tracking-[0.04em]")} disabled={!draft.text.trim() || !draft.category.trim()}>{t("保存", "Save")}</button>
    </div>
  </form>;

  return <section aria-labelledby={titleId} className={cn("forge-surface-card @container w-full min-w-0 max-w-[400px] rounded-[10px] bg-background text-[13px] leading-5 text-foreground shadow-sm ring-1 ring-inset ring-fg-grey-100 [overflow-wrap:anywhere]",className)}>
    <header className="flex min-h-10 flex-wrap items-center gap-2 pr-2.5 pl-4 pt-3">
      <h3 id={titleId} className="mr-auto flex items-center gap-2 text-[15px] leading-6 font-medium">
        <span className={labelTracking(heading)}>{heading}</span>
        <span className="min-w-5 rounded-[5px] bg-fg-grey-100 px-[5px] text-center text-[11px] leading-[18px] text-fg-grey-700 tabular-nums">{items.length}</span>
      </h3>
      <label className="flex min-h-7 cursor-pointer items-center gap-2 rounded-md pr-1.5 pl-2 text-fg-grey-700 hover:bg-fg-grey-50 hover:text-foreground motion-safe:transition-colors motion-safe:duration-[90ms] [&_.forge-toggle]:w-7 [&_.forge-toggle]:rounded-[5px] [&_.forge-toggle]:p-0.5 [&_.forge-toggle[aria-checked=true]]:bg-foreground [&_.forge-toggle-thumb]:rounded-[3.5px] motion-safe:[&_.forge-toggle]:transition-colors motion-safe:[&_.forge-toggle]:duration-[220ms] motion-safe:[&_.forge-toggle-thumb]:duration-[260ms]!">
        <span className={labelTracking(title)}>{title}</span>
        <Toggle size="sm" checked={enabled} onChange={onEnabledChange} ariaLabel={title}/>
      </label>
    </header>
    <div aria-hidden={enabled} className={cn("grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-[420ms,220ms] motion-safe:ease-[cubic-bezier(.22,1,.36,1)]",enabled ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100")}>
      <div className="overflow-hidden">
        <p role="status" className="mt-2.5 mr-3 ml-4 flex items-start gap-2 rounded-lg bg-fg-grey-50 px-2.5 py-2 text-xs leading-[18px] text-fg-grey-700">
          <InfoCircleLinear size={16} className="mt-px shrink-0 text-fg-grey-600"/>
          {t("已停止使用全部记忆，仍可管理条目。","Memory is off. You can still manage entries.")}
        </p>
      </div>
    </div>
    <div className="flex min-h-[53px] items-center gap-2 border-b border-fg-grey-100 pr-2.5 pl-4 py-3">
      {search ? <>
        <input ref={enterSearch} type="search" autoFocus className="h-7 min-w-0 grow rounded-md border border-fg-grey-200 bg-background px-2 text-sm focus-visible:outline-foreground"
          value={query} aria-label={t("关键词", "Keyword")} placeholder={t("按内容或来源搜索", "Search by text or source")}
          onKeyDown={e=>{if(e.key==="Escape" && !e.nativeEvent.isComposing){e.preventDefault();e.stopPropagation();closeSearch();}}}
          onChange={e=>{setQuery(e.target.value);resetList();}}/>
        <button type="button" className={cn(action,"size-6")} aria-label={t("关闭搜索","Close search")} onClick={closeSearch}><CloseCircleLinear size={16}/></button>
      </> : <>
        <div role="group" aria-label={t("按分类筛选","Filter by category")} className="flex min-w-0 flex-wrap gap-1">
          {[undefined, ...categories].map(category => <button type="button" key={JSON.stringify([category])} aria-pressed={selected===category}
            className={cn(buttonMotion,"inline-flex min-h-7 min-w-0 items-center gap-1.5 rounded-md border border-fg-grey-100 px-[9px] text-[13px] leading-5 font-medium text-fg-grey-700 hover:bg-fg-grey-50 aria-pressed:border-transparent aria-pressed:bg-fg-grey-100 aria-pressed:text-fg-black",labelTracking(category ?? all))}
            onClick={()=>{setFilter(category);setDraft(undefined);resetList();}}>
            {category ?? all} <span className="text-xs leading-5 font-normal tracking-normal tabular-nums text-fg-grey-600">{category==null?items.length:items.filter(item=>item.category===category).length}</span>
          </button>)}
        </div>
        <button type="button" ref={searchButton} aria-label={t("搜索记忆","Search memory")} className={cn(action,"ml-auto")}
          onClick={()=>{setSearch(true);setDraft(undefined);setFilter(undefined);resetList();}}><MagniferLinear size={16}/></button>
      </>}
    </div>
    <div ref={list} className="max-h-[300px] overflow-y-auto overscroll-contain px-1.5 pt-0.5 pb-1.5">
      {!shown.length && <p role="status" className="pt-5 pb-3.5 text-center text-[13px] text-fg-grey-700">{t("暂无匹配的记忆","No matching memories")}</p>}
      {categories.map(category=>{
        const group=shown.filter(item=>item.category===category);
        return group.length>0 && <section key={category}>
          <h4 className={cn("flex min-h-8 items-end px-2.5 pt-3 pb-1 text-[11px] font-medium leading-4 text-fg-grey-600",labelTracking(category))}>{category}</h4>
          <ul>
            {group.map(item=><li key={item.id} ref={restoreRow} data-memory-id={item.id} className="group rounded-lg focus-within:bg-fg-grey-50 hover:bg-fg-grey-50 motion-safe:transition-colors motion-safe:duration-[90ms]">
              {draft?.id===item.id ? editor : <div className="min-h-[57px] px-2.5 pt-2 pb-[7px]">
                <p className={cn("text-[13px] leading-5 motion-safe:transition-colors motion-safe:duration-[240ms]",(!enabled || item.paused) && "text-fg-grey-600")}>{item.text}</p>
                <div className="relative mt-0.5 flex min-h-5 flex-wrap items-center gap-1.5 text-xs leading-[18px] text-fg-grey-600">
                  <span className="min-w-0 truncate">{item.source}</span>
                  {item.paused && <span ref={enterPaused} className={cn("inline-flex shrink-0 items-center rounded-[5px] bg-fg-yellow-50 px-1.5 text-[11px] leading-4 font-medium text-fg-yellow-800",locale==="zh" && "tracking-[0.04em]")}>{t("已暂停","Paused")}</span>}
                  <div className="ml-auto flex gap-0.5 rounded-md bg-fg-grey-50 [@media(hover:hover)]:absolute [@media(hover:hover)]:right-0 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 motion-safe:transition-opacity motion-safe:duration-[120ms]">
                    <button type="button" data-edit-memory={item.id} className={action} aria-label={t("编辑 ","Edit ")+item.text} onClick={()=>{setSearch(false);setQuery("");setDraft(item);}}><PenLinear size={14}/></button>
                    <button type="button" className={action} aria-label={(item.paused?t("恢复 ","Resume "):t("暂停 ","Pause "))+item.text}
                      onClick={()=>onChange(items.map(row=>row.id===item.id?{...row,paused:!row.paused}:row))}>
                      <span key={String(!!item.paused)} ref={enterAction}>{item.paused?<PlayCircleBold size={14}/>:<PauseLinear size={14}/>}</span>
                    </button>
                    <button type="button" className={cn(action,"hover:text-fg-red focus-visible:text-fg-red")} aria-label={t("忘记 ","Forget ")+item.text} onClick={()=>{
                      setRemoved({item,index:items.indexOf(item)});
                      onChange(items.filter(row=>row.id!==item.id));
                      window.requestAnimationFrame(()=>undo.current?.focus({preventScroll:true}));
                    }}><TrashBinMinimalisticLinear size={15}/></button>
                  </div>
                </div>
              </div>}
            </li>)}
          </ul>
        </section>;
      })}
    </div>
    {onAdd && <div className="border-t border-fg-grey-100 px-1.5 pt-1.5 pb-[5px]">
      {draft && draft.id==null ? editor : <button type="button" ref={addButton} className={cn(buttonMotion,"flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-[13px] text-fg-grey-700 hover:bg-fg-grey-50 hover:text-foreground",locale==="zh" && "tracking-[0.04em]")}
        onClick={()=>{setSearch(false);setQuery("");setDraft({category:selected??categories[0]??t("偏好","Preferences"),text:""});}}>
        <PlusLinear size={15}/>{t("新增记忆","New memory")}
      </button>}
    </div>}
    <footer className="flex min-h-11 flex-wrap items-center gap-2 border-t border-fg-grey-100 pr-2 pl-4 text-fg-grey-600">
      <span role="status" className="min-w-0 flex-1 truncate text-xs leading-[18px] tabular-nums"><span ref={enterCaption} key={forgotten ? "removed:"+removed.item.id : items.length+":"+paused}>{forgotten ? t("已忘记「"+removed.item.text+"」","Forgot “"+removed.item.text+"”") : t(items.length + " 条记忆 · " + paused + " 条暂停", items.length + " memories · " + paused + " paused")}</span></span>
      {forgotten && <button type="button" ref={undo} className={cn(rowAction,buttonMotion,"outline-none",locale==="zh" && "tracking-[0.04em]")} onClick={() => {
        restoring.current = removed.item.id;
        const restored = items.slice();
        restored.splice(removed.index, 0, removed.item);
        onChange(restored);
        setRemoved(undefined);
        setFilter(undefined);
        setQuery("");
      }}><span ref={enterUndo}>{t("撤销忘记", "Undo forget")}</span></button>}
    </footer>
  </section>;
}
