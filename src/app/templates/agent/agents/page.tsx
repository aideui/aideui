"use client";
import { NativeInput, NativeSelect } from "@aideui/core/components/ui/native-controls";
import { useTemplateMobile } from "../../_shared/use-template-mobile";
import { useRef, useState } from "react";
import { Button, Modal, cn } from "@aideui/core";
import { AgentScreen, Mark, colors, usePageKeys } from "../_screen";

const samples = [
  ["研究助手", "跟踪企业动态", "读取青山科技的融资资料", "网页检索", "公司库 · 只读"],
  ["审阅助手", "核对尽调报告", "复核松谷医疗的财务摘要", "差异比对", "文档 · 批注"],
  ["写作助手", "准备投后月报", "汇总本月客户访谈", "报告写作", "云盘 · 草稿"],
  ["数据助手", "整理经营数据", "核对第三季度报表", "表格分析", "财务表 · 只读"],
  ["日程助手", "安排项目会议", "同步复盘会时间", "日历规划", "日历 · 确认后写入"],
  ["归档助手", "维护项目档案", "整理尽调附件", "文件分类", "云盘 · 只读"],
];
const models = ["通用", "深度推理", "轻量"];
const empty = { name: "", role: "", model: models[0], tone: 0 };
const initial = samples.map(([name, role, task, skill, access], i) => ({
  name,
  role,
  task,
  skill,
  access,
  tone: i % 4,
  model: models[i % 3],
  paused: i === 5,
  messages: [] as string[],
  runs: [3 + i, 7, 2, 5 + i, 1, 6, 2 + i],
}));
export default function Team() {
  const [members, set] = useState(initial);
  const mobile = useTemplateMobile();
  const [selection, show] = useState<number | null>();
  const selected = selection === undefined ? (mobile ? undefined : 0) : (selection ?? undefined);
  const [cursor, focus] = useState(0);
  const [filter, choose] = useState("全部");
  const [draft, edit] = useState(empty);
  const [creating, toggle] = useState(false);
  const [message, type] = useState("");
  const grid = useRef<HTMLDivElement>(null);
  const ids = members
    .map((_, i) => i)
    .filter((i) => filter === "全部" || (filter === "已暂停") === members[i].paused);
  const active = ids.includes(cursor) ? cursor : ids[0];
  const member = selected === undefined ? undefined : members[selected];
  function open(i: number) {
    focus(i);
    show(i);
    type("");
  }
  function patch(data: Partial<(typeof initial)[number]>) {
    set((prev) => prev.map((m, i) => (i === selected ? { ...m, ...data } : m)));
  }
  usePageKeys((e) => {
    if (active === undefined) return;
    const key = e.key.toLowerCase();
    if (
      key === "enter" &&
      (!(e.target instanceof Element) || !e.target.closest("button,a") || e.target.closest("[data-member]"))
    ) {
      e.preventDefault();
      open(active);
      return;
    }
    if (!grid.current) return;
    const columns = getComputedStyle(grid.current).gridTemplateColumns.split(" ").length;
    const delta = (
      { j: 1, k: -1, arrowup: -columns, arrowdown: columns, arrowleft: -1, arrowright: 1 } as Record<
        string,
        number
      >
    )[key];
    if (!delta) return;
    e.preventDefault();
    const next = ids[ids.indexOf(active) + delta];
    if (next === undefined) return;
    focus(next);
    grid.current.querySelector<HTMLButtonElement>('[data-member="' + next + '"]')?.focus();
  });
  const duplicate = creating && members.some((m) => m.name === draft.name.trim());
  return (
    <AgentScreen
      slug="agents"
      tools={
        <>
          <NativeSelect
            aria-label="成员状态"
            value={filter}
            className="rounded-lg bg-fg-grey-50 p-2"
            onChange={(e) => {
              choose(e.target.value);
              show(null);
            }}
          >
            {["全部", "工作中", "已暂停"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </NativeSelect>
          <Button
            size="sm"
            onClick={() => {
              edit(empty);
              toggle(true);
            }}
          >
            新建智能体
          </Button>
        </>
      }
      detailLabel="成员档案"
      onClose={() => show(null)}
      detail={
        member && (
          <div className="space-y-4">
            <Mark name={member.name} tone={member.tone} />
            <h3 className="break-all text-lg font-semibold">{member.name}</h3>
            <p>
              {member.model} · {member.paused ? "已暂停" : member.task}
            </p>
            <Button variant="secondary" size="sm" onClick={() => patch({ paused: !member.paused })}>
              {member.paused ? "恢复运行" : "暂停运行"}
            </Button>
            <h4>近七日运行 · {member.runs.reduce((a, b) => a + b, 0)} 次</h4>
            <div className="flex h-16 items-end gap-2">
              {member.runs.map((v, i) => (
                <span
                  key={i}
                  title={v + " 次"}
                  className="flex-1 rounded-t bg-fg-blue/60"
                  style={{ height: v * 5 }}
                />
              ))}
            </div>
            <p className="break-all">指令 · {member.role}</p>
            <p>技能 · {member.skill}</p>
            <p>权限 · {member.access}</p>
            <div aria-live="polite">
              {member.messages.map((m, i) => (
                <p className="mb-2 break-all rounded-lg bg-fg-grey-50 p-2" key={i}>
                  {m}
                </p>
              ))}
            </div>
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!message.trim() || member.paused) return;
                patch({ messages: [...member.messages, message.trim()] });
                type("");
              }}
            >
              <NativeInput
                className="w-full rounded-lg border border-fg-grey-200 p-2"
                aria-label="成员消息"
                placeholder="给成员留言"
                value={message}
                onChange={(e) => type(e.target.value)}
              />
              <Button size="sm" type="submit" disabled={!message.trim() || member.paused}>
                发送消息
              </Button>
              <p className="text-xs text-fg-grey-600">仅记录在当前页</p>
            </form>
          </div>
        )
      }
    >
      <div ref={grid} className="grid gap-3 p-4 @[490px]:grid-cols-2 @[870px]:grid-cols-3">
        {ids.map((i) => {
          const m = members[i];
          return (
            <Button variant="unstyled"
              type="button"
              key={m.name}
              data-member={i}
              aria-pressed={selected === i}
              onFocus={() => focus(i)}
              onClick={() => open(i)}
              className={cn(
                "relative cursor-pointer space-y-3 overflow-hidden rounded-xl border border-fg-grey-200 p-4 text-left shadow-sm hover:bg-fg-grey-50 aria-pressed:border-fg-blue",
                i === active && "ring-2 ring-fg-blue/20",
                i >= initial.length && "motion-safe:animate-[member-enter_400ms_ease-out]",
              )}
            >
              {i >= initial.length && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-1 rounded-xl border-2 border-fg-blue opacity-0 motion-safe:animate-[ping_750ms_ease-out_1]"
                />
              )}
              <span className="flex items-center gap-2">
                <Mark name={m.name} tone={m.tone} />
                <strong className="min-w-0 flex-1 truncate">{m.name}</strong>
                <span className="text-xs text-fg-grey-600">{m.paused ? "已暂停" : "工作中"}</span>
              </span>
              <span className="block truncate">{m.role}</span>
              <span className="block text-xs text-fg-grey-600">
                {m.model} · {m.skill}
              </span>
            </Button>
          );
        })}
        {!ids.length && <p>暂无符合条件的成员</p>}
      </div>
      <style>{`@keyframes member-enter{from{filter:blur(6px);transform:translateY(-10px);opacity:0}to{filter:none;transform:none;opacity:1}}`}</style>
      <Modal open={creating} onOpenChange={toggle} title="新建智能体" mobileSheet>
        <form
          className="space-y-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.name.trim() || !draft.role.trim() || duplicate) return;
            set([
              ...members,
              {
                ...draft,
                name: draft.name.trim(),
                role: draft.role.trim(),
                task: "等待任务",
                skill: "对话",
                access: "尚未授权",
                paused: false,
                messages: [],
                runs: Array(7).fill(0),
              },
            ]);
            choose("全部");
            toggle(false);
            open(members.length);
          }}
        >
          <Mark name={draft.name || "?"} tone={draft.tone} />
          {(["name", "role"] as const).map((k) => (
            <label className="block" key={k}>
              {k === "name" ? "名字" : "职责"}
              <NativeInput
                required
                className="mt-1 w-full rounded-lg border border-fg-grey-200 p-2"
                value={draft[k]}
                onChange={(e) => edit({ ...draft, [k]: e.target.value })}
              />
            </label>
          ))}
          {duplicate && (
            <p role="alert" className="text-fg-red">
              名称已使用
            </p>
          )}
          <NativeSelect
            aria-label="选择模型"
            className="rounded-lg bg-fg-grey-50 p-2"
            value={draft.model}
            onChange={(e) => edit({ ...draft, model: e.target.value })}
          >
            {models.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </NativeSelect>
          <div className="flex gap-3">
            {colors.map((c, i) => (
              <Button variant="unstyled"
                type="button"
                aria-label={["蓝色", "绿色", "紫色", "黄色"][i]}
                aria-pressed={i === draft.tone}
                className={cn(
                  "size-6 cursor-pointer rounded-full bg-current aria-pressed:ring-2 aria-pressed:ring-offset-2",
                  c,
                )}
                key={c}
                onClick={() => edit({ ...draft, tone: i })}
              />
            ))}
          </div>
          <Button type="submit" disabled={!draft.name.trim() || !draft.role.trim() || duplicate}>
            创建成员
          </Button>
        </form>
      </Modal>
    </AgentScreen>
  );
}
