"use client";
import { NativeInput, NativeSelect, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useState, useEffect, useRef, type PointerEvent } from "react";
import { Button, cn } from "@aideui/core";
import { AgentScreen, Mark } from "../_screen";
const palette = ["上传资料", "读取项目", "智能分析", "条件分支", "生成报告", "发送提醒", "写入确认", "整理表格"];
type Point = { x: number; y: number };
type Step = Point & { id: number; name: string; kind: number; config: string };
type Edge = [number, number];
type Drag = { start: Point; kind: number; origin?: Step; wire?: number; pointer: number };
const seed: Step[] = [
  { id: 0, kind: 0, name: "上传商业计划书", config: "项目资料夹", x: 200, y: 42 },
  { id: 1, kind: 1, name: "读取项目", config: "青山科技", x: 200, y: 174 },
  { id: 2, kind: 2, name: "智能分析", config: "提取风险与财务要点", x: 200, y: 306 },
  { id: 3, kind: 4, name: "生成报告", config: "尽调初稿", x: 70, y: 452 },
  { id: 4, kind: 6, name: "写入确认", config: "等待项目负责人确认", x: 330, y: 452 },
];
const links: Edge[] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [2, 4],
];
const place = (x: number, y: number) => ({
  x: Math.max(12, Math.min(1068, Math.round(x))),
  y: Math.max(16, Math.min(1080, Math.round(y))),
});
function order(nodes: Step[], edges: Edge[]) {
  const ids: number[] = [];
  while (ids.length < nodes.length) {
    const next = nodes.find((n) => !ids.includes(n.id) && edges.every(([a, b]) => b !== n.id || ids.includes(a)));
    if (!next) break;
    ids.push(next.id);
  }
  return ids;
}
function curve(a: Step, b: Point) {
  const mid = (a.y + 86 + b.y) / 2;
  return (
    "M" +
    (a.x + 100) +
    " " +
    (a.y + 86) +
    " C" +
    (a.x + 100) +
    " " +
    mid +
    " " +
    b.x +
    " " +
    mid +
    " " +
    b.x +
    " " +
    b.y
  );
}
const ms = (id: number) => 11 + ((id * 37) % 140);
type Run = { number: number; steps: Step[]; done: number; stopped: boolean };
export default function Builder() {
  const [nodes, set] = useState(seed),
    [edges, link] = useState(links),
    [id, select] = useState<number>();
  const [runs, record] = useState<Run[]>([]),
    [error, warn] = useState("");
  const [source, connect] = useState<number>(),
    [cursor, move] = useState<Point>();
  const drag = useRef<Drag | null>(null),
    serial = useRef(5),
    board = useRef<HTMLDivElement>(null);
  const current = nodes.find((n) => n.id === id),
    origin = nodes.find((n) => n.id === source);
  const run = runs[0],
    active = run && !run.stopped ? run.steps[run.done] : undefined;
  const target =
    cursor && nodes.find((n) => n.id !== source && Math.hypot(n.x + 100 - cursor.x, n.y - cursor.y) < 34);
  function focus(n: Step) {
    const el = board.current;
    if (el) {
      el.scrollLeft = n.x + 100 - el.clientWidth / 2;
      el.scrollTop = n.y + 43 - el.clientHeight / 2;
    }
  }
  useEffect(() => {
    const el = board.current;
    if (el) el.scrollLeft = 300 - el.clientWidth / 2;
  }, []);
  useEffect(() => {
    if (!active) return;
    focus(active);
    const timer = window.setTimeout(
      () => record((prev) => prev.map((r, i) => (i || r.stopped ? r : { ...r, done: r.done + 1 }))),
      1300,
    );
    return () => window.clearTimeout(timer);
  }, [active]);
  function test() {
    const sequence = order(nodes, edges);
    if (sequence.length !== nodes.length || nodes.some((n) => n.id !== 0 && !edges.some(([, b]) => b === n.id)))
      return warn("请从触发节点连接所有步骤");
    if (nodes.some((n) => !n.name.trim() || !n.config.trim())) return warn("请填写节点名称和配置");
    warn("");
    select(undefined);
    connect(undefined);
    move(undefined);
    record(
      [
        {
          number: (run?.number ?? 0) + 1,
          steps: sequence.map((i) => nodes.find((n) => n.id === i)!),
          done: 0,
          stopped: false,
        },
        ...runs,
      ].slice(0, 10),
    );
  }
  function pair(a: number, b: number) {
    const next: Edge[] = [...edges, [a, b]];
    connect(undefined);
    move(undefined);
    if (
      a === b ||
      b === 0 ||
      edges.some(([from, to]) => from === a && to === b) ||
      order(nodes, next).length < nodes.length
    )
      return warn("无法连接，请检查重复连线、触发节点或循环");
    link(next);
    warn("");
  }
  function add(kind: number, p?: Point) {
    const last = nodes.reduce((a, b) => (a.y > b.y ? a : b));
    const n = {
      id: serial.current++,
      kind,
      name: palette[kind],
      config: "当前项目",
      ...place(p ? p.x - 100 : last.x, p ? p.y - 43 : last.y + 138),
    };
    set([...nodes, n]);
    select(n.id);
    warn("");
    focus(n);
  }
  function point(e: PointerEvent) {
    const el = board.current!,
      r = el.getBoundingClientRect();
    return { x: e.clientX - r.left + el.scrollLeft, y: e.clientY - r.top + el.scrollTop };
  }
  function begin(e: PointerEvent, kind: number, node?: Step, wire?: number) {
    if (active || drag.current || e.button !== 0 || !e.isPrimary) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { start: point(e), kind, origin: node, wire, pointer: e.pointerId };
    if (wire !== undefined) {
      connect(wire);
      move(point(e));
    }
  }
  function motion(e: PointerEvent) {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointer) return;
    const p = point(e);
    if (Math.hypot(p.x - d.start.x, p.y - d.start.y) < 5) return;
    if (d.wire !== undefined) move(p);
    else if (d.origin) {
      const n = d.origin;
      set(
        nodes.map((v) => (v.id === n.id ? { ...n, ...place(n.x + p.x - d.start.x, n.y + p.y - d.start.y) } : v)),
      );
    }
  }
  function finish(e: PointerEvent) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    drag.current = null;
    const p = point(e),
      r = board.current!.getBoundingClientRect();
    if (Math.hypot(p.x - d.start.x, p.y - d.start.y) < 5) {
      move(undefined);
      return;
    }
    if (d.wire !== undefined) {
      const dest = nodes.find((n) => Math.hypot(n.x + 100 - p.x, n.y - p.y) < 34);
      if (dest) pair(d.wire, dest.id);
      else {
        move(undefined);
        connect(undefined);
      }
    } else if (
      !d.origin &&
      e.clientX >= r.left &&
      e.clientX <= r.right &&
      e.clientY >= r.top &&
      e.clientY <= r.bottom
    )
      add(d.kind, p);
  }
  function patch(values: Partial<Step>) {
    set(nodes.map((n) => (n.id === id ? { ...n, ...values } : n)));
    warn("");
  }
  const [dragged, mark] = useState(false);
  function release(e: PointerEvent) {
    const d = drag.current;
    if (d) {
      const p = point(e);
      mark(Math.hypot(p.x - d.start.x, p.y - d.start.y) >= 5);
    }
    finish(e);
  }
  return (
    <AgentScreen
      slug="workflow-builder"
      tools={
        <Button
          size="sm"
          onClick={() => (active ? record(runs.map((r, i) => (i ? r : { ...r, stopped: true }))) : test())}
        >
          {active ? "停止测试" : "开始测试"}
        </Button>
      }
      onClose={current ? () => select(undefined) : undefined}
      detailLabel="节点设置"
      detail={
        current && (
          <div className="space-y-4">
            <label className="block">
              节点名称
              <NativeInput
                aria-label="节点名称"
                className="mt-2 w-full rounded-lg bg-fg-grey-50 p-2"
                maxLength={50}
                value={current.name}
                onChange={(e) => patch({ name: e.target.value })}
              />
            </label>
            <label className="block">
              配置
              <NativeTextArea
                aria-label="节点配置"
                className="mt-2 w-full rounded-lg bg-fg-grey-50 p-2"
                rows={3}
                value={current.config}
                onChange={(e) => patch({ config: e.target.value })}
              />
            </label>
            <h3>后续节点</h3>
            {edges
              .filter(([a]) => a === id)
              .map(([, b]) => (
                <Button variant="unstyled"
                  key={b}
                  type="button"
                  className="block cursor-pointer break-all text-left"
                  onClick={() => link(edges.filter(([x, y]) => x !== id || y !== b))}
                >
                  断开 · {nodes.find((n) => n.id === b)?.name}
                </Button>
              ))}
            <NativeSelect
              aria-label="连接到"
              value=""
              className="w-full rounded-md bg-fg-grey-50 p-2"
              onChange={(e) => pair(current.id, +e.target.value)}
            >
              <option disabled value="">
                连接到…
              </option>
              {nodes
                .filter((n) => n.id !== 0 && n.id !== id)
                .map((n) => (
                  <option value={n.id} key={n.id}>
                    {n.name}
                  </option>
                ))}
            </NativeSelect>
            {error && (
              <p role="alert" className="text-fg-red">
                {error}
              </p>
            )}
            {current.id !== 0 && (
              <Button
                variant="secondary"
                onClick={() => {
                  set(nodes.filter((n) => n !== current));
                  link(edges.filter((edge) => !edge.includes(current.id)));
                  select(undefined);
                  connect(undefined);
                  warn("");
                }}
              >
                删除节点
              </Button>
            )}
          </div>
        )
      }
    >
      <div
        className="flex h-full flex-col"
        onPointerMove={motion}
        onPointerUp={release}
        onPointerCancel={() => {
          drag.current = null;
          move(undefined);
          connect(undefined);
        }}
      >
        <div className="flex min-h-64 flex-1 flex-col @[650px]:flex-row">
          <div className="flex shrink-0 gap-2 overflow-auto border-fg-grey-100 p-3 @[650px]:w-40 @[650px]:flex-col @[650px]:border-r">
            <h2 className="hidden p-2 font-semibold @[650px]:block">节点</h2>
            {palette.map(
              (name, kind) =>
                kind > 0 && (
                  <Button variant="unstyled"
                    key={name}
                    data-palette={kind}
                    type="button"
                    disabled={!!active}
                    onPointerDown={(e) => begin(e, kind)}
                    onClick={(e) => {
                      if (!e.detail || !dragged) add(kind);
                    }}
                    className="flex shrink-0 cursor-grab touch-pan-x @[650px]:touch-none items-center gap-2 rounded-lg p-1 text-left text-xs hover:bg-fg-grey-50"
                  >
                    <Mark name={name} tone={kind % 4} />
                    {name}
                  </Button>
                ),
            )}
          </div>
          <div
            ref={board}
            data-board=""
            className="relative min-h-0 min-w-0 flex-1 overflow-auto"
            style={{
              backgroundImage: "radial-gradient(var(--fg-grey-200) 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          >
            <div className="relative h-[1200px] w-[1280px]">
              <svg
                width="1280"
                height="1200"
                className="pointer-events-none absolute inset-0"
                fill="none"
                strokeWidth={2}
              >
                <defs>
                  <linearGradient id="run-line" x1="0%" x2="0%" y1="0%" y2="100%" gradientUnits="userSpaceOnUse">
                    <stop stopColor="currentColor" stopOpacity=".4" />
                    <stop offset="1" stopColor="currentColor" />
                  </linearGradient>
                </defs>
                {edges.map(([a, b]) => {
                  const n = nodes.find((n) => n.id === b)!,
                    live = active?.id === b;
                  return (
                    <path
                      data-edge={a + "-" + b}
                      key={a + "-" + b}
                      d={curve(
                        nodes.find((v) => v.id === a)!,
                        { x: n.x + 100, y: n.y },
                      )}
                      stroke={live ? "url(#run-line)" : "currentColor"}
                      className={live ? "text-fg-blue" : "text-fg-grey-300"}
                      strokeDasharray={live ? "6 4" : undefined}
                    >
                      {live && (
                        <animate
                          attributeName="stroke-dashoffset"
                          from="20"
                          to="0"
                          dur=".8s"
                          repeatCount="indefinite"
                        />
                      )}
                    </path>
                  );
                })}
                {origin && cursor && (
                  <path
                    d={curve(origin, target ? { x: target.x + 100, y: target.y } : cursor)}
                    className="text-fg-blue"
                    stroke="currentColor"
                    strokeDasharray="5 5"
                  />
                )}
              </svg>
              {nodes.map((n) => {
                const live = active?.id === n.id,
                  done = run?.steps.slice(0, run.done).some((s) => s === n);
                return (
                  <div
                    key={n.id}
                    style={{ left: n.x, top: n.y }}
                    className={cn(
                      "absolute h-[86px] w-[200px] rounded-xl border bg-background shadow-sm",
                      live || n.id === id ? "border-fg-blue" : "border-fg-grey-200",
                    )}
                  >
                    {live && (
                      <svg className="pointer-events-none absolute -inset-px text-fg-blue" width="200" height="86">
                        <rect
                          x="1"
                          y="1"
                          width="198"
                          height="84"
                          rx="12"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          pathLength="1"
                          strokeDasharray="1"
                        >
                          <animate attributeName="stroke-dashoffset" from="1" to="0" dur="1.3s" fill="freeze" />
                        </rect>
                      </svg>
                    )}
                    <Button variant="unstyled"
                      type="button"
                      data-step={n.id}
                      disabled={!!active}
                      onPointerDown={(e) => begin(e, n.kind, n)}
                      onClick={(e) => {
                        if (!e.detail || !dragged) {
                          select(n.id);
                          connect(undefined);
                        }
                      }}
                      className="w-full cursor-grab touch-none space-y-1 p-3 text-left"
                    >
                      <span className="block truncate font-medium">{n.name || "未命名"}</span>
                      <span className="block truncate text-xs text-fg-grey-600">{n.config}</span>
                      <span className="block text-xs text-fg-blue">
                        {live ? "运行中" : done ? "✓ " + ms(n.id) + " ms" : palette[n.kind]}
                      </span>
                    </Button>
                    {n.id !== 0 && (
                      <Button variant="unstyled"
                        type="button"
                        aria-label={"连接至" + n.name}
                        disabled={source === undefined || !!active}
                        onClick={() => source !== undefined && pair(source, n.id)}
                        className={cn(
                          "absolute -top-2 left-1/2 size-4 -translate-x-1/2 cursor-pointer rounded-full border border-fg-grey-300 bg-background",
                          target === n && "ring-4 ring-fg-blue/40",
                        )}
                      />
                    )}
                    <Button variant="unstyled"
                      type="button"
                      data-port={n.id}
                      disabled={!!active}
                      aria-label={"从" + n.name + "连线"}
                      onPointerDown={(e) => begin(e, n.kind, undefined, n.id)}
                      onClick={(e) => {
                        if (!e.detail) connect(n.id);
                      }}
                      className={cn(
                        "absolute -bottom-2 left-1/2 size-4 -translate-x-1/2 cursor-crosshair touch-none rounded-full border-2 border-background bg-fg-blue",
                        source === n.id && "ring-2 ring-fg-blue",
                      )}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className="max-h-52 shrink-0 space-y-2 overflow-auto border-t border-fg-grey-100 p-3 text-xs">
          {error && !current && (
            <p role="alert" className="text-fg-red">
              {error}
            </p>
          )}
          <h2 className="font-semibold">运行记录 · 本地模拟</h2>
          {!run && <p>拖入或点击节点，拖动蓝点连接下一步。测试不会调用外部工具。</p>}
          {runs.map((r, i) => (
            <details key={r.number} open={i === 0}>
              <summary className="cursor-pointer">
                测试 #{r.number} · {r.stopped ? "已停止" : r.done === r.steps.length ? "已完成" : "运行中"} ·{" "}
                {r.done}/{r.steps.length}
              </summary>
              {r.steps.map((n, j) => (
                <div key={n.id} className={cn("flex gap-3 py-1", j === r.done && !r.stopped && "text-fg-blue")}>
                  <span>
                    {j + 1}/{r.steps.length}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{n.name}</span>
                  <span>
                    {j < r.done
                      ? "✓ " + ms(n.id) + " ms · 0.10 积分"
                      : j === r.done && !r.stopped
                        ? "运行中"
                        : "未运行"}
                  </span>
                </div>
              ))}
            </details>
          ))}
        </div>
      </div>
    </AgentScreen>
  );
}
