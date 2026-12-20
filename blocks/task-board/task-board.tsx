"use client";
import { useEffect, useState, useRef } from "react";
import { Button, Drawer, cn } from "@aideui/core";

const columns = ["待处理", "进行中", "待验收", "已完成"] as const;
export interface TeamTask {
  id: string;
  title: string;
  status: (typeof columns)[number];
  label: string;
  owner: string;
  description?: string;
}
export interface TaskBoardProps {
  title?: string;
  initialTasks?: TeamTask[];
  onChange?: (items: TeamTask[]) => void;
}
const sample: TeamTask[] = [
  "更新首页横幅",
  "整理客户反馈",
  "确认上线排期",
  "补充空状态文案",
  "导出套餐报价",
  "核对移动端间距",
  "检查结算页",
  "复核通知模板",
  "更新产品截图",
  "修复暗色对比度",
  "补齐键盘导航",
  "发布测试报告",
].map((title, i) => ({
  id: "WEB-" + (128 + i),
  title,
  status: columns[Math.floor(i / 3)],
  label: ["设计", "产品", "开发"][i % 3],
  owner: ["林安", "周钰", "沈然", "秦川"][i % 4],
  description: [
    "对照最新设计稿，补充窄屏布局和深色状态。",
    "整理验收要点，同步评审意见。",
    "检查边界条件并补充回归记录。",
  ][i % 3],
}));
export function TaskBoard({ title = "网站改版 · 第 12 期", initialTasks = sample, onChange }: TaskBoardProps) {
  const [items, set] = useState(initialTasks);
  const [query, search] = useState("");
  const [filter, choose] = useState("");
  const [compact, toggle] = useState(false);
  const [open, show] = useState<string>();
  const [adding, create] = useState<TeamTask["status"]>();
  const [draft, edit] = useState("");
  const [drag, hold] = useState<string>();
  const [over, target] = useState<string>();
  const panel = useRef<HTMLDivElement>(null);
  const seq = useRef(1);
  const selected = items.find((t) => t.id === open);
  const visible = items.filter(
    (t) =>
      (!filter || t.label === filter) &&
      [t.id, t.title, t.owner, t.label].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  function commit(next: TeamTask[]) {
    set(next);
    onChange?.(next);
  }
  function move(id: string, status: TeamTask["status"]) {
    if (items.some((t) => t.id === id && t.status !== status))
      commit(items.map((t) => (t.id === id ? { ...t, status } : t)));
  }
  useEffect(() => {
    if (!selected) return;
    function key(e: KeyboardEvent) {
      if (
        !selected ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        !["ArrowLeft", "ArrowRight"].includes(e.key)
      )
        return;
      if (!(e.target instanceof HTMLElement) || !panel.current?.closest('[role="dialog"]')?.contains(e.target)) return;
      if (e.target.closest("input,textarea,select,[contenteditable=true]"))
        return;
      const next = columns[columns.indexOf(selected.status) + (e.key === "ArrowRight" ? 1 : -1)];
      if (next) {
        e.preventDefault();
        const updated = items.map((t) => (t.id === selected.id ? { ...t, status: next } : t));
        set(updated);
        onChange?.(updated);
      }
    }
    document.addEventListener("keydown", key, true);
    return () => document.removeEventListener("keydown", key, true);
  }, [items, onChange, selected]);
  function add(status: TeamTask["status"]) {
    if (!draft.trim()) return;
    let id: string;
    do {
      id = "TASK-" + seq.current++;
    } while (items.some((t) => t.id === id));
    commit([{ id, title: draft.trim(), status, label: filter || "未分类", owner: "我" }, ...items]);
    create(undefined);
    edit("");
    search("");
  }
  function release() {
    hold(undefined);
    target(undefined);
  }
  return (
    <section aria-label="团队任务板" className="mx-auto max-w-7xl min-w-0 space-y-4 text-sm">
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">{title}</h2>
        <output>{visible.length} 项</output>
        <input
          type="search"
          aria-label="搜索任务"
          placeholder="搜索任务"
          value={query}
          onChange={(e) => search(e.target.value)}
          className="min-w-0 rounded-lg border border-fg-grey-200 bg-background px-3 py-2"
        />
        <select
          aria-label="标签筛选"
          className="rounded-lg border border-fg-grey-200 bg-background p-2"
          value={filter}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">全部标签</option>
          {[...new Set(items.map((t) => t.label))].map((label) => (
            <option key={label}>{label}</option>
          ))}
        </select>
        <Button variant="secondary" size="sm" aria-pressed={compact} onClick={() => toggle(!compact)}>
          {compact ? "标准视图" : "紧凑视图"}
        </Button>
      </header>
      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {columns.map((status) => {
          const tasks = visible.filter((t) => t.status === status);
          return (
            <article
              key={status}
              aria-label={status}
              onDragOver={(e) => {
                if (!drag) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                target(status);
              }}
              onDrop={(e) => {
                if (!drag) return;
                e.preventDefault();
                move(drag, status);
                release();
              }}
              className={cn(
                "min-h-40 min-w-0 rounded-xl border border-fg-grey-200 bg-fg-grey-100 p-2",
                over === status && "ring-2 ring-fg-blue",
              )}
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <strong>
                  {status} · {tasks.length}
                </strong>
                <button
                  type="button"
                  aria-label={"添加到" + status}
                  className="size-7 cursor-pointer rounded-md text-lg hover:bg-background"
                  onClick={() => {
                    create(status);
                    edit("");
                  }}
                >
                  +
                </button>
              </div>
              {adding === status && (
                <form
                  className="mb-2 space-y-2 rounded-lg bg-background p-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    add(status);
                  }}
                >
                  <input
                    autoFocus
                    aria-label="新任务标题"
                    placeholder="任务标题"
                    className="w-full p-1"
                    value={draft}
                    onChange={(e) => edit(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") create(undefined);
                    }}
                  />
                  <div className="flex gap-2">
                    <Button type="submit" size="sm" disabled={!draft.trim()}>
                      添加
                    </Button>
                    <Button size="sm" type="button" variant="secondary" onClick={() => create(undefined)}>
                      取消
                    </Button>
                  </div>
                </form>
              )}
              <ul className="space-y-2">
                {tasks.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      draggable
                      aria-label={t.title}
                      data-task-id={t.id}
                      className={cn(
                        "w-full cursor-grab rounded-lg bg-background text-left shadow-sm hover:ring-1 hover:ring-fg-blue active:cursor-grabbing",
                        compact ? "p-2" : "p-3",
                        drag === t.id && "opacity-40",
                      )}
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", t.id);
                        e.dataTransfer.effectAllowed = "move";
                        hold(t.id);
                      }}
                      onDragEnd={release}
                      onClick={() => show(t.id)}
                    >
                      <span className="block break-words font-medium">{t.title}</span>
                      {!compact && (
                        <span className="mt-3 flex flex-wrap items-center gap-2 text-xs text-fg-grey-600">
                          <span>{t.id}</span>
                          <span className="rounded bg-fg-blue-50 px-1.5 py-0.5 text-fg-blue">{t.label}</span>
                          <span className="ml-auto">{t.owner}</span>
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
              {!tasks.length && (
                <p className="py-6 text-center text-xs text-fg-grey-600">{drag ? "拖到这里" : "暂无任务"}</p>
              )}
            </article>
          );
        })}
      </div>
      <Drawer
        title={selected?.title ?? "任务详情"}
        open={!!selected}
        onOpenChange={(value) => {
          if (!value) show(undefined);
        }}
        closeLabel="关闭任务详情"
        side="right"
      >
        {selected && (
          <div ref={panel} className="space-y-4">
            <p className="text-fg-grey-600">
              {selected.id} · {selected.label} · {selected.owner}
            </p>
            <p className="break-words">{selected.description || "暂无描述"}</p>
            <p aria-live="polite">当前状态 · {selected.status}</p>
            <div className="flex flex-wrap gap-2">
              {columns.map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={s === selected.status ? "primary" : "secondary"}
                  aria-pressed={s === selected.status}
                  onClick={() => move(selected.id, s)}
                >
                  {s}
                </Button>
              ))}
            </div>
            <p className="text-xs text-fg-grey-600">按左右方向键移动任务，按 Esc 关闭。</p>
          </div>
        )}
      </Drawer>
    </section>
  );
}
