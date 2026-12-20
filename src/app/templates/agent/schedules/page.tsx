"use client";
import { useState, useEffect } from "react";
import { Button, Toggle, cn } from "@aideui/core";
import { AgentScreen, Mark } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";

const plans = [
  ["风险预警扫描", "每 2 小时", 120, 1],
  ["收件箱分类", "每 30 分钟", 30, 9],
  ["核对客户资料", "每 3 小时", 180, 37],
  ["同步会议安排", "每 4 小时", 240, 65],
  ["经营数据汇总", "每天", 1440, 82],
  ["投后周报", "每周", 10080, 101],
] as const;
const minute = 60000;
const duration = 9000;
const time = (stamp: number) =>
  new Date(stamp).toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
type Run = { id: number; at: number; manual: boolean };
type Schedule = { now: number; next: number[]; paused: boolean[]; skipped: boolean[]; runs: Run[] };
function init(now: number): Schedule {
  return {
    now,
    next: plans.map((p) => now + p[3] * minute),
    paused: plans.map((_, i) => i === 5),
    skipped: plans.map(() => false),
    runs: plans.map((p, i) => ({ id: i, at: now + (p[3] - p[2]) * minute, manual: false })),
  };
}
function step(state: Schedule, now: number): Schedule {
  const skipped = [...state.skipped];
  const runs = state.runs.filter(
    (r) => r.at >= now - 2 * 3600000 || [...state.runs].reverse().find((x) => x.id === r.id) === r,
  );
  const next = state.next.map((at, i) => {
    const repeat = plans[i][2] * minute;
    if (now < at) return at;
    const latest = at + Math.floor((now - at) / repeat) * repeat;
    if (!state.paused[i] && (!skipped[i] || latest !== at)) runs.push({ id: i, at: latest, manual: false });
    skipped[i] = false;
    return latest + repeat;
  });
  return { ...state, now, skipped, runs, next };
}
export default function Schedules() {
  const mobile = useTemplateMobile();
  const [selection, select] = useState<number | null>();
  const id = selection === undefined && !mobile ? 0 : selection;
  const [data, set] = useState<Schedule>();
  useEffect(() => {
    const update = () => set((prev) => (prev ? step(prev, Date.now()) : init(Date.now())));
    const timer = window.setInterval(update, 1000);
    const first = window.setTimeout(update, 0);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(first);
    };
  }, []);
  if (!data)
    return (
      <AgentScreen slug="schedules">
        <p className="p-4">正在载入计划…</p>
      </AgentScreen>
    );
  const { now, next, paused, skipped, runs } = data;
  function flip(i: number, key: "paused" | "skipped") {
    set((prev) => prev && { ...prev, [key]: prev[key].map((v, j) => (j === i ? !v : v)) });
  }
  function run(i: number) {
    const at = Date.now();
    set((prev) => prev && { ...prev, now: at, runs: [...prev.runs, { id: i, at, manual: true }] });
  }
  const recent = (i: number) => [...runs].reverse().find((r) => r.id === i);
  const progress = (r: Run) => Math.min(100, Math.max(1, Math.floor(((now - r.at) * 100) / duration)));
  const busy = (i: number) => runs.some((r) => r.id === i && progress(r) < 100);
  const date = (at: number) =>
    new Date(at).toDateString() === new Date(now).toDateString()
      ? "今天 " + time(at)
      : new Date(at).toLocaleDateString("zh-CN") + " " + time(at);
  const x = (stamp: number) => 50 + (stamp - now) / minute / 2.4;
  const marks = runs.filter((r) => x(r.at) > 0);
  const upcoming = next.flatMap((at, i) =>
    paused[i]
      ? []
      : Array.from({ length: 5 }, (_, n) => ({
          id: i,
          at: at + n * plans[i][2] * minute,
          skip: n === 0 && skipped[i],
        })).filter((r) => x(r.at) < 100),
  );
  const wave = Array.from({ length: 241 }, (_, j) => {
    const t = now - (240 - j) * 30000;
    const peak = marks.reduce(
      (height, r) =>
        Math.max(height, Math.max(0, 1 - Math.abs(t - r.at) / 180000) * (0.2 + (0.8 * progress(r)) / 100)),
      0,
    );
    return j * 1.5 + "," + (95 - peak * 65);
  }).join(" ");
  return (
    <AgentScreen
      slug="schedules"
      detailLabel="计划详情"
      onClose={() => select(null)}
      detail={
        id != null && (
          <div className="space-y-4">
            <h3 className="font-semibold">{plans[id][0]}</h3>
            <p>
              {plans[id][1]} · {paused[id] ? "已暂停" : "已启用"}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={busy(id)} onClick={() => run(id)}>
                立即运行
              </Button>
              <Button size="sm" variant="secondary" onClick={() => flip(id, "paused")}>
                {paused[id] ? "恢复计划" : "暂停计划"}
              </Button>
            </div>
            <p className="text-xs leading-5 text-fg-grey-600">
              暂停只影响定时触发，不中断已开始的运行。此处只运行本地样本。
            </p>
            <h4 className="border-t border-fg-grey-100 pt-4 font-medium">即将运行</h4>
            {[0, 1].map((i) => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-1">
                <span className={cn(i === 0 && skipped[id] && "line-through")}>
                  {date(next[id] + i * plans[id][2] * minute)}
                </span>
                {i === 0 && !paused[id] && (
                  <Button variant="unstyled"
                    type="button"
                    className="cursor-pointer text-fg-blue"
                    onClick={() => flip(id, "skipped")}
                  >
                    {skipped[id] ? "恢复本次" : "跳过本次"}
                  </Button>
                )}
              </div>
            ))}
            <h4 className="border-t border-fg-grey-100 pt-4 font-medium">近期运行</h4>
            {runs
              .filter((r) => r.id === id)
              .slice(-4)
              .reverse()
              .map((r) => (
                <p key={r.at}>
                  {r.manual ? "手动" : "计划"} · {time(r.at)} · {progress(r) < 100 ? progress(r) + "%" : "完成"}
                </p>
              ))}
          </div>
        )
      }
    >
      <div className="mx-auto max-w-5xl space-y-6 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2>运行活动 · 本地时间 {time(now)}</h2>
          <span className="text-xs text-fg-grey-600">前后各两小时</span>
        </div>
        <div className="relative mx-2 h-40">
          <svg
            aria-hidden
            className="absolute inset-x-0 top-2 h-28 w-full text-fg-blue"
            viewBox="0 0 720 112"
            preserveAspectRatio="none"
          >
            <path d="M0 95H720" stroke="var(--fg-grey-200)" />
            <polyline
              points={wave}
              stroke="currentColor"
              fill="none"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <span
            aria-hidden
            className="absolute top-0 bottom-9 left-1/2 border-l border-dashed border-fg-grey-300"
          />
          {upcoming.map((r) => (
            <Button variant="unstyled"
              type="button"
              key={r.id + "-" + r.at}
              aria-label={plans[r.id][0] + " " + time(r.at)}
              onClick={() => select(r.id)}
              className={cn(
                "absolute top-6 h-20 w-3 -translate-x-1/2 cursor-pointer border-l border-fg-grey-200",
                r.skip && "opacity-30",
              )}
              style={{ left: x(r.at) + "%" }}
            >
              <span className="absolute top-0 -left-1 size-2 rounded-full bg-fg-grey-400" />
            </Button>
          ))}
          {marks.map((r) => (
            <Button variant="unstyled"
              key={r.id + "-" + r.at}
              type="button"
              title={plans[r.id][0] + " " + time(r.at)}
              aria-label={plans[r.id][0] + " " + time(r.at)}
              onClick={() => select(r.id)}
              className={cn(
                "absolute size-3 -translate-x-1/2 cursor-pointer rounded-full bg-fg-blue motion-safe:transition-all",
                progress(r) < 100 && "ring-4 ring-fg-blue/20 shadow-lg shadow-fg-blue/50",
              )}
              style={{ left: x(r.at) + "%", top: 97 - 65 * (0.2 + (0.8 * progress(r)) / 100) }}
            />
          ))}
          <div className="absolute inset-x-0 bottom-1 flex justify-between text-xs text-fg-grey-600">
            {[-2, -1, 0, 1, 2].map((i) => (
              <span key={i}>{i ? time(now + i * 60 * minute).slice(0, 5) : "现在"}</span>
            ))}
          </div>
        </div>
        <output className="flex flex-wrap gap-2 text-xs text-fg-blue">
          {marks
            .filter((r) => progress(r) < 100)
            .map((r) => (
              <span key={r.id + "-" + r.at} className="rounded-full bg-fg-grey-50 px-3 py-1">
                {plans[r.id][0]} · {progress(r)}%
              </span>
            ))}
        </output>
        <div>
          {plans.map(([name, period], i) => (
            <div
              key={name}
              className={cn(
                "flex items-center gap-2 rounded-lg border-b border-fg-grey-100 p-3 hover:bg-fg-grey-50",
                id === i && "bg-fg-grey-50",
              )}
            >
              <Button variant="unstyled"
                type="button"
                data-plan={i}
                aria-pressed={id === i}
                onClick={() => select(i)}
                className="flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-2 text-left"
              >
                <Mark name={name} tone={i % 4} />
                <span className="min-w-28 flex-1">
                  <strong>{name}</strong>
                  <span className="block text-xs text-fg-grey-600">{period}</span>
                </span>
                <span className="text-xs">
                  {paused[i] ? "已暂停" : date(next[i] + (skipped[i] ? plans[i][2] * minute : 0))}
                </span>
                <span className="min-w-16 text-xs text-fg-grey-600">
                  {busy(i) ? "进行中" : recent(i) ? "上次完成" : "待运行"}
                </span>
              </Button>
              <Toggle ariaLabel={"启用" + name} checked={!paused[i]} onChange={() => flip(i, "paused")} />
            </div>
          ))}
        </div>
      </div>
    </AgentScreen>
  );
}
