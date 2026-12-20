"use client";
import { NativeInput, NativeSelect, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useState, useEffect } from "react";
import { Button, Modal, Toggle, cn } from "@aideui/core";
import { AgentScreen } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";

type Mode = "拦截" | "先审批" | "仅观察";
type Rule = { id: number; name: string; word: string; mode: Mode; enabled: boolean };
type Hit = {
  id: number;
  rule: number;
  time: number;
  text: string;
  state: "待审批" | "已拦截" | "已记录" | "已批准" | "已拒绝";
};
const initial: Rule[] = [
  { id: 0, name: "对外分享", word: "分享", mode: "先审批", enabled: true },
  { id: 1, name: "个人信息", word: "手机号", mode: "拦截", enabled: true },
  { id: 2, name: "敏感资料", word: "保密", mode: "拦截", enabled: true },
  { id: 3, name: "写入台账", word: "写入", mode: "先审批", enabled: true },
  { id: 4, name: "批量导出", word: "导出", mode: "仅观察", enabled: true },
  { id: 5, name: "外部邀请", word: "邀请", mode: "先审批", enabled: false },
];
const samples = [
  "分享项目周报给外部成员",
  "在摘要中展示手机号",
  "提取保密附件",
  "将阶段写入项目库",
  "导出季度明细",
  "邀请项目顾问",
];
const modes: Mode[] = ["拦截", "先审批", "仅观察"];
function event(rule: Rule, time: number, id: number, text: string): Hit {
  return {
    rule: rule.id,
    time,
    id,
    text,
    state: rule.mode === "先审批" ? "待审批" : rule.mode === "拦截" ? "已拦截" : "已记录",
  };
}
const seed = Array.from({ length: 15 }, (_, i) => event(initial[i % 5], -i * 3, 15 - i, samples[i % 5]));
export default function Guardrails() {
  const mobile = useTemplateMobile();
  const [rules, set] = useState(initial),
    [live, toggle] = useState(true);
  const [{ now, hits }, update] = useState({ now: 0, hits: seed });
  const [selection, select] = useState<number | null>(),
    [focus, highlight] = useState<number>();
  const [draft, edit] = useState(""),
    [result, report] = useState("");
  const [creating, open] = useState(false),
    [name, rename] = useState(""),
    [word, keyword] = useState(""),
    [mode, pick] = useState<Mode>("先审批");
  const id = selection === undefined && !mobile ? 0 : selection;
  const current = rules.find((r) => r.id === id);
  const related = hits.filter((h) => h.rule === id),
    chosen = related.find((h) => h.id === focus) ?? related.find((h) => h.state === "待审批") ?? related[0];
  const clash = rules.some((r) => r.name === name.trim() || r.word.toLowerCase() === word.trim().toLowerCase());
  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(
      () =>
        update((prev) => {
          const now = prev.now + 1,
            hits = prev.hits;
          if (now % 5) return { now, hits };
          const text = samples[(now / 5 - 1) % samples.length];
          const matches = rules.filter((r) => r.enabled && text.includes(r.word));
          const added = matches.map((r, i) => event(r, now, hits[0].id + matches.length - i, text));
          return {
            now,
            hits: [...added, ...hits].filter(
              (h, i) => i < 150 || h.state === "待审批" || h.id === focus || now - h.time < 60,
            ),
          };
        }),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [live, rules, focus]);
  function view(id: number | null, hit?: number) {
    select(id);
    highlight(hit);
    edit("");
    report("");
  }
  function patch(r: Rule, values: Partial<Rule>) {
    set(rules.map((t) => (t === r ? { ...t, ...values } : t)));
    report("");
  }
  function decide(hit: Hit, state: "已批准" | "已拒绝") {
    update((prev) => ({
      ...prev,
      hits: prev.hits.map((h) => (h.id === hit.id && h.state === "待审批" ? { ...h, state } : h)),
    }));
    highlight(hit.id);
    report("");
  }
  function test(r: Rule) {
    if (!draft.trim()) return;
    if (!r.enabled) return report("规则已关闭，未执行检查");
    if (!draft.toLowerCase().includes(r.word.toLowerCase())) return report("未命中当前规则");
    const hit = event(r, now, hits[0].id + 1, draft.trim());
    update({ now, hits: [hit, ...hits] });
    highlight(hit.id);
    report("命中 · " + hit.state);
  }
  const lane = hits.filter((h) => now - h.time < 60);
  return (
    <AgentScreen
      slug="guardrails"
      tools={
        <>
          <label className="flex items-center gap-2 text-xs">
            实时
            <Toggle ariaLabel="实时样本" checked={live} onChange={() => toggle(!live)} />
          </label>
          <Button
            size="sm"
            onClick={() => {
              rename("");
              keyword("");
              pick("先审批");
              open(true);
            }}
          >
            新建规则
          </Button>
        </>
      }
      detailLabel="规则详情"
      onClose={() => view(null)}
      detail={
        current && (
          <div className="space-y-4 leading-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="break-all font-semibold">{current.name}</h3>
              <Toggle
                ariaLabel="启用当前规则"
                checked={current.enabled}
                onChange={() => patch(current, { enabled: !current.enabled })}
              />
            </div>
            <p className="break-all">匹配文本 · {current.word}</p>
            <div className="flex flex-wrap gap-2">
              {modes.map((m) => (
                <Button variant="unstyled"
                  key={m}
                  type="button"
                  className="cursor-pointer rounded-md px-2 py-1 aria-pressed:bg-fg-grey-100"
                  aria-pressed={current.mode === m}
                  onClick={() => patch(current, { mode: m })}
                >
                  {m}
                </Button>
              ))}
            </div>
            {chosen && (
              <div className="space-y-2 rounded-lg bg-fg-grey-50 p-3">
                <p className="break-all">{chosen.text}</p>
                <p data-decision="" className={cn("text-xs", chosen.state === "已拦截" && "text-fg-red")}>
                  #{chosen.id} · {chosen.state}
                </p>
                {chosen.state === "待审批" && (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => decide(chosen, "已批准")}>
                      批准
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => decide(chosen, "已拒绝")}>
                      拒绝
                    </Button>
                  </div>
                )}
              </div>
            )}
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                test(current);
              }}
            >
              <NativeTextArea
                aria-label="测试文本"
                className="w-full rounded-lg bg-fg-grey-50 p-2"
                value={draft}
                onChange={(e) => {
                  edit(e.target.value);
                  report("");
                }}
                placeholder="输入一条样本测试当前规则"
                maxLength={300}
              />
              <Button type="submit" size="sm" variant="secondary" disabled={!draft.trim()}>
                测试规则
              </Button>
              <output className="block text-xs">{result}</output>
            </form>
            <h4>最近命中</h4>
            <div className="max-h-64 overflow-auto">
              {related.map((h) => (
                <Button variant="unstyled"
                  key={h.id}
                  type="button"
                  aria-pressed={chosen === h}
                  className="block w-full cursor-pointer rounded-lg p-2 text-left text-xs aria-pressed:bg-fg-grey-50"
                  onClick={() => highlight(h.id)}
                >
                  <span className="block truncate">{h.text}</span>#{h.id} · {h.state} · {now - h.time} 秒前
                </Button>
              ))}
            </div>
          </div>
        )
      }
    >
      <div className="space-y-5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">最近一分钟 · {lane.length} 次命中</h2>
          <output>{hits.filter((h) => h.state === "待审批").length} 项待审批</output>
        </div>
        <p className="text-xs text-fg-grey-600">
          仅检查本页样本文本。调整规则只影响后续检查，已生成的审批仍需单独处理。
        </p>
        <div className="overflow-auto">
          <div className="min-w-[320px]">
            <div className="flex gap-1 @[460px]:gap-3 text-xs text-fg-grey-600">
              <span className="w-20 @[460px]:w-32">规则</span>
              <span className="flex flex-1 justify-between">
                <span>60 秒前</span>
                <span>现在</span>
              </span>
              <span className="w-24 @[460px]:w-28">策略</span>
            </div>
            {rules.map((r) => (
              <div
                key={r.id}
                className={cn(
                  "flex items-center gap-1 @[460px]:gap-3 border-b border-fg-grey-100 py-3",
                  id === r.id && "bg-fg-grey-50",
                )}
              >
                <Button variant="unstyled"
                  type="button"
                  data-rule={r.id}
                  aria-pressed={id === r.id}
                  className="w-20 @[460px]:w-32 cursor-pointer truncate px-1 text-left"
                  onClick={() => view(r.id)}
                >
                  {r.name}
                  <span className="block truncate text-xs text-fg-grey-600">{r.word}</span>
                </Button>
                <div className="relative mx-2 h-6 flex-1">
                  <span className="absolute inset-x-0 top-1/2 h-px bg-fg-grey-200" />
                  {lane
                    .filter((h) => h.rule === r.id)
                    .reverse()
                    .map((h) => (
                      <Button variant="unstyled"
                        key={h.id}
                        data-hit={h.id}
                        type="button"
                        title={h.text + " · " + h.state}
                        aria-label={h.text + " · " + h.state}
                        style={{ left: 100 - ((now - h.time) * 100) / 60 + "%" }}
                        className={cn(
                          "absolute top-1/2 grid size-4 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full motion-safe:transition-[left] motion-safe:duration-1000 motion-safe:ease-linear",
                          h.id === focus && "ring-1 ring-fg-blue",
                        )}
                        onClick={() => view(r.id, h.id)}
                      >
                        <span
                          className={cn(
                            "size-2 rounded-full",
                            h.state === "已拦截" || h.state === "已拒绝"
                              ? "bg-fg-red"
                              : h.state === "待审批"
                                ? "bg-fg-yellow-600"
                                : "bg-fg-blue",
                          )}
                        />
                      </Button>
                    ))}
                </div>
                <div className="flex w-24 @[460px]:w-28 items-center justify-between gap-1">
                  <Button variant="unstyled"
                    type="button"
                    aria-label={r.name + "策略"}
                    onClick={() => view(r.id)}
                    className="cursor-pointer text-xs"
                  >
                    {r.enabled ? r.mode : "已关闭"}
                  </Button>
                  <Toggle
                    ariaLabel={"启用" + r.name}
                    checked={r.enabled}
                    onChange={() => patch(r, { enabled: !r.enabled })}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Modal open={creating} onOpenChange={open} title="新建规则" mobileSheet>
        <form
          className="space-y-3 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!word.trim() || !name.trim() || clash) return;
            const id = rules.length;
            set([...rules, { id, name: name.trim(), word: word.trim(), enabled: true, mode }]);
            open(false);
            view(id);
          }}
        >
          <NativeInput
            aria-label="规则名称"
            placeholder="规则名称"
            maxLength={36}
            value={name}
            onChange={(e) => rename(e.target.value)}
            className="w-full rounded-lg bg-fg-grey-50 p-3"
          />
          <NativeInput
            aria-label="匹配文本"
            placeholder="输入要匹配的文本"
            value={word}
            maxLength={64}
            onChange={(e) => keyword(e.target.value)}
            className="w-full rounded-lg bg-fg-grey-50 p-3"
          />
          <NativeSelect
            aria-label="执行策略"
            className="w-full rounded-lg bg-fg-grey-50 p-3"
            value={mode}
            onChange={(e) => pick(e.target.value as Mode)}
          >
            {modes.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </NativeSelect>
          {clash && (
            <p role="alert" className="text-fg-red">
              名称或匹配文本已存在
            </p>
          )}
          <Button type="submit" disabled={!name.trim() || !word.trim() || clash}>
            创建规则
          </Button>
        </form>
      </Modal>
    </AgentScreen>
  );
}
