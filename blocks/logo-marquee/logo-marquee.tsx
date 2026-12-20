"use client";
import { useRef, useState, useEffect, type ReactNode } from "react";
import { Button, cn } from "@aideui/core";

export interface LogoMarqueeProps {
  title?: string;
  logos?: ReactNode[];
}
const logosDefault = [
  "云栖",
  "栖木",
  "山澜",
  "知行",
  "远航",
  "北杉",
  "岛屿",
  "无界",
  "观星",
  "森野",
  "轻舟",
  "溪石",
].map((name, i) => (
  <span
    key={name}
    className={cn(
      "flex items-center gap-2 whitespace-nowrap text-xl font-semibold",
      ["text-fg-blue", "text-fg-violet-500", "text-fg-green-500"][i % 3],
    )}
  >
    <svg aria-hidden className="size-7" viewBox="0 0 24 24" fill="currentColor">
      <g transform={"rotate(" + i * 30 + " 12 12)"}>
        {Array.from({ length: 3 + (i % 4) }, (_, j) => (
          <rect
            key={j}
            transform={"rotate(" + (j * 360) / (3 + (i % 4)) + " 12 12)"}
            x="9"
            y="1"
            width="6"
            height="10"
            rx={i % 4}
          />
        ))}
      </g>
    </svg>
    {name}
  </span>
));
export function LogoMarquee({ title = "合作团队", logos = logosDefault }: LogoMarqueeProps) {
  const [paused, pause] = useState(false);
  const mid = Math.ceil(logos.length / 2);
  return (
    <section aria-label="品牌滚动条" className="mx-auto max-w-5xl py-12 text-center">
      <h2 className="mb-4 text-sm text-fg-grey-600">{title}</h2>
      <Rail items={logos.slice(0, mid)} speed={32} paused={paused} />
      {mid < logos.length && <Rail items={logos.slice(mid)} speed={-28} offset={0.16} paused={paused} />}
      <Button size="sm" variant="secondary" className="mt-6" onClick={() => pause(!paused)}>
        {paused ? "继续滚动" : "暂停滚动"}
      </Button>
    </section>
  );
}
function Rail({
  items,
  vertical = false,
  speed,
  offset = 0,
  paused,
}: {
  items: ReactNode[];
  vertical?: boolean;
  speed: number;
  offset?: number;
  paused: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const position = useRef<number | null>(null);
  useEffect(() => {
    const node = track.current;
    if (!node || !node.firstElementChild) return;
    const group = node.firstElementChild as HTMLElement;
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let length = 0,
      frame = 0,
      last = 0,
      velocity = 0,
      hover = false,
      focused = false,
      visible = true;
    let drag: { id: number; x: number; t: number } | undefined;
    function draw() {
      if (!length) return;
      const p = position.current ?? 0;
      position.current = ((p % length) + length) % length;
      node!.style.transform = vertical
        ? "translateY(" + -position.current + "px)"
        : "translateX(" + -position.current + "px)";
    }
    function measure() {
      const size = vertical ? group.offsetHeight : group.offsetWidth;
      position.current = length ? ((position.current ?? 0) * size) / length : (position.current ?? size * offset);
      length = size;
      draw();
    }
    function tick(t: number) {
      frame = 0;
      const dt = Math.min(50, t - (last || t));
      last = t;
      const target = hover ? 0 : speed;
      velocity += (target - velocity) * (1 - Math.exp(-dt / 135));
      position.current = (position.current ?? 0) + (velocity * dt) / 1000;
      draw();
      if (!hover || Math.abs(velocity) > 0.3) frame = window.requestAnimationFrame(tick);
    }
    function resume() {
      if (frame) window.cancelAnimationFrame(frame);
      last = 0;
      frame = 0;
      if (!paused && !motion?.matches && visible && !document.hidden && !focused && !drag)
        frame = window.requestAnimationFrame(tick);
    }
    function enter() {
      hover = true;
      resume();
    }
    function leave() {
      hover = false;
      resume();
    }
    function focus(e: FocusEvent) {
      const card = e.target as HTMLElement;
      focused = true;
      resume();
      position.current = vertical ? card.offsetTop : card.offsetLeft;
      draw();
    }
    function blur() {
      focused = false;
      resume();
    }
    const point = (e: PointerEvent) => (vertical ? e.clientY : e.clientX);
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0) return;
      e.preventDefault();
      if (e.isTrusted) node!.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: point(e), t: e.timeStamp };
      velocity = 0;
      resume();
    }
    function move(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return;
      const delta = drag.x - point(e);
      velocity = Math.max(-800, Math.min(800, (delta * 1000) / Math.max(16, e.timeStamp - drag.t)));
      position.current = (position.current ?? 0) + delta;
      drag.x = point(e);
      drag.t = e.timeStamp;
      draw();
    }
    function up(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return;
      if (e.timeStamp - drag.t > 100 || e.type === "pointercancel") velocity = 0;
      drag = undefined;
      resume();
    }
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    const view =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            resume();
          });
    observer?.observe(group);
    view?.observe(node.parentElement!);
    measure();
    resume();
    node.addEventListener("pointerenter", enter);
    node.addEventListener("pointerleave", leave);
    node.addEventListener("focusin", focus);
    node.addEventListener("focusout", blur);
    node.addEventListener("pointerdown", down);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerup", up);
    node.addEventListener("pointercancel", up);
    node.addEventListener("lostpointercapture", up);
    motion?.addEventListener?.("change", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      observer?.disconnect();
      view?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      node.removeEventListener("pointerenter", enter);
      node.removeEventListener("pointerleave", leave);
      node.removeEventListener("focusin", focus);
      node.removeEventListener("focusout", blur);
      node.removeEventListener("pointerdown", down);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", up);
      node.removeEventListener("pointercancel", up);
      node.removeEventListener("lostpointercapture", up);
      motion?.removeEventListener?.("change", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [vertical, offset, speed, paused, items.length]);
  return (
    <div
      className={cn(
        "min-w-0 overflow-clip",
        vertical
          ? "h-[28rem] [mask-image:linear-gradient(transparent,black_10%,black_90%,transparent)]"
          : "[mask-image:linear-gradient(to_right,transparent,black_9%,black_91%,transparent)]",
        "focus-within:[mask-image:none]",
      )}
    >
      <div
        ref={track}
        className={cn(
          "relative flex cursor-grab select-none active:cursor-grabbing",
          vertical ? "touch-pan-x flex-col" : "touch-pan-y",
        )}
      >
        {[0, 1].map((copy) => (
          <div
            key={copy}
            aria-hidden={copy ? true : undefined}
            className={cn(
              "flex shrink-0 justify-around",
              vertical ? "min-h-[28rem] flex-col gap-3 pb-3" : "min-w-full items-center gap-12 py-4 pr-12",
            )}
          >
            {items.map((item, i) => (
              <div
                key={i}
                tabIndex={copy ? -1 : 0}
                className={cn(
                  "rounded-xl outline-offset-[-2px]",
                  !vertical &&
                    "opacity-65 grayscale hover:opacity-100 hover:grayscale-0 focus-visible:opacity-100 focus-visible:grayscale-0 motion-safe:transition-all motion-safe:hover:-translate-y-1",
                )}
              >
                {item}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
