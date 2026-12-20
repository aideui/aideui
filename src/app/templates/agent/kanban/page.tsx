"use client";
import { NativeInput, NativeSelect, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useState, type DragEvent } from "react";
import { Button, Modal, cn } from "@aideui/core";
import { ChatRoundLinear, LinkLinear } from "@aideui/core/icons";
import { AgentScreen } from "../_screen";

const lanes = ["低优先级", "中优先级", "高优先级", "已完成"];
const dots = ["bg-fg-grey-400", "bg-fg-yellow-500", "bg-fg-red", "bg-fg-green-500"];
const owners = ["研究助手", "数据助手", "项目组"];
type Issue = { id: number; title: string; description: string; lane: number; owner: string; comments: number; links: number };
const initial: Issue[] = [
  ["整理调研资料", "归档本周访谈录音与纪要。"],
  ["更新项目标签", "按行业和融资阶段补全分类。"],
  ["补充竞品列表", "筛选同赛道最近一年的融资事件。"],
  ["更新财务模型", "回填本季度毛利率与现金流。"],
  ["核对在手订单", "剔除已取消和尚未确认的订单。"],
  ["安排客户访谈", "与三家主要客户确认时间。"],
  ["复核收入确认", "检查跨期合同与验收日期。"],
  ["确认资金用途", "逐项对照融资计划与预算表。"],
  ["提交投决材料", "汇总风险意见并提交审阅。"],
  ["建立项目档案", "录入工商信息和股权结构。"],
  ["校验回款明细", "账单与银行流水已逐笔比对。"],
].map(([title, description], i) => ({
  id: 101 + i,
  comments: [3, 2, 0, 5, 1, 2, 4, 1, 3, 0, 2][i],
  links: [1, 0, 2, 3, 1, 0, 2, 1, 1, 2, 0][i],
  title,
  description,
  lane: Math.floor(i / 3),
  owner: owners[i % 3],
}));
const control = "min-w-0 rounded-lg border border-fg-grey-200 bg-background px-2 py-1.5";
function options(values: string[]) {
  return values.map((v) => <option key={v}>{v}</option>);
}
export default function Kanban() {
  const [items, set] = useState(initial),
    [list, toggle] = useState(false),
    [status, filter] = useState("全部"),
    [owner, assign] = useState("所有负责人"),
    [order, sort] = useState("手动排序");
  const [draft, edit] = useState<Issue>(),
    [drag, pick] = useState<number>(),
    [target, mark] = useState<{ lane: number; before?: number }>();
  const visible = items.filter(
    (i) =>
      (owner === "所有负责人" || i.owner === owner) &&
      (status === "全部" || (status === "已完成") === (i.lane === 3)),
  );
  if (order === "最新创建") visible.sort((a, b) => b.id - a.id);
  if (order === "标题排序") visible.sort((a, b) => a.title.localeCompare(b.title, "zh"));
  function reset() {
    mark(undefined);
    pick(undefined);
  }
  function move(id: number, lane: number, before?: number) {
    const issue = items.find((i) => i.id === id);
    reset();
    if (!issue || id === before) return;
    const next = items.filter((i) => i.id !== id);
    const idx = next.findIndex((i) => i.id === before);
    next.splice(idx < 0 ? next.length : idx, 0, { ...issue, lane });
    set(next);
  }
  function place(e: DragEvent<HTMLElement>, lane: number) {
    if (drag === undefined) return;
    e.preventDefault();
    const before =
      order === "手动排序"
        ? Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-issue]")).find((card) => {
            const box = card.getBoundingClientRect();
            return e.clientY < box.top + box.height / 2;
          })?.dataset.issue
        : undefined;
    const pos = before ? Number(before) : undefined;
    if (e.type === "drop") move(drag, lane, pos);
    else mark({ lane, before: pos });
  }
  function create(lane: number) {
    edit({ comments: 0, links: 0, title: "", description: "", owner: owner === "所有负责人" ? owners[0] : owner, lane, id: 0 });
  }
  function save(issue: Issue) {
    const next = { ...issue, title: issue.title.trim(), description: issue.description.trim() };
    if (!next.title) return;
    if (issue.id) set(items.map((i) => (i.id === next.id ? next : i)));
    else set([{ ...next, id: Math.max(...items.map((i) => i.id)) + 1 }, ...items]);
    if (owner !== next.owner) assign("所有负责人");
    if (status !== "全部" && (status === "已完成") !== (next.lane === 3)) filter("全部");
    edit(undefined);
  }
  return (
    <AgentScreen
      slug="kanban"
      tools={
        <Button size="sm" onClick={() => create(status === "已完成" ? 3 : 1)}>
          新建事项
        </Button>
      }
    >
      <div className="flex h-full min-h-0 flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-auto flex gap-1">
            {["全部", "进行中", "已完成"].map((s, i) => (
              <Button variant="unstyled"
                key={s}
                aria-pressed={status === s}
                onClick={() => filter(s)}
                className="cursor-pointer rounded-lg px-2 py-1.5 text-fg-grey-600 aria-pressed:bg-fg-grey-100 aria-pressed:text-fg-black"
              >
                {s} · {items.filter((item) => !i || (item.lane === 3) === (i === 2)).length}
              </Button>
            ))}
          </div>
          <NativeSelect
            className={control}
            aria-label="筛选负责人"
            value={owner}
            onChange={(e) => assign(e.target.value)}
          >
            {options(["所有负责人", ...owners])}
          </NativeSelect>
          <NativeSelect className={control} aria-label="事项排序" value={order} onChange={(e) => sort(e.target.value)}>
            {options(["手动排序", "最新创建", "标题排序"])}
          </NativeSelect>
          <Button size="sm" variant="secondary" onClick={() => toggle(!list)}>
            {list ? "看板" : "列表"}
          </Button>
        </div>
        <div
          className={cn(
            "min-h-0 flex-1 overflow-auto",
            !list && "grid grid-cols-[repeat(4,minmax(240px,1fr))] gap-3",
          )}
          data-board
        >
          {lanes.map((label, lane) => {
            const rows = visible.filter((i) => i.lane === lane);
            if (list && !rows.length) return null;
            return (
              <section
                key={lane}
                data-lane={lane}
                aria-label={label}
                onDragOver={(e) => place(e, lane)}
                onDrop={(e) => place(e, lane)}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) mark(undefined);
                }}
                className={cn("group/lane forge-fade-up rounded-xl", !list && "min-h-full bg-fg-grey-50 p-2")}
                style={{ animationDelay: lane * 45 + "ms" }}
              >
                <div className="flex items-center gap-2 px-2 py-2">
                  <span className={cn("size-2 rounded-full", dots[lane])} />
                  <h2 className="font-medium">{label}</h2>
                  <span className="text-xs text-fg-grey-600">{rows.length}</span>
                  <Button variant="unstyled"
                    aria-label={"添加到" + label}
                    className="ml-auto size-7 cursor-pointer rounded-lg text-lg hover:bg-fg-grey-100 pointer-fine:opacity-0 group-hover/lane:opacity-100 focus:opacity-100"
                    onClick={() => create(lane)}
                  >
                    +
                  </Button>
                </div>
                {rows.map((item, i) => (
                  <article
                    key={item.id}
                    data-issue={item.id}
                    draggable={!list}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", item.title);
                      e.dataTransfer.effectAllowed = "move";
                      pick(item.id);
                    }}
                    onDragEnd={reset}
                    className={cn(
                      "mb-2 rounded-lg border border-fg-grey-100 bg-background p-3",
                      list ? "flex flex-wrap items-center gap-3" : "cursor-grab shadow-sm",
                      drag === item.id ? "opacity-40" : "forge-fade-up",
                      target?.before === item.id && "ring-2 ring-fg-blue",
                    )}
                    style={{ animationDelay: lane * 45 + i * 35 + "ms" }}
                  >
                    {target?.before === item.id && <div data-drop className="-mt-3 mb-2 h-0.5 bg-fg-blue" />}
                    <Button variant="unstyled"
                      className="block min-w-0 flex-1 cursor-pointer text-left [overflow-wrap:anywhere]"
                      onClick={() => edit(item)}
                    >
                      <span className="block font-medium">{item.title}</span>
                      <span className="mt-1 line-clamp-2 text-xs leading-5 text-fg-grey-600">
                        {item.description}
                      </span>
                    </Button>
                    <div
                      className={cn("flex flex-wrap items-center gap-2 text-xs text-fg-grey-600", !list && "mt-4")}
                    >
                      <span>#{item.id}</span>
                      <span>{item.owner}</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <ChatRoundLinear size={14} aria-hidden="true" />
                        <span className="sr-only">评论数</span>{item.comments}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <LinkLinear size={14} aria-hidden="true" />
                        <span className="sr-only">链接数</span>{item.links}
                      </span>
                      <NativeSelect
                        aria-label={"移动" + item.title}
                        className="ml-auto max-w-full cursor-pointer rounded bg-fg-grey-50 p-1"
                        value={item.lane}
                        onChange={(e) => move(item.id, Number(e.target.value))}
                      >
                        {lanes.map((l, n) => (
                          <option value={n} key={n}>
                            {l}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                  </article>
                ))}
                {target?.lane === lane && !target.before && <div data-drop className="h-0.5 bg-fg-blue" />}
              </section>
            );
          })}
          {list && !visible.length && <p className="p-12 text-center text-fg-grey-600">没有匹配的事项</p>}
        </div>
      </div>
      <Modal
        open={!!draft}
        title={draft?.id ? "编辑事项" : "新建事项"}
        onOpenChange={(v) => {
          if (!v) edit(undefined);
        }}
        mobileSheet
      >
        {draft && (
          <form
            className="forge-fade-up flex flex-col gap-4 p-5"
            onSubmit={(e) => {
              e.preventDefault();
              save(draft);
            }}
          >
            <NativeInput
              className={control}
              placeholder="事项标题"
              aria-label="事项标题"
              maxLength={90}
              value={draft.title}
              onChange={(e) => edit({ ...draft, title: e.target.value })}
            />
            <NativeTextArea
              className={control}
              placeholder="说明"
              aria-label="事项说明"
              rows={4}
              value={draft.description}
              onChange={(e) => edit({ ...draft, description: e.target.value })}
            />
            <NativeSelect
              className={control}
              aria-label="负责人"
              value={draft.owner}
              onChange={(e) => edit({ ...draft, owner: e.target.value })}
            >
              {options(owners)}
            </NativeSelect>
            <NativeSelect
              className={control}
              aria-label="优先级"
              value={draft.lane}
              onChange={(e) => edit({ ...draft, lane: Number(e.target.value) })}
            >
              {lanes.map((l, n) => (
                <option value={n} key={n}>
                  {l}
                </option>
              ))}
            </NativeSelect>
            <Button type="submit" disabled={!draft.title.trim()}>
              {draft.id ? "保存" : "创建事项"}
            </Button>
          </form>
        )}
      </Modal>
    </AgentScreen>
  );
}
