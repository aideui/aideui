"use client";

import { useRef, useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type RepoFile = { path: string; lines: number; additions?: number; deletions?: number; editors?: string[] };
export type RepoAgent = { id: string; name: string; path?: string };
export type RepoMapProps = { title: ReactNode; files: RepoFile[]; agents: RepoAgent[]; locale?: AgentLocale; className?: string };

type Rect = { x: number; y: number; w: number; h: number };
type Tile = Rect & { file: RepoFile };
const size = (file: RepoFile) => Math.max(1, file.lines);
const weight = (items: RepoFile[]) => items.reduce((sum,f) => sum + size(f), 0);

function split(files: RepoFile[], rect: Rect): Tile[] {
  if (!files.length) return [];
  if (files.length === 1) return [{ ...rect, file: files[0] }];
  const total = weight(files);
  let i = 1;
  let left = size(files[0]);
  while (i < files.length-1 && left + size(files[i])/2 < total/2) {
    left += size(files[i]);
    i++;
  }
  const ratio = left / total;
  const { x,y,w,h } = rect;
  const horizontal = w * 1.6 >= h;
  const a = horizontal ? { x,y,w: w*ratio,h } : { x,y,w,h: h*ratio };
  const b = horizontal ? { x:x+a.w,y,w:w-a.w,h } : { x,y:y+a.h,w,h:h-a.h };
  return [...split(files.slice(0,i),a), ...split(files.slice(i),b)];
}

const shades = ["bg-fg-violet-50","bg-fg-cyan-50","bg-fg-green-50","bg-fg-blue-50"];
export function RepoMap({ title, files, agents, locale = "zh", className }: RepoMapProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const [filter, setFilter] = useState<string>();
  const [path, setPath] = useState<string>();
  const refs = useRef(new Map<string,HTMLButtonElement>());
  const selected = files.find(f => f.path === path);
  const tiles = split([...files].sort((a,b) => a.path.localeCompare(b.path,"en")), { x:0,y:0,w:100,h:100 });
  const involved = (f: RepoFile, id: string) => f.editors?.includes(id) || agents.some(a => a.id === id && a.path === f.path);
  const active = agents.find(a => a.id === filter);
  function move(tile: Tile, key: string) {
    const dx = key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0;
    const dy = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0;
    const candidates = tiles.map(other => {
      const x = other.x + other.w/2 - tile.x - tile.w/2;
      const y = other.y + other.h/2 - tile.y - tile.h/2;
      return { other, ahead: x*dx+y*dy, distance: Math.abs(x*dy-y*dx)*3 + Math.abs(x*dx+y*dy) };
    }).filter(c => c.ahead > .001).sort((a,b) => a.distance-b.distance);
    const target = key === "Home" ? tiles[0] : key === "End" ? tiles.at(-1) : candidates[0]?.other;
    if (target) {
      setPath(target.file.path);
      refs.current.get(target.file.path)?.focus();
    }
  }
  const conflicts = files.filter(f => (f.editors?.length ?? 0) > 1).length;
  return <AgentCard title={title} className={cn("w-full", className)} onKeyDown={e => { if (e.key === "Escape") setPath(undefined); }}>
    <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
      {agents.map((a,i) => <button key={a.id} type="button" aria-pressed={active === a} onClick={() => setFilter(active === a ? undefined : a.id)}
        className={cn("cursor-pointer rounded-lg px-2 py-1 aria-pressed:ring-1 aria-pressed:ring-fg-blue", shades[i%shades.length])}>
        {a.name} · {files.filter(f => involved(f,a.id)).length}</button>)}
      <span className="ml-auto">{files.filter(f => f.editors?.length).length}/{files.length} {text("已改动","changed")}</span>
      {conflicts > 0 && <span className="text-fg-yellow-700">{conflicts} {text("冲突","conflicts")}</span>}
    </div>
    <div className="overflow-auto p-1">
      <div className="relative h-80 min-w-[30rem]">
        {tiles.map(t => {
          const f = t.file;
          const visitors = agents.filter(a => a.path === f.path);
          const owner = agents.findIndex(a => a.id === f.editors?.[0]);
          return <button key={f.path} type="button" title={f.path} aria-label={f.path} aria-pressed={selected === f}
            ref={el => { if (el) refs.current.set(f.path,el); else refs.current.delete(f.path); }}
            className={cn("absolute flex cursor-pointer flex-col overflow-hidden rounded-lg border-2 border-background p-2 text-left text-xs transition-colors aria-pressed:ring-2 aria-pressed:ring-inset aria-pressed:ring-fg-blue",
              owner < 0 ? "bg-fg-grey-50" : shades[owner%shades.length], active && !involved(f,active.id) && "opacity-30",
              (f.editors?.length ?? 0)>1 && "bg-fg-yellow-50")}
            style={{ top: t.y+"%", left: t.x+"%", width: t.w+"%", height: t.h+"%" }}
            onClick={() => setPath(f.path)} onFocus={() => setPath(f.path)}
            onKeyDown={e => {
              if (["ArrowLeft","ArrowRight","ArrowDown","ArrowUp","Home","End"].includes(e.key)) {
                e.preventDefault(); move(t,e.key);
              }
            }}>
            <strong className="max-w-full truncate">{f.path.split("/").at(-1)}</strong>
            {f.editors?.length ? <span className="whitespace-nowrap"><span className="text-fg-green-700">+{f.additions ?? 0}</span> <span className="text-fg-red">−{f.deletions ?? 0}</span></span>
              : <span className="text-fg-grey-600">{f.lines} {text("行","lines")}</span>}
            {visitors.map(a => <span key={a.id} className="forge-fade-up mt-auto max-w-full truncate rounded-md bg-background px-1">{a.name}</span>)}
          </button>;
        })}
      </div>
    </div>
    {selected && <div role="status" className="mt-2 break-all rounded-lg bg-fg-grey-50 p-3 text-xs">
      <strong>{selected.path}</strong> · {selected.lines} {text("行","lines")} · +{selected.additions ?? 0} −{selected.deletions ?? 0}
      <p>{agents.filter(a => involved(selected,a.id)).map(a => a.name).join(" · ")}</p>
    </div>}
  </AgentCard>;
}
