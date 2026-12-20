"use client";
import { NativeInput, NativeTable, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTemplateMobile } from "../../_shared/use-template-mobile";
import { useState } from "react";
import { Button, cn } from "@aideui/core";
import { AgentScreen, Mark, usePageKeys } from "../_screen";
import { FileTabs, useFiles } from "../../ai-chat/_workspace";

const queue = [
  {
    project: "青山科技",
    agent: "研究助手",
    title: "尽调报告采用哪种结构？",
    options: [
      ["结论优先", "适合投委会快速决策", "细节需翻至附录"],
      ["按主题展开", "便于交叉核对", "篇幅较长"],
      ["时间线", "体现企业发展历程", "财务数据较分散"],
    ],
  },
  {
    project: "松谷医疗",
    agent: "写作助手",
    title: "选择一版月报封面",
    options: [
      ["数据版", "突出核心指标", "文字空间较少"],
      ["简洁版", "适合手机阅读", "首屏不展示趋势"],
    ],
  },
  {
    project: "星澜能源",
    agent: "审阅助手",
    title: "是否提交风险提示？",
    options: [
      ["批准", "及时提醒项目组", "仍需人工确认事实"],
      ["拒绝", "暂时保留草稿", "项目组不会收到提示"],
    ],
  },
  { project: "青山科技", agent: "日程助手", title: "下次访谈需要补充什么问题？", options: [] },
  {
    project: "松谷医疗",
    agent: "数据助手",
    title: "财务表采用什么比较口径？",
    options: [
      ["同比", "降低季节性影响", "需要上年同期数据"],
      ["环比", "突出最近变化", "季节波动会影响判断"],
    ],
  },
];
const resources = ["尽调笔记", "经营表格", "资料文件夹"];
export default function Inbox() {
  const [ids, order] = useState(queue.map((_, i) => i));
  const [answers, edit] = useState<Record<number, string>>({});
  const [done, finish] = useState<number[]>([]);
  const [showDone, history] = useState(false);
  const [sent, mark] = useState<number>();
  const mobile = useTemplateMobile();
  const reduce = useReducedMotion();
  const [open, toggle] = useState<boolean>();
  const [content, save] = useState<Record<string, string>>({});
  const tabs = useFiles("项目");
  const id = ids[0],
    item = queue[id];
  const answer = answers[id] ?? "";
  function choose(text: string) {
    edit((prev) => ({ ...prev, [id]: text }));
    mark(undefined);
  }
  function send() {
    if (!item || showDone || !answer.trim()) return;
    mark(id);
    finish([id, ...done]);
    order(ids.slice(1));
    toggle(undefined);
    tabs.select("项目");
  }
  function change(next: number[]) {
    order(next);
    mark(undefined);
    toggle(undefined);
    tabs.select("项目");
  }
  usePageKeys((e) => {
    if (!item || showDone) return;
    const option = item.options[Number(e.key) - 1];
    if (option) {
      e.preventDefault();
      choose(option[0]);
    }
    if (e.key === "Enter" && (!(e.target instanceof Element) || !e.target.closest("button,a"))) {
      e.preventDefault();
      send();
    }
  });
  function editor(key: string, value: string, label: string) {
    const field = item.project + ":" + key;
    return (
      <NativeInput
        aria-label={label}
        className="w-full min-w-0 rounded-lg border border-fg-grey-200 bg-background p-2"
        value={content[field] ?? value}
        onChange={(e) => save({ ...content, [field]: e.target.value })}
      />
    );
  }
  const field = item?.project + ":note";
  const detail = item && (
    <div className="space-y-4">
      <FileTabs {...tabs} />
      {tabs.current === "项目" ? (
        <>
          <Mark name={item.agent} tone={id % 4} />
          <h3 className="font-semibold">{item.project}</h3>
          <p>{item.agent} · 等待你的决定</p>
          <ol className="space-y-2 text-fg-grey-700">
            <li>✓ 收集项目资料</li>
            <li>✓ 整理待确认项</li>
            <li className="text-fg-blue">● 确认处理方式</li>
          </ol>
          <h4 className="font-medium">关联资料</h4>
          {resources.map((name) => (
            <Button variant="unstyled"
              type="button"
              className="block w-full cursor-pointer rounded-lg border border-fg-grey-200 p-3 text-left hover:bg-fg-grey-50"
              key={name}
              onClick={() => tabs.open(name)}
            >
              {name}
            </Button>
          ))}
        </>
      ) : tabs.current === resources[0] ? (
        <NativeTextArea
          aria-label="编辑笔记"
          className="min-h-60 w-full rounded-xl border border-fg-grey-200 p-3"
          value={content[field] ?? item.project + " · 待补充访谈记录和经营数据。"}
          onChange={(e) => save({ ...content, [field]: e.target.value })}
        />
      ) : tabs.current === resources[1] ? (
        <NativeTable caption="季度收入" className="w-full text-left">
          <thead>
            <tr>
              <th>季度</th>
              <th>收入（万元）</th>
            </tr>
          </thead>
          <tbody>
            {["一季度", "二季度", "三季度"].map((q, i) => (
              <tr key={q}>
                <td className="whitespace-nowrap py-3 pr-2">{q}</td>
                <td>{editor(q, String(820 + i * 60), q + "收入")}</td>
              </tr>
            ))}
          </tbody>
        </NativeTable>
      ) : (
        <div className="space-y-3">
          {["融资记录", "访谈资料", "分析报告"].map((f, i) => (
            <label key={f} className="block">
              文件夹 {i + 1}
              {editor("folder" + i, f, "文件夹 " + (i + 1))}
            </label>
          ))}
        </div>
      )}
      <p className="text-xs text-fg-grey-600">修改仅在当前页面保留。</p>
    </div>
  );
  return (
    <AgentScreen
      slug="inbox"
      tools={
        <>
          {["待处理", "已完成"].map((t, i) => (
            <Button variant="unstyled"
              type="button"
              key={t}
              aria-pressed={showDone === !!i}
              className="cursor-pointer rounded-lg px-3 py-1.5 aria-pressed:bg-fg-grey-100"
              onClick={() => {
                history(!!i);
                mark(undefined);
                toggle(undefined);
              }}
            >
              {t} {i ? done.length : ids.length}
            </Button>
          ))}
        </>
      }
      detailLabel="项目资料"
      detail={!showDone && (open ?? !mobile) ? detail : undefined}
      onClose={!showDone && item ? () => toggle(false) : undefined}
    >
      {showDone ? (
        <div className="space-y-3 p-4">
          {!done.length && <p>暂无已完成事项</p>}
          {done.map((n) => (
            <article key={n} className="space-y-2 rounded-xl border border-fg-grey-200 p-4">
              <strong>{queue[n].title}</strong>
              <p className="break-all">{answers[n]}</p>
              <Button
                variant="secondary"
                onClick={() => {
                  finish(done.filter((i) => i !== n));
                  change([n, ...ids]);
                  history(false);
                }}
              >
                重新打开
              </Button>
            </article>
          ))}
        </div>
      ) : (
        <div className="flex min-h-full flex-col @[660px]:flex-row">
          <div className="flex max-h-40 shrink-0 flex-col gap-1 overflow-auto border-b border-fg-grey-100 p-2 @[660px]:max-h-none @[660px]:w-52 @[660px]:border-r">
            <AnimatePresence initial={false}>
              {ids.map((n) => (
                <motion.button
                  key={n}
                  exit={{ height: 0, opacity: 0, padding: 0 }}
                  transition={{ duration: reduce ? 0 : 0.24 }}
                  type="button"
                  aria-pressed={n === id}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg p-2 text-left hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100"
                  onClick={() => {
                    order((current) => (current.includes(n) ? [n, ...current.filter((i) => i !== n)] : current));
                    mark(undefined);
                    toggle(undefined);
                    tabs.select("项目");
                  }}
                >
                  <Mark name={queue[n].agent} tone={n % 4} />
                  <span className="min-w-0">
                    <span className="block truncate">{queue[n].title}</span>
                    <span className="text-xs text-fg-grey-600">{queue[n].project}</span>
                  </span>
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
          <div className="mx-auto w-full min-w-0 max-w-xl flex-1 p-5">
            <output aria-live="polite" className="mb-4 flex items-center gap-2 text-xs text-fg-grey-600">
              {sent !== undefined && (
                <svg key={sent} aria-hidden viewBox="0 0 20 20" className="size-5 text-fg-green-500">
                  <path
                    d="M3 10L8 15L17 5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    pathLength="1"
                    strokeDasharray="1"
                    className="motion-safe:animate-[forge-check-draw_360ms_ease-out]"
                  />
                </svg>
              )}
              {sent !== undefined ? "已发送，" : ""}剩余 {ids.length} 条
            </output>
            {item ? (
              <article key={id} className="space-y-4 motion-safe:animate-[forge-fade-up_300ms_ease-out]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {item.agent} · {item.project}
                  </span>
                  <Button size="sm" variant="secondary" onClick={() => toggle(true)}>
                    查看资料
                  </Button>
                </div>
                <h2 className="text-xl font-semibold">{item.title}</h2>
                {item.options.length ? (
                  item.options.map(([label, pro, con], i) => (
                    <Button variant="unstyled"
                      type="button"
                      key={label}
                      aria-pressed={answer === label}
                      className={cn(
                        "block w-full cursor-pointer rounded-xl border border-fg-grey-200 p-4 text-left aria-pressed:border-fg-blue",
                        id === 1 && "bg-fg-grey-50",
                      )}
                      onClick={() => choose(label)}
                    >
                      {id === 1 && (
                        <span aria-hidden className="mb-3 flex h-16 items-end gap-2 rounded-lg bg-background p-2">
                          {(i ? [35, 35] : [40, 68, 52, 95]).map((h, j) => (
                            <span key={j} className="flex-1 rounded bg-fg-blue/60" style={{ height: h + "%" }} />
                          ))}
                        </span>
                      )}
                      <strong>
                        {i + 1} · {label}
                      </strong>
                      {answer === label && (
                        <span className="mt-2 block text-xs leading-6 text-fg-grey-700">
                          优势 · {pro}
                          <br />
                          代价 · {con}
                        </span>
                      )}
                    </Button>
                  ))
                ) : (
                  <NativeTextArea
                    aria-label="填写答复"
                    className="w-full rounded-xl border border-fg-grey-200 p-3"
                    value={answer}
                    onChange={(e) => choose(e.target.value)}
                  />
                )}
                <div className="flex justify-end gap-2">
                  <Button
                    variant="secondary"
                    disabled={ids.length < 2}
                    onClick={() => change([...ids.slice(1), id])}
                  >
                    稍后处理
                  </Button>
                  <Button disabled={!answer.trim()} onClick={send}>
                    发送
                  </Button>
                </div>
                <p className="text-xs text-fg-grey-600">本地决策队列，不会发送外部消息。</p>
              </article>
            ) : (
              <p>已处理全部决策</p>
            )}
          </div>
        </div>
      )}
    </AgentScreen>
  );
}
