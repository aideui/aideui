"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../../internal/motion";

type Edge = { lane?: number; from: string; to: string; color: string; revision?: string | number; active?: boolean; horizontal?: boolean | "auto"; reverse?: boolean; trace?: boolean };
type Path = { from: string; to: string; d: string };

// A newly mounted SMIL animation otherwise uses the original SVG document start time.
function start(animation: SVGAnimationElement | null) {
  animation?.beginElement?.();
}

// Workbench connections carry a short trail whose speed follows the measured path.
function WorkbenchSignal({d}: {d:string}) {
  const group = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const segments = group.current?.querySelectorAll("path");
    const length = segments?.[0]?.getTotalLength?.();
    if (!segments || !length || !segments[0]?.animate) return;
    const animations = Array.from(segments,(path,index)=>{
      const dash=9*(index+1);
      path.setAttribute("visibility","visible");
      path.setAttribute("stroke-dasharray",dash+" "+(length+144));
      return path.animate?.([{strokeDashoffset:String(dash)},{strokeDashoffset:String(dash-length-72)}],
        {duration:Math.max(600,length*4),iterations:Infinity,easing:"cubic-bezier(.45,0,.25,1)"});
    });
    return ()=>animations.forEach(animation=>animation?.cancel());
  },[d]);
  return <g ref={group} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    {Array.from({length:8},(_,index)=><path key={index} d={d} visibility="hidden" strokeOpacity={.25-index*.028}/>)}
  </g>;
}

/** Sibling overlay shared by the activity rail, project board and crew tree. */
export function AgentLinks({ edges, durationMs = 720, rail = false, horizontal = false, elbows = false, relay = false, fleet = false, ports = false, tree = false, branches = false, desk = false, workbench = false }: { edges: Edge[]; durationMs?: number; rail?: boolean; horizontal?: boolean; elbows?: boolean; relay?: boolean; fleet?: boolean; ports?: boolean; tree?: boolean; branches?: boolean; desk?: boolean; workbench?: boolean }) {
  const marker = useId();
  const duration = `${durationMs / 1000}s`;
  const svg = useRef<SVGSVGElement>(null);
  const [paths, setPaths] = useState<Path[]>([]);
  const reduced = useReducedMotion();
  const topology = JSON.stringify(edges.map(edge => [edge.from, edge.to, edge.horizontal ?? horizontal, edge.lane]));
  useLayoutEffect(() => {
    const root = svg.current?.parentElement;
    if (!root) return;
    const pairs: [string, string, boolean | "auto", number | null][] = JSON.parse(topology);
    const nodes = new Map(Array.from(root.querySelectorAll<HTMLElement>("[data-link-node]"), node => [node.dataset.linkNode!, node]));
    const draw = () => {
      // DOM rects include ancestor transforms. Paths and routing thresholds use SVG units.
      const matrix = svg.current?.getScreenCTM?.();
      const scaleX = Math.abs(matrix?.a ?? 1) || 1;
      const scaleY = Math.abs(matrix?.d ?? 1) || 1;
      function bounds(node: Element) {
        const rect = node.getBoundingClientRect();
        return {
          left: rect.left / scaleX, right: rect.right / scaleX, width: rect.width / scaleX,
          top: rect.top / scaleY, bottom: rect.bottom / scaleY, height: rect.height / scaleY,
        };
      }
      const base = bounds(root);
      setPaths(pairs.flatMap(([from, to, across, lane], index) => {
        const source = nodes.get(from);
        const target = nodes.get(to);
        if (!source || !target) return [];
        const a = bounds(source);
        const b = bounds(target);
        if (branches && (base.width < 560 || across)) {
          const x=b.left-base.left-12, y=a.bottom-base.top;
          const v=b.top-base.top+b.height/2;
          return [{from,to,d:`M${x} ${y} V${v-6} q0 6 6 6 h6`}];
        }
        if ((tree && base.width < 704) || across === true || across === "auto" && !(b.top >= a.bottom && b.left < a.right && b.right > a.left)) {
          // Quoted text connects at the margin, so paths do not cover adjacent words.
          const margin = source.closest("[data-link-margin]");
          const x = (margin ? bounds(margin).right : a.right) - base.left;
          const y = a.top - base.top + (ports && !desk && !branches ? 26 : a.height / 2);
          const u = b.left - base.left;
          const v = b.top - base.top + (fleet ? 22 : ports && !desk && !branches ? 26 : b.height / 2);
          if (u < x) {
            const left = b.left - base.left - 12;
            return [{ from, to, d: `M${left} ${a.bottom - base.top} V${v - 6} Q${left} ${v} ${left + 6} ${v} H${u}` }];
          }
          const mid = (x + u) / 2;
          if (fleet) {
            const r = Math.min(7, Math.abs(v-y)/2, (u-x)/4);
            const dy = Math.sign(v-y)*r;
            return [{ from, to, d: `M${x} ${y} H${mid-r} Q${mid} ${y} ${mid} ${y+dy} V${v-dy} Q${mid} ${v} ${mid+r} ${v} H${u}` }];
          }
          return [{ from, to, d: `M${x} ${y} C${mid} ${y} ${mid} ${v} ${u} ${v}` }];
        }
        const tools = desk ? pairs.filter(([parent,,horizontal])=>parent===from && !horizontal) : [];
        const position = tools.findIndex(([,target])=>target===to);
        const port = tools.length>1 ? (position/(tools.length-1)-.5)*Math.min(150,a.width/2) : 0;
        const x = a.left - base.left + a.width / 2 + (desk ? port : ports && !branches ? Math.sign(b.left + b.width / 2 - a.left - a.width / 2) * Math.min(64, a.width / 4) : 0);
        const y = a.bottom - base.top - (rail ? a.height / 2 : 0);
        const u = b.left - base.left + b.width / 2;
        const v = b.top - base.top + (rail ? b.height / 2 : 0);
        const mid = (y + v) / 2;
        if (workbench) {
          if (Math.abs(u-x)<12) return [{from,to,d:`M${u} ${y} V${v}`}];
          const radius=Math.min(10,Math.abs(u-x)/2,Math.abs(v-y)/2);
          const r=Math.sign(u-x)*radius;
          return [{from,to,d:`M${x} ${y} V${mid-radius} Q${x} ${mid} ${x+r} ${mid} H${u-r} Q${u} ${mid} ${u} ${mid+radius} V${v}`}];
        }
        if ((tree || relay || branches || desk) && x !== u) {
          const r = Math.sign(u - x) * Math.min(6,Math.abs(u-x)/2);
          return [{ from,to,d: `M${x} ${y} V${mid-6} Q${x} ${mid} ${x+r} ${mid} H${u-r} Q${u} ${mid} ${u} ${mid+6} V${v}` }];
        }
        if (rail && x !== u) {
          const stem = Math.min(12,(v-y)/4);
          return [{ from,to,d: `M${x} ${y} V${y+stem} C${x} ${y+stem*2} ${u} ${y+stem} ${u} ${y+stem*2} V${v}` }];
        }
        if (elbows && x !== u) {
          const r = Math.min(6, Math.abs(u - x) / 2, Math.abs(mid - y));
          const dx = Math.sign(u - x) * r;
          const level = lane != null ? y + (v-y) * lane : ports ? mid : mid + (index % 3 - 1) * 12;
          return [{ from, to, d: `M${x} ${y} V${level-r} Q${x} ${level} ${x+dx} ${level} H${u-dx} Q${u} ${level} ${u} ${level+r} V${v}` }];
        }
        return [{ from, to, d: `M${x} ${y} C${x} ${mid} ${u} ${mid} ${u} ${v}` }];
      }));
    };
    draw();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(draw);
    observer.observe(root);
    nodes.forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [topology, rail, horizontal, elbows, relay, fleet, ports, tree, branches, desk, workbench]);
  return (
    <svg ref={svg} aria-hidden="true" className={"pointer-events-none absolute inset-0 size-full overflow-visible" + (desk ? " @max-[720px]:hidden" : elbows ? " @max-[640px]:hidden" : relay ? " @max-[620px]:hidden" : "")}>
      {ports && <defs>
        <marker id={marker} markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" refX="4.5" refY="4.5">
          <circle cx="4.5" cy="4.5" r="3.25" stroke="context-stroke" strokeWidth="1.5" fill="var(--background)" />
        </marker>
      </defs>}
      {paths.map(({ from, to, d }, index) => {
        const edge = edges[index];
        if (!edge || edge.from !== from || edge.to !== to) return null;
        const spark = !reduced && edge.revision !== undefined;
        return (
          <g key={JSON.stringify([from, to, workbench ? null : edge.revision])} className={edge.color + (workbench ? " motion-safe:transition-colors motion-safe:duration-300" : elbows ? " motion-safe:transition-opacity motion-safe:duration-200" : "")} opacity={edge.active === false ? 0.16 : 1}>
            <path d={d} strokeDasharray={edge.lane != null ? 1 : undefined}
              className={edge.lane == null ? undefined : spark ? "motion-safe:transition-[stroke,stroke-width,stroke-opacity] motion-safe:duration-200" : "motion-safe:animate-[forge-check-draw_700ms_cubic-bezier(.32,.72,.24,1)_both] motion-safe:transition-[stroke,stroke-width,stroke-opacity] motion-safe:duration-200"}
              markerStart={ports ? `url(#${marker})` : undefined} markerEnd={ports ? `url(#${marker})` : undefined} stroke="currentColor" strokeOpacity={workbench ? edge.active ? .45 : .38 : edge.active ? 1 : 0.55} strokeWidth={workbench ? 1.5 : edge.active ? 2 : 1.4} fill="none" pathLength={1}>
              {spark && !workbench && !edge.reverse && <animate ref={start} begin="indefinite" attributeName="stroke-dasharray" values="0 1;1 0" dur={duration} />}
            </path>
            {edge.trace && !reduced && <path d={d} pathLength={1} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeDasharray=".06 2">
              {/* Sweep toward the owner for 1.4s, then hold off the path for 0.9s. */}
              <animate ref={start} begin="indefinite" attributeName="stroke-dashoffset" values="-1;.06;.06" keyTimes="0;0.608696;1" calcMode="spline" keySplines=".65 0 .35 1;0 0 1 1" dur="2.3s" repeatCount="indefinite" />
            </path>}
            {spark && workbench && <WorkbenchSignal key={edge.revision} d={d}/> }
            {spark && !workbench && <circle r="3" fill="currentColor" opacity="0">
              <animate ref={start} begin="indefinite" attributeName="opacity" values="0;1;1;0" dur={duration} />
              <animateMotion ref={start} begin="indefinite" path={d} keyPoints={edge.reverse ? "1;0" : undefined} keyTimes={edge.reverse ? "0;1" : undefined} calcMode={edge.reverse ? "linear" : undefined} dur={duration} />
            </circle>}
          </g>
        );
      })}
    </svg>
  );
}
