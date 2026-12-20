"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../../internal/motion";

type Edge = { from: string; to: string; color: string; revision?: string | number; active?: boolean; horizontal?: boolean; reverse?: boolean };
type Path = { from: string; to: string; d: string };

// A newly mounted SMIL animation otherwise uses the original SVG document start time.
function start(animation: SVGAnimationElement | null) {
  animation?.beginElement?.();
}

/** Sibling overlay shared by the activity rail, project board and crew tree. */
export function AgentLinks({ edges, rail = false, horizontal = false }: { edges: Edge[]; rail?: boolean; horizontal?: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const [paths, setPaths] = useState<Path[]>([]);
  const reduced = useReducedMotion();
  const topology = JSON.stringify(edges.map(edge => [edge.from, edge.to, edge.horizontal ?? horizontal]));
  useLayoutEffect(() => {
    const root = svg.current?.parentElement;
    if (!root) return;
    const pairs: [string, string, boolean][] = JSON.parse(topology);
    const nodes = new Map(Array.from(root.querySelectorAll<HTMLElement>("[data-link-node]"), node => [node.dataset.linkNode!, node]));
    const draw = () => {
      const base = root.getBoundingClientRect();
      setPaths(pairs.flatMap(([from, to, across]) => {
        const a = nodes.get(from)?.getBoundingClientRect();
        const b = nodes.get(to)?.getBoundingClientRect();
        if (!a || !b) return [];
        if (across) {
          // Quoted text connects at the margin, so paths do not cover adjacent words.
          const margin = nodes.get(from)?.closest("[data-link-margin]");
          const x = (margin?.getBoundingClientRect().right ?? a.right) - base.left;
          const y = a.top - base.top + a.height / 2;
          const u = b.left - base.left;
          const v = b.top - base.top + b.height / 2;
          if (u < x) {
            const left = b.left - base.left - 12;
            return [{ from, to, d: `M${left} ${a.bottom - base.top} V${v - 6} Q${left} ${v} ${left + 6} ${v} H${u}` }];
          }
          const mid = (x + u) / 2;
          return [{ from, to, d: `M${x} ${y} C${mid} ${y} ${mid} ${v} ${u} ${v}` }];
        }
        const x = a.left - base.left + a.width / 2;
        const y = a.bottom - base.top - (rail ? a.height / 2 : 0);
        const u = b.left - base.left + b.width / 2;
        const v = b.top - base.top + (rail ? b.height / 2 : 0);
        const mid = (y + v) / 2;
        return [{ from, to, d: `M${x} ${y} C${x} ${mid} ${u} ${mid} ${u} ${v}` }];
      }));
    };
    draw();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(draw);
    observer.observe(root);
    nodes.forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [topology, rail, horizontal]);
  return (
    <svg ref={svg} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
      {paths.map(({ from, to, d }, index) => {
        const edge = edges[index];
        if (!edge || edge.from !== from || edge.to !== to) return null;
        const spark = !reduced && edge.revision !== undefined;
        return (
          <g key={JSON.stringify([from, to, edge.revision])} className={edge.color} opacity={edge.active === false ? 0.16 : 1}>
            <path d={d} stroke="currentColor" strokeOpacity={edge.active ? 1 : 0.55} strokeWidth={edge.active ? 2 : 1.4} fill="none" pathLength={1}>
              {spark && !edge.reverse && <animate ref={start} begin="indefinite" attributeName="stroke-dasharray" values="0 1;1 0" dur="0.72s" />}
            </path>
            {spark && <circle r="3" fill="currentColor" opacity="0">
              <animate ref={start} begin="indefinite" attributeName="opacity" values="0;1;1;0" dur="0.72s" />
              <animateMotion ref={start} begin="indefinite" path={d} keyPoints={edge.reverse ? "1;0" : undefined} keyTimes={edge.reverse ? "0;1" : undefined} calcMode={edge.reverse ? "linear" : undefined} dur="0.72s" />
            </circle>}
          </g>
        );
      })}
    </svg>
  );
}
