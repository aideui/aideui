"use client";
import { NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { Button } from "@aideui/core";
import { AgentScreen, Mark, usePageKeys } from "../_screen";

type Turn = { id: number; prompt: string; state: "排队中" | "已停止" | "已完成"; answer?: string };
const options = ["合同签署额", "实际回款额"];
const jobs = [
  ["复核收入明细", "发现两笔跨期回款，需要选择对照口径。"],
  ["整理尽调问题", "已收集 16 条反馈，正在合并重复项。"],
];
function Tools() {
  return (
    <details className="text-xs text-fg-grey-600">
      <summary className="cursor-pointer py-2">并行调用 3 个工具 · 2.1 秒</summary>
      <ul className="space-y-2 rounded-lg bg-fg-grey-50 p-3">
        <li>读取项目库 · 0.5 秒</li>
        <li>核对报表 · 2.1 秒</li>
        <li>检索访谈 · 1.4 秒</li>
      </ul>
    </details>
  );
}
const subscribe = () => () => {};
export default function Thread() {
  const project = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get("project")?.slice(0, 60),
    () => undefined,
  );
  const [offline, toggle] = useState(false),
    [network, connected] = useState(true);
  const [turns, set] = useState<Turn[]>([]),
    [draft, edit] = useState("");
  const [later, defer] = useState(false),
    [answer, choose] = useState(""),
    [job, open] = useState<number>();
  const [away, report] = useState(0),
    [above, scroll] = useState(false);
  const log = useRef<HTMLDivElement>(null),
    missed = useRef(0);
  const online = network && !offline;
  const running = online ? turns.find((t) => t.state === "排队中") : undefined;
  const activeId = running?.id;
  useEffect(() => {
    function update() {
      connected(window.navigator.onLine !== false);
    }
    function back() {
      if (!document.hidden && missed.current) {
        report(missed.current);
        missed.current = 0;
      }
    }
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    document.addEventListener("visibilitychange", back);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      document.removeEventListener("visibilitychange", back);
    };
  }, []);
  useEffect(() => {
    if (activeId === undefined) return;
    const timer = window.setTimeout(() => {
      if (document.hidden) missed.current++;
      set((list) =>
        list.map((t) =>
          t.id === activeId
            ? {
                ...t,
                state: "已完成",
                answer:
                  "已整理本地项目资料。" +
                  (answer ? "本次按" + answer + "核对。" : "收入对照口径仍待确认。") +
                  "两笔跨期回款已列为复核项。",
              }
            : t,
        ),
      );
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [activeId, answer]);
  function latest() {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
    scroll(false);
    report(0);
  }
  useEffect(() => {
    const el = log.current;
    if (el && !above) el.scrollTop = el.scrollHeight;
  }, [turns, above, answer, later]);
  function send() {
    if (!draft.trim()) return;
    set([
      ...turns,
      { id: turns.length, prompt: (project ? "【" + project + "】" : "") + draft.trim(), state: "排队中" },
    ]);
    edit("");
    latest();
  }
  function resolve(i: number) {
    choose(options[i]);
    open(undefined);
    latest();
  }
  usePageKeys((e) => {
    if (!answer && !later && ["1", "2"].includes(e.key)) {
      e.preventDefault();
      resolve(+e.key - 1);
    }
  });
  const decisions = (
    <div className="space-y-2 rounded-xl border border-fg-grey-200 bg-background p-3">
      <p>按哪个口径核对收入？</p>
      <div className="flex flex-wrap gap-2">
        {options.map((label, i) => (
          <Button variant="secondary" key={label} size="sm" onClick={() => resolve(i)}>
            {i + 1} · {label}
          </Button>
        ))}
        <Button variant="unstyled"
          className="cursor-pointer text-xs"
          type="button"
          onClick={() => {
            defer(true);
            open(undefined);
          }}
        >
          稍后决定
        </Button>
      </div>
    </div>
  );
  return (
    <AgentScreen
      slug="thread"
      tools={
        <>
          <span role="status" className="text-xs">
            {!online ? "离线 · 等待连接" : running ? "正在处理" : "在线"} ·{" "}
            {turns.filter((t) => t.state === "排队中" && t !== running).length} 条排队
          </span>
          <Button size="sm" variant="secondary" onClick={() => toggle(!offline)}>
            {offline ? "恢复连接" : "模拟离线"}
          </Button>
        </>
      }
      onClose={job !== undefined ? () => open(undefined) : undefined}
      detailLabel="任务详情"
      detail={
        job !== undefined && (
          <div className="space-y-4">
            <strong>{jobs[job][0]}</strong>
            <p>{job === 0 && answer ? "已选择" + answer : jobs[job][1]}</p>
            {job === 0 && !answer && decisions}
          </div>
        )
      }
    >
      <div className="mx-auto flex h-full max-w-3xl flex-col gap-3 px-4 py-3">
        {away > 0 && (
          <Button variant="unstyled" type="button" onClick={latest} className="cursor-pointer text-fg-blue">
            离开期间完成了 {away} 条请求 · 查看最新
          </Button>
        )}
        <div
          ref={log}
          onScroll={(e) => {
            const el = e.currentTarget;
            scroll(el.scrollHeight - el.scrollTop - el.clientHeight > 48);
          }}
          className="min-h-24 flex-1 space-y-5 overflow-auto pr-1 leading-6"
          aria-label="会话记录"
        >
          <p className="ml-auto w-fit max-w-[85%] rounded-2xl bg-fg-grey-100 px-4 py-2">
            今天先核对青山科技的收入，再整理尽调问题。
          </p>
          <div className="flex items-center gap-2">
            <Mark name="协作助手" />
            协作助手
          </div>
          <Tools />
          <p>已拆成两项任务。报表中有两笔跨期回款，需要你确认口径。</p>
          <div className="divide-y divide-fg-grey-100 rounded-xl border border-fg-grey-100 px-3">
            {jobs.map(([name], i) => (
              <Button variant="unstyled"
                type="button"
                key={name}
                data-job={i}
                onClick={() => open(i)}
                className="flex w-full cursor-pointer flex-wrap items-center gap-2 py-3 text-left"
              >
                <span className="mr-auto">{name}</span>
                <span className="text-xs text-fg-grey-600">{i === 1 ? "进行中" : answer || "待决定"}</span>
                <span className="text-fg-blue">{i === 0 && !answer ? "决定" : "打开"}</span>
              </Button>
            ))}
          </div>
          {answer && <p>已确认 · {answer}</p>}
          {turns.map((t) => (
            <article key={t.id} data-turn={t.id} className="space-y-3">
              <p className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-all rounded-2xl bg-fg-grey-100 px-4 py-2">
                {t.prompt}
              </p>
              {t.answer ? (
                <>
                  <Tools />
                  <p>{t.answer}</p>
                </>
              ) : (
                <div className="flex items-center gap-3">
                  {running === t ? "正在整理资料…" : t.state}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      set(
                        turns.map((x) =>
                          x === t ? { ...x, state: t.state === "已停止" ? "排队中" : "已停止" } : x,
                        ),
                      )
                    }
                  >
                    {t.state === "已停止" ? "重试" : "停止"}
                  </Button>
                </div>
              )}
            </article>
          ))}
        </div>
        {above && (
          <Button variant="unstyled" type="button" className="cursor-pointer text-fg-blue" onClick={latest}>
            跳到最新 ↓
          </Button>
        )}
        {!answer &&
          job !== 0 &&
          (later ? (
            <Button variant="unstyled" type="button" className="cursor-pointer text-left text-fg-blue" onClick={() => defer(false)}>
              继续决定 · 1 条
            </Button>
          ) : (
            decisions
          ))}
        {project && (
          <p className="truncate px-4 py-1 text-xs text-fg-grey-600">项目 · {project}（仅带入项目名称）</p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex items-end gap-2 rounded-xl border border-fg-grey-200 p-2"
        >
          <NativeTextArea
            rows={2}
            aria-label="会话内容"
            placeholder="交给协作助手…"
            value={draft}
            onChange={(e) => edit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
            className="min-w-0 flex-1 resize-none rounded-lg bg-background p-2"
          />
          <Button type="submit" size="sm" disabled={!draft.trim()}>
            {online ? "发送" : "加入队列"}
          </Button>
        </form>
        <p className="text-center text-xs text-fg-grey-600">本地演示，刷新后清空队列。</p>
      </div>
    </AgentScreen>
  );
}
