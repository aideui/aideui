"use client";
import { NativeInput, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useState, useRef } from "react";
import { Button, Modal, cn, Toggle } from "@aideui/core";
import { AgentScreen, Mark } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
const samples = [
  ["品牌语气", "写作", "润色对外文案，保留团队常用措辞。", "起草公告或改写邮件", "品牌指南", 18],
  ["周报汇总", "写作", "提炼项目进度、阻碍和下周安排。", "整理每周进度", "团队周报", 12],
  ["访谈摘要", "研究", "从访谈中提取关键事实和原话。", "分析访谈纪要", "访谈记录", 6],
  ["深度研究", "研究", "交叉核对信息来源，标出分歧。", "核查行业数据", "行业资料", 14],
  ["竞品追踪", "研究", "汇总产品更新和价格变化。", "比较竞品动态", "关注列表", 9],
  ["表格分析", "数据", "检查异常值并总结趋势。", "分析经营数据", "上传的表格", 21],
  ["阅读报告", "研究", "从长篇报告中定位关键段落。", "检索报告", "报告附件", 0],
  ["图表制作", "数据", "将经营指标整理成趋势图。", "展示增长变化", "指标明细", 0],
  ["会议纪要", "写作", "按责任人梳理会后待办。", "整理会议", "会议记录", 0],
] as const;
type Skill = {
  id: number;
  name: string;
  category: string;
  text: string;
  trigger: string;
  needs: string;
  runs: number;
  enabled: boolean;
  added: boolean;
};
const initial: Skill[] = samples.map(([name, category, text, trigger, needs, runs], id) => ({
  name,
  category,
  text,
  trigger,
  needs,
  runs,
  id,
  enabled: id !== 2,
  added: runs > 0,
}));
const routes = ["描述", "手写", "上传", "浏览"];
export default function Skills() {
  const mobile = useTemplateMobile(),
    reduced = useReducedMotion();
  const [items, set] = useState(initial);
  const [selection, select] = useState<number | null>();
  const [query, search] = useState(""),
    [category, filter] = useState("全部");
  const [route, open] = useState<number | null>(null);
  const [name, rename] = useState(""),
    [text, edit] = useState(""),
    [error, warn] = useState("");
  const reader = useRef(0);
  const visible = items.filter(
    (s) =>
      (category === "全部" || category === s.category) &&
      (s.name + s.text).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const item = visible.find((s) => s.id === (selection === undefined && !mobile ? 0 : selection));
  function update(s: Skill, patch: Partial<Skill>) {
    set(items.map((a) => (a === s ? { ...s, ...patch } : a)));
  }
  function change(i: number | null) {
    reader.current++;
    open(i);
    rename("");
    edit("");
    warn("");
  }
  async function read(file?: File) {
    const token = ++reader.current;
    rename("");
    edit("");
    warn("");
    if (!file) return;
    if (!/\.(txt|md)$/i.test(file.name) || file.size > 100000)
      return warn("请选择 100 KB 以内的 Markdown 或文本文件");
    try {
      const content = await file.text();
      if (reader.current === token) {
        rename(file.name.replace(/\.[^.]+$/, "").slice(0, 40));
        edit(content);
        if (!content.trim()) warn("文件内容为空");
      }
    } catch {
      if (reader.current === token) warn("读取失败，请重新选择文件");
    }
  }
  function show(id: number) {
    filter("全部");
    search("");
    select(id);
    change(null);
  }
  function add(s: Skill) {
    update(s, { added: true, enabled: true });
    show(s.id);
  }
  const duplicate = items.some((s) => s.name === name.trim());
  return (
    <AgentScreen
      slug="skills"
      tools={
        <>
          <NativeInput
            type="search"
            aria-label="搜索技能"
            className="w-32 rounded-lg bg-fg-grey-50 p-2"
            placeholder="搜索技能"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              select(null);
            }}
          />
          <Button size="sm" onClick={() => change(0)}>
            新建技能
          </Button>
        </>
      }
      detailLabel="技能详情"
      onClose={() => select(null)}
      detail={
        item && (
          <div className="space-y-5 leading-6">
            <Mark name={item.name} tone={item.id % 4} />
            <h3 className="break-all font-semibold">
              {item.name} · {item.added ? (item.enabled ? "已启用" : "已停用") : "未添加"}
            </h3>
            <p className="max-h-44 overflow-auto whitespace-pre-wrap break-all">{item.text}</p>
            {item.added ? (
              <div className="flex gap-2">
                <Button size="sm" onClick={() => update(item, { enabled: !item.enabled })}>
                  {item.enabled ? "停用" : "启用"}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => update(item, { added: false, enabled: false })}
                >
                  移除
                </Button>
              </div>
            ) : (
              <Button onClick={() => add(item)}>添加技能</Button>
            )}
            <h4>近 7 天运行 · {item.runs} 次</h4>
            {item.runs > 0 && (
              <div className="flex h-20 items-end gap-2">
                {[1, 0, 3, 1, 2, 4, 2].map((weight, i) => {
                  const count =
                    Math.floor((item.runs * weight) / 13) +
                    (i === 6
                      ? item.runs - [1, 0, 3, 1, 2, 4, 2].reduce((n, w) => n + Math.floor((item.runs * w) / 13), 0)
                      : 0);
                  return (
                    <span
                      key={i}
                      title={count + " 次"}
                      className="flex-1 rounded-t bg-fg-blue/60"
                      style={{ height: count * 12 }}
                    />
                  );
                })}
              </div>
            )}
            <h4>触发条件</h4>
            <p className="break-all rounded-lg bg-fg-grey-50 p-3">{item.trigger}</p>
            <h4>所需资料</h4>
            <p>{item.needs}</p>
          </div>
        )
      }
    >
      <div className="@container space-y-6 p-4">
        <div className="flex flex-wrap gap-2">
          {["全部", "写作", "研究", "数据", "自定义"].map((c) => (
            <Button variant="unstyled"
              type="button"
              key={c}
              aria-pressed={category === c}
              onClick={() => {
                filter(c);
                select(null);
              }}
              className="cursor-pointer rounded-full px-3 py-1 aria-pressed:bg-fg-grey-100"
            >
              {c}
            </Button>
          ))}
        </div>
        <LayoutGroup>
          {[true, false].map((added) => {
            const list = visible.filter((s) => s.added === added);
            return (
              <div key={String(added)} data-installed={String(added)}>
                <h2 className="mb-3 font-medium">
                  {added ? "已添加" : "发现技能"} · {list.length}
                </h2>
                <div className="grid gap-3 @[460px]:grid-cols-2 @[740px]:grid-cols-3">
                  {list.map((s) => (
                    <motion.article
                      key={s.id}
                      layoutId={"skill-" + s.id}
                      transition={{ duration: reduced ? 0 : 0.35 }}
                      className={cn(
                        "relative min-w-0 rounded-xl border border-fg-grey-100 p-3",
                        item === s && "ring-2 ring-fg-blue/40",
                      )}
                    >
                      <Button variant="unstyled"
                        type="button"
                        data-skill={s.id}
                        aria-pressed={item === s}
                        onClick={() => select(s.id)}
                        className="w-full cursor-pointer text-left"
                      >
                        <span className="flex items-center gap-2 break-all pr-12 font-medium">
                          <Mark name={s.name} tone={s.id % 4} />
                          {s.name}
                        </span>
                        <span className="my-2 line-clamp-2 min-h-10 break-all text-sm text-fg-grey-600">
                          {s.text}
                        </span>
                        <span className="text-xs text-fg-grey-600">
                          {s.category} · {added ? s.runs + " 次运行" : "可添加"}
                        </span>
                      </Button>
                      <div className="absolute right-3 top-3">
                        {added ? (
                          <Toggle
                            ariaLabel={"启用" + s.name}
                            checked={s.enabled}
                            onChange={() => update(s, { enabled: !s.enabled })}
                          />
                        ) : (
                          <Button variant="unstyled"
                            type="button"
                            aria-label={"添加" + s.name}
                            className="size-7 cursor-pointer rounded-full bg-fg-grey-100"
                            onClick={() => add(s)}
                          >
                            ＋
                          </Button>
                        )}
                      </div>
                    </motion.article>
                  ))}
                </div>
              </div>
            );
          })}
        </LayoutGroup>
        {!visible.length && <p>暂无匹配技能</p>}
        <Modal
          open={route !== null}
          onOpenChange={(v) => {
            if (!v) change(null);
          }}
          title="新建技能"
          mobileSheet
        >
          <div className="space-y-4 p-5">
            <div className="flex gap-2">
              {routes.map((label, i) => (
                <Button variant="unstyled"
                  type="button"
                  key={label}
                  aria-pressed={i === route}
                  onClick={() => change(i)}
                  className="cursor-pointer rounded-lg px-2 py-1 aria-pressed:bg-fg-grey-100"
                >
                  {label}
                </Button>
              ))}
            </div>
            {route === 3 ? (
              items.every((s) => s.added) ? (
                <p>已添加全部技能</p>
              ) : (
                items
                  .filter((s) => !s.added)
                  .map((s) => (
                    <Button key={s.id} variant="secondary" onClick={() => add(s)}>
                      添加{s.name}
                    </Button>
                  ))
              )
            ) : (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!name.trim() || !text.trim() || duplicate) return;
                  const id = items.length;
                  set([
                    {
                      id,
                      name: name.trim(),
                      category: "自定义",
                      text: text.trim(),
                      trigger: route === 0 ? text.trim().slice(0, 80) : "按名称调用",
                      needs: "当前会话",
                      runs: 0,
                      enabled: true,
                      added: true,
                    },
                    ...items,
                  ]);
                  show(id);
                }}
              >
                {route === 2 && (
                  <NativeInput
                    type="file"
                    className="w-full"
                    aria-label="选择技能文件"
                    accept=".md,.txt"
                    onChange={(e) => read(e.target.files?.[0])}
                  />
                )}
                {error && <p role="alert">{error}</p>}
                <NativeInput
                  aria-label="技能名称"
                  placeholder="技能名称"
                  maxLength={40}
                  value={name}
                  onChange={(e) => rename(e.target.value)}
                  className="w-full rounded-lg bg-fg-grey-50 p-3"
                />
                {duplicate && <p role="alert">技能名称已存在</p>}
                <NativeTextArea
                  aria-label="技能内容"
                  rows={5}
                  className="w-full rounded-lg bg-fg-grey-50 p-3"
                  placeholder={route === 0 ? "描述何时使用，以及希望完成的工作" : "填写技能指令"}
                  value={text}
                  onChange={(e) => edit(e.target.value)}
                />
                <p className="text-xs text-fg-grey-600">仅在本页预览，不会执行指令或上传文件。</p>
                <Button type="submit" disabled={!name.trim() || !text.trim() || duplicate || !!error}>
                  保存技能
                </Button>
              </form>
            )}
          </div>
        </Modal>
      </div>
    </AgentScreen>
  );
}
