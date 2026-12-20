"use client";
import { useRef, useState, useEffect, type ReactNode } from "react";
import { Button, cn } from "@aideui/core";

export interface TestimonialWallProps {
  title?: string;
  reviews?: { name: string; role: string; quote: string; stars?: number }[];
}
const samples = [
  ["林一", "设计负责人", "以前每次交付都要解释表格里的空状态，现在直接把页面发给开发就够了。"],
  ["任安", "产品经理", "评审时切换到手机宽度，大家马上发现筛选条件占了半屏。当天就改好了。"],
  ["周宁", "前端工程师", "复制到项目里，只需要替换请求方法。"],
  ["徐禾", "产品设计师", "把客户的长名称放进去试了一遍，列表和详情都能看清楚。"],
  ["苏南", "运营主管", "导出之前能核对筛选范围，周报终于不用反复返工。"],
  ["陆遥", "研发经理", "从原型到上线一直用同一套组件，连深色主题也省下了不少调整时间。"],
  ["陶林", "独立开发者", "我最常用的是带键盘操作的命令面板。"],
  ["温玥", "项目经理", "打开工作台就知道今天还有哪些单据需要我确认。"],
  ["方知", "测试工程师", "每个表单都有失败和重试状态，写用例时少了很多猜测。"],
].map(([name, role, quote], i) => ({ name, role, quote, stars: i % 3 === 1 ? undefined : 5 }));
export function TestimonialWall({ title = "团队怎么说", reviews = samples }: TestimonialWallProps) {
  const [paused, pause] = useState(false);
  const [count, setCount] = useState(1);
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!grid.current || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([e]) =>
      setCount(e.contentRect.width >= 800 ? 3 : e.contentRect.width >= 520 ? 2 : 1),
    );
    observer.observe(grid.current);
    return () => observer.disconnect();
  }, []);
  return (
    <section aria-label="用户评价墙" className="mx-auto max-w-5xl rounded-xl bg-fg-grey-50 p-4 text-center">
      <h2 className="my-5 text-2xl font-semibold">{title}</h2>
      <div
        ref={grid}
        className="grid gap-3 text-left"
        style={{ gridTemplateColumns: "repeat(" + Math.min(count, reviews.length || 1) + ", minmax(0,1fr))" }}
      >
        {Array.from({ length: Math.min(count, reviews.length) }, (_, i) => (
          <Rail
            key={i}
            paused={paused}
            vertical
            speed={[22, -19, 26][i]}
            offset={[0.05, 0.25, 0.45][i]}
            items={reviews
              .filter((_, j) => j % count === i)
              .map((r) => (
                <figure
                  key={r.name}
                  className="rounded-xl border border-fg-grey-100 bg-background p-5 text-sm shadow-sm"
                >
                  {r.stars && (
                    <span aria-label={r.stars + " 星"} className="text-xs tracking-widest text-fg-grey-600">
                      {"★".repeat(Math.max(0, Math.min(5, r.stars)))}
                    </span>
                  )}
                  <blockquote className="my-3 leading-6">{r.quote}</blockquote>
                  <figcaption className="flex items-center gap-2">
                    <span aria-hidden className="grid size-8 place-items-center rounded-full bg-fg-grey-100">
                      {r.name[0]}
                    </span>
                    <div>
                      <strong>{r.name}</strong>
                      <p className="text-xs text-fg-grey-600">{r.role}</p>
                    </div>
                  </figcaption>
                </figure>
              ))}
          />
        ))}
      </div>
      <Button size="sm" variant="secondary" className="mt-4" onClick={() => pause(!paused)}>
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
