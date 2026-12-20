"use client";
import { NativeInput } from "@aideui/core/components/ui/native-controls";
import { useState, useRef, type PointerEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Button, Slider, cn } from "@aideui/core";
import { WorkspaceHeader } from "../_workspace";

const providers = [
  {
    name: "Anthropic",
    color: "bg-fg-yellow-600",
    models: [
      ["Opus", 18200],
      ["Sonnet", 8800],
    ],
  },
  {
    name: "OpenAI",
    color: "bg-fg-green-500",
    models: [
      ["GPT", 10200],
      ["Mini", 2400],
    ],
  },
  {
    name: "Google",
    color: "bg-fg-blue",
    models: [
      ["Gemini Pro", 6200],
      ["Flash", 2400],
    ],
  },
] as const;
const weeks = [10300, 11700, 12400, 13800];
const total = weeks.reduce((sum, x) => sum + x, 0);
const money = (n: number) => "¥" + Math.round(n).toLocaleString("zh-CN");
const levers = [
  ["常规任务转轻量模型", 18000, 0.6],
  ["复用重复上下文", 14000, 0.5],
  ["压缩长回答", 16200, 0.4],
] as const;
const initial = [50, 40, 25];
function forecast(saved: number) {
  return [0, 1, 2, 3, 4]
    .map((i) => (i ? "L" : "M") + (12 + i * 119) + " " + (126 - ((total - saved) * i) / 4 / 450))
    .join(" ");
}
export default function SpendPlanner() {
  const [values, set] = useState(initial),
    [vendor, pick] = useState(0),
    [week, choose] = useState(3);
  const [question, ask] = useState("哪里能节省费用？"),
    [draft, edit] = useState("");
  const [topic, show] = useState<"vendor" | "week" | "plan">("plan");
  const reduced = useReducedMotion();
  const dragging = useRef<number | null>(null);
  const savings = levers.map(([, base, rate], i) => Math.round((base * rate * values[i]) / 100));
  const saved = savings.reduce((sum, x) => sum + x, 0);
  const data = providers.map((p) => ({ ...p, total: p.models.reduce<number>((sum, [, v]) => sum + v, 0) }));
  const selected = data[vendor];
  function provider(i: number) {
    pick(i);
    show("vendor");
    ask(data[i].name + " 的费用如何分布？");
  }
  function inspect(i: number) {
    choose(i);
    show("week");
    ask("第 " + (i + 1) + " 周的费用有何变化？");
  }
  function drag(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    inspect(Math.max(0, Math.min(3, Math.round((((e.clientX - r.left) / r.width) * 500 - 25) / 150))));
  }
  function submit() {
    const q = draft.trim();
    if (!q) return;
    const found = data.findIndex((p) =>
      [p.name, ...p.models.map((m) => m[0])].some((name) => q.toLowerCase().includes(name.toLowerCase())),
    );
    const match = q.match(/([1-4])\s*周/);
    if (found >= 0) provider(found);
    else if (match || /趋势|周/.test(q)) inspect(match ? +match[1] - 1 : week);
    else show("plan");
    ask(q);
    edit("");
  }
  const points = weeks.map((v, i) => [25 + i * 150, 125 - v / 125]);
  return (
    <section aria-label="费用规划" className="@container flex min-w-0 flex-1 flex-col text-sm">
      <WorkspaceHeader title="费用规划">
        <span className="text-xs text-fg-grey-600">最近四周 · 示例数据</span>
      </WorkspaceHeader>
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 leading-6 @[620px]:px-8">
          <p className="ml-auto w-fit rounded-2xl bg-fg-grey-100 px-4 py-2">最近的 AI 费用花在哪儿了？</p>
          <p>
            四周共花费 <strong>{money(total)}</strong>。Anthropic 占比最高，主要来自 Opus。第四周比第一周多{" "}
            {money(weeks[3] - weeks[0])}。
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              ["总费用", money(total)],
              ["每次任务", money(total / 9640)],
              ["任务数", "9,640"],
            ].map(([title, value]) => (
              <div key={title} className="border-t border-fg-grey-100 pt-2">
                <p className="text-xs text-fg-grey-600">{title}</p>
                <strong className="text-base @[480px]:text-xl">{value}</strong>
              </div>
            ))}
          </div>
          <div>
            <h2 className="font-medium">按供应商和模型</h2>
            <div className="grid grid-cols-3 gap-2 border-b border-fg-grey-200">
              {data.map((p, i) => (
                <Button variant="unstyled"
                  type="button"
                  key={p.name}
                  data-vendor={i}
                  aria-pressed={i === vendor}
                  onClick={() => provider(i)}
                  className="flex h-44 cursor-pointer flex-col items-center justify-end gap-1 rounded-t-lg text-xs hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-50"
                >
                  {money(p.total)}
                  <span className="flex w-9 flex-col-reverse @[480px]:w-16">
                    {p.models.map(([name, value], j) => (
                      <span
                        key={name}
                        title={name + " · " + money(value)}
                        className={cn("w-full", p.color, j === 1 && "rounded-t opacity-50")}
                        style={{ height: value / 240 }}
                      />
                    ))}
                  </span>
                  <span className="py-1">{p.name}</span>
                </Button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 text-xs">
              {selected.models.map(([name, value], i) => (
                <span key={name} className="flex items-center gap-2">
                  <span className={cn("size-2 rounded-full", selected.color, i === 1 && "opacity-50")} />
                  {name} · {money(value)}
                </span>
              ))}
            </div>
          </div>
          <div>
            <div className="flex justify-between">
              <h2 className="font-medium">按周查看</h2>
              <span>
                第 {week + 1} 周 · {money(weeks[week])}
              </span>
            </div>
            <svg
              viewBox="0 0 500 130"
              preserveAspectRatio="none"
              className="h-32 w-full cursor-crosshair touch-pan-y text-fg-blue"
              aria-label="拖动查看周费用"
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                dragging.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                drag(e);
              }}
              onPointerMove={(e) => {
                if (e.pointerId === dragging.current) drag(e);
              }}
              onPointerUp={() => (dragging.current = null)}
              onLostPointerCapture={() => (dragging.current = null)}
            >
              <path
                d={"M" + points.map((p) => p.join(" ")).join(" L")}
                stroke="currentColor"
                strokeWidth={2}
                fill="none"
              />
              <path
                d={"M" + points[week][0] + " 0v125"}
                stroke="currentColor"
                strokeDasharray="4 5"
                opacity=".45"
              />
              {points.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={i === week ? 6 : 3} fill="currentColor" />
              ))}
            </svg>
            <div className="flex justify-between">
              {weeks.map((v, i) => (
                <Button variant="unstyled"
                  key={v}
                  type="button"
                  aria-pressed={week === i}
                  onClick={() => inspect(i)}
                  className="cursor-pointer rounded-md px-2 text-xs aria-pressed:bg-fg-grey-100"
                >
                  第 {i + 1} 周
                </Button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {["哪里能节省费用？", "查看周趋势", "哪家费用最高？"].map((label, i) => (
              <Button variant="unstyled"
                key={label}
                type="button"
                className="cursor-pointer rounded-full border border-fg-grey-200 px-3 py-1 text-xs hover:bg-fg-grey-50"
                onClick={() => {
                  if (i === 1) inspect(3);
                  else if (i === 2) provider(0);
                  else show("plan");
                  ask(label);
                }}
              >
                {label}
              </Button>
            ))}
          </div>
          <p data-question="" className="ml-auto w-fit max-w-[90%] break-all rounded-2xl bg-fg-grey-100 px-4 py-2">
            {question}
          </p>
          <p role="status">
            {topic === "vendor"
              ? selected.name +
                " 占总费用的 " +
                ((selected.total / total) * 100).toFixed(1) +
                "%，合计 " +
                money(selected.total) +
                "。" +
                selected.models.map(([name, value]) => name + " " + money(value)).join("，")
              : topic === "week"
                ? "第 " +
                  (week + 1) +
                  " 周共 " +
                  money(weeks[week]) +
                  (week ? "，较前周增加 " + money(weeks[week] - weeks[week - 1]) : "，作为起始周") +
                  "。"
                : "按下面三类互不重叠的用量估算，调整比例即可查看未来四周的费用。"}
          </p>
          <div className="space-y-5 rounded-2xl border border-fg-grey-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">节省方案</h2>
              <Button size="sm" variant="secondary" onClick={() => set(initial)}>
                重置比例
              </Button>
            </div>
            {levers.map(([name, base, rate], i) => (
              <div key={name}>
                <div className="flex flex-wrap justify-between gap-1">
                  <span>
                    {name} · {values[i]}%
                  </span>
                  <span className="text-fg-green-500">节省 {money(savings[i])}</span>
                </div>
                <Slider
                  ariaLabel={name}
                  value={values[i]}
                  onChange={(v) => set(values.map((x, j) => (i === j ? v : x)))}
                  min={0}
                  max={100}
                  step={5}
                  color="blue"
                  width="100%"
                />
                <p className="text-xs text-fg-grey-600">
                  可调整费用 {money(base)} · 单位成本降低 {rate * 100}%
                </p>
              </div>
            ))}
            <output data-saved={saved} className="flex flex-wrap justify-between gap-2 font-medium">
              预计节省{" "}
              <motion.span
                key={saved}
                initial={reduced ? false : { y: 4 }}
                animate={{ y: 0 }}
                className="mr-auto text-fg-green-500"
              >
                {money(saved)}
              </motion.span>
              <span>预计花费 {money(total - saved)}</span>
            </output>
            <svg
              viewBox="0 0 500 135"
              className="h-32 w-full text-fg-blue"
              preserveAspectRatio="none"
              fill="none"
              aria-label="未来四周累计预测"
            >
              <path d={forecast(0)} stroke="currentColor" strokeDasharray="4 5" opacity=".55" strokeWidth="2" />
              <motion.path
                data-projection=""
                initial={false}
                animate={{ d: forecast(saved) }}
                transition={{ duration: reduced ? 0 : 0.3 }}
                stroke="currentColor"
                strokeWidth="3"
              />
            </svg>
            <div className="flex justify-between text-xs text-fg-grey-600">
              <span>当前</span>
              <span>虚线为原预算</span>
              <span>四周后</span>
            </div>
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <NativeInput
              aria-label="费用追问"
              placeholder="询问供应商、周次或节省方案"
              className="min-w-0 flex-1 rounded-lg border border-fg-grey-200 bg-background px-3"
              value={draft}
              onChange={(e) => edit(e.target.value)}
            />
            <Button type="submit" disabled={!draft.trim()}>
              追问
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
