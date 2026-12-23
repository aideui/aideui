"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { FolderLinear, ShareLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type RepoFile = { path: string; lines: number; additions?: number; deletions?: number; editors?: string[] };
export type RepoAgent = { id: string; name: string; path?: string };
export type RepoMapProps = { title: ReactNode; branch?: string; files: RepoFile[]; agents: RepoAgent[]; locale?: AgentLocale; className?: string };

type Rect = { x: number; y: number; w: number; h: number };
type Tile = Rect & { file: RepoFile };
const size = (file: RepoFile) => Number.isFinite(file.lines) ? Math.max(1, file.lines) : 1;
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
  // Keep nearly square pairs stacked, and larger groups on the longer axis.
  const horizontal = w * (720 / 340) >= h * (files.length === 2 ? 1.12 : 1);
  const a = horizontal ? { x,y,w: w*ratio,h } : { x,y,w,h: h*ratio };
  const b = horizontal ? { x:x+a.w,y,w:w-a.w,h } : { x,y:y+a.h,w,h:h-a.h };
  return [...split(files.slice(0,i),a), ...split(files.slice(i),b)];
}

const ease = "cubic-bezier(.32,.72,.24,1)";
const animations = {
  pixel: { frames: [{ opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }], duration: 1200, easing: "ease-in-out", iterations: Infinity },
  fill: { frames: [{ clipPath: "inset(100% 0 0)" }, { clipPath: "inset(0)" }], duration: 900, easing: ease, iterations: 1 },
  sheen: { frames: [{ backgroundPositionX: "-200%" }, { backgroundPositionX: "300%" }], duration: 2800, easing: "cubic-bezier(.45,0,.55,1)", iterations: Infinity },
  pin: { frames: [{ opacity: 0, scale: "0.6" }, { opacity: 1, scale: "none" }], duration: 260, easing: ease, iterations: 1 },
};
function AnimatedPart({ kind, reduced, delay = 0, className, children }: {
  kind: keyof typeof animations; reduced: boolean; delay?: number; className: string; children?: ReactNode;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (reduced || !ref.current?.animate) return;
    const { frames, duration, easing, iterations } = animations[kind];
    const effect = ref.current.animate(frames.map(frame => ({ ...frame, easing })), { duration, delay, iterations, fill: kind === "sheen" ? "none" : "both" });
    return () => effect.cancel();
  }, [kind, reduced, delay]);
  return <span ref={ref} aria-hidden className={className}>{children}</span>;
}

const marks = ["101010101", "010101101", "101111010", "110010011"];
function Mark({ index, reduced }: { index: number; reduced: boolean }) {
  return <span aria-hidden className="grid size-4 shrink-0 grid-cols-3 gap-px p-px">
    {Array.from(marks[index % marks.length], (bit, i) => bit === "1"
      ? <AnimatedPart key={i} kind="pixel" reduced={reduced} delay={(Math.floor(i / 3) + i % 3) * 120} className="rounded-[1px] bg-current" />
      : <span key={i} />)}
  </span>;
}

function layout(files: RepoFile[]) {
  const groups = new Map<string,RepoFile[]>();
  const directories = files.map(file => file.path.slice(0, Math.max(0,file.path.lastIndexOf("/"))) || "/");
  const direct = new Set(directories);
  files.forEach((file, index) => {
    // Fold nested routes into their nearest populated parent, preserving full paths for inspection.
    const dir = directories[index];
    const parent = dir.includes("/") ? dir.slice(0, dir.lastIndexOf("/")) : "";
    const group = direct.has(parent) ? parent : dir;
    const members = groups.get(group) ?? [];
    members.push(file);
    groups.set(group,members);
  });
  const folders = split([...groups].map(([path,items]) => ({ path, lines: weight(items) })), { x:0,y:0,w:100,h:100 });
  const tiles = folders.flatMap(({ file,x,y,w,h }) => {
    const heading = Math.min(h/2, 6.5);
    return split(groups.get(file.path)!, { x,y:y+heading,w,h:h-heading });
  });
  return { folders, tiles };
}
export function RepoMap({ title, branch, files, agents, locale = "zh", className }: RepoMapProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion();
  const [hover, setHover] = useState<string>();
  const [filter, setFilter] = useState<string>();
  const [path, setPath] = useState<string>();
  const refs = useRef(new Map<string,HTMLButtonElement>());
  const selected = files.find(f => f.path === path);
  const detail = files.find(f => f.path === hover) ?? selected;
  const { folders, tiles } = layout(files);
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
  const conflicts = files.filter(f => new Set(f.editors).size > 1).length;
  const changed = files.filter(f => f.editors?.length || f.additions || f.deletions).length;
  return <section aria-label={text("仓库地图","Repository map")} className={cn("forge-surface-card w-full min-w-0 max-w-[720px] text-[13px] leading-5 text-fg-black", className)}
    onKeyDown={e => { if (e.key === "Escape") { setPath(undefined); setHover(undefined); } }}>
    <header className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <FolderLinear size={16} />
      <h3 className={cn("min-w-0 font-medium [overflow-wrap:anywhere]", labelTracking(title))}>{title}</h3>
      {branch && <span className="flex min-w-0 items-center gap-1 rounded-md bg-fg-grey-100 pr-[7px] pl-[5px] text-xs leading-5 font-medium text-fg-grey-700"><ShareLinear size={13} /><span className="truncate">{branch}</span></span>}
      <span className="ml-auto text-xs leading-4 text-fg-grey-700 tabular-nums"><strong className="font-medium text-fg-black">{changed}</strong> / {files.length} {text("个文件已改动","files changed")}</span>
      {conflicts > 0 && <span className="text-xs text-fg-red">{conflicts} {text("冲突","conflicts")}</span>}
    </header>
    <div role="group" aria-label={text("智能体","Agents")} className="mt-2 mb-3.5 flex flex-wrap items-center gap-1.5">
      {agents.map((a,i) => <button key={a.id} type="button" aria-pressed={active === a} onClick={() => setFilter(active === a ? undefined : a.id)}
        className={cn("flex min-h-[26px] max-w-full cursor-pointer items-center gap-1.5 rounded-lg bg-background pr-[5px] pl-1.5 text-xs leading-5 font-medium ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-grey-50 aria-pressed:ring-foreground motion-safe:transition-[background-color,opacity] motion-safe:duration-[160ms,300ms]", active && active !== a && "opacity-60")}>
        <Mark index={i} reduced={reduced} />
        <span className={cn("truncate", labelTracking(a.name))}>{a.name}</span>
        <span className="min-w-[18px] rounded bg-fg-grey-100 px-[5px] text-fg-grey-700 tabular-nums leading-[18px]">{files.filter(f => involved(f,a.id)).length}</span>
      </button>)}
    </div>
    <div className="overflow-auto rounded-[10px] bg-background ring-1 ring-inset ring-fg-grey-200">
      <div className="relative h-[340px] min-w-[42rem] text-xs leading-[18px]">
        {folders.map(({file,x,y,w,h}) => <div key={file.path} className="absolute overflow-hidden rounded-lg border-2 border-background bg-fg-grey-50 px-2 text-fg-grey-700"
          style={{ left:x+"%", top:y+"%", width:w+"%", height:h+"%" }}>
          <div className="truncate pt-px leading-[18px]" title={file.path}>{file.path}</div>
        </div>)}
        {tiles.map(t => {
          const f = t.file;
          const edited = !!(f.editors?.length || f.additions || f.deletions);
          const occupants = agents.filter(agent => agent.path === f.path && (!active || agent === active));
          const live = occupants.length > 0;
          const conflict = new Set(f.editors).size > 1;
          return <button key={f.path} type="button" aria-label={f.path} aria-pressed={selected === f}
            ref={el => { if (el) refs.current.set(f.path,el); else refs.current.delete(f.path); }}
            className={cn("absolute cursor-pointer rounded-lg p-0.5 text-left outline-offset-[-2px] motion-safe:transition-opacity motion-safe:duration-200 focus-visible:opacity-100 aria-pressed:opacity-100",
              active && !involved(f,active.id) && "opacity-35")}
            style={{ top: t.y+"%", left: t.x+"%", width: t.w+"%", height: t.h+"%" }}
            onPointerEnter={e => { if (e.pointerType === "mouse") setHover(f.path); }} onPointerLeave={() => setHover(undefined)}
            onClick={() => setPath(f.path)} onFocus={() => setPath(f.path)}
            onKeyDown={e => {
              if (["ArrowLeft","ArrowRight","ArrowDown","ArrowUp","Home","End"].includes(e.key)) {
                e.preventDefault(); move(t,e.key);
              }
            }}>
            <span style={live && t.h < 21 ? { paddingRight: Math.min(occupants.length, 3) * 18 + 5 } : undefined}
              className={cn("relative flex size-full flex-col overflow-hidden rounded-md border bg-fg-grey-100 px-1.5 py-1 hover:border-foreground motion-safe:transition-colors",
              conflict ? "border-fg-red/50" : edited ? "border-fg-grey-400" : "border-fg-grey-200",
              selected === f && "ring-1 ring-inset ring-foreground")}>
              {edited && <AnimatedPart kind="fill" reduced={reduced} className={cn("absolute inset-0 border-b-[3px]", conflict ? "border-fg-red/50 bg-fg-red/5" : "border-fg-grey-400 bg-foreground/[.025]")} />}
              {live && <AnimatedPart kind="sheen" reduced={reduced} className="absolute inset-0 bg-[linear-gradient(110deg,transparent_35%,var(--background)_50%,transparent_65%)] bg-size-[200%_100%] opacity-50" />}
              <span className="relative truncate font-medium">{f.path.split("/").at(-1)}</span>
              {t.h >= 13 && t.w >= 8 && (edited ? <span className="relative truncate tabular-nums"><span className="text-fg-green-700">+{f.additions ?? 0}</span> <span className="text-fg-red">−{f.deletions ?? 0}</span></span>
                : <span className="relative truncate text-fg-grey-700">{f.lines} {text("行","lines")}</span>)}
            </span>
          </button>;
        })}
        {agents.map((agent,i) => {
          const target = tiles.find(t => t.file.path === agent.path);
          if (!target || (active && agent !== active)) return null;
          const peers = active ? 0 : agents.slice(0,i).filter(a => a.path === agent.path).length;
          const count = active ? 1 : agents.filter(a => a.path === agent.path).length;
          const compact = target.h < 21;
          const spacing = Math.min(18, Math.max(0, (target.w * 6.72 - 24) / Math.max(1, count - 1)));
          // Use the free space below the filename and diff, or reserve a side gutter in short tiles.
          const left = compact ? "calc(" + (target.x + target.w) + "% - " + (14 + peers * spacing) + "px)"
            : "calc(" + (target.x + target.w / 2) + "% + " + (peers - (count - 1) / 2) * spacing + "px)";
          const top = compact ? (target.y + target.h / 2) + "%" : "calc(" + (target.y + target.h / 2) + "% + 20px)";
          return <span key={agent.id} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 motion-safe:transition-[left,top] motion-safe:duration-500"
            style={{ left, top }}>
            <AnimatedPart kind="pin" reduced={reduced} className="grid size-5 place-items-center rounded-md bg-background/90 shadow-sm">
              <Mark index={i} reduced={reduced} />
            </AnimatedPart>
            <span className="sr-only">{agent.name} · {agent.path}</span>
          </span>;
        })}
      </div>
    </div>
    {detail && <div role="status" className="mt-2 flex flex-wrap items-center gap-x-2 break-all text-fg-grey-700">
      <strong className="font-medium text-fg-black">{detail.path}</strong> · {detail.lines} {text("行","lines")} · +{detail.additions ?? 0} −{detail.deletions ?? 0}
      <span>{agents.filter(a => involved(detail,a.id)).map(a => a.name).join(" · ")}</span>
    </div>}
  </section>;
}
