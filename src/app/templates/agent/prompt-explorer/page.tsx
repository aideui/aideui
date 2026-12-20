"use client";
import { NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useState, useRef } from "react";
import { Button, Toggle } from "@aideui/core";
import { AgentScreen } from "../_screen";
import "./explorer.css";

const topics = [
  "AI 智能体",
  "尽调报告",
  "数据分析",
  "行业研究",
  "融资计划",
  "智能客服",
  "项目管理",
  "市场规模",
  "文档检索",
  "会议纪要",
  "工作流自动化",
  "客户画像",
];
const sample = (term: string) => {
  const seed = Array.from(term).reduce((v, s) => (v * 31 + s.codePointAt(0)!) >>> 0, 17);
  const points = Array.from({ length: 7 }, (_, i) => 300 + ((seed >>> (i * 3)) % 3700));
  const total = points.reduce((a, b) => a + b, 0);
  return { term, points, total, trend: Math.round(((points[6] - points[0]) / points[0]) * 100) };
};
const popular = topics.map(sample).sort((a, b) => b.total - a.total),
  trending = topics.map(sample).sort((a, b) => b.trend - a.trend);
function Trend({ values }: { values: number[] }) {
  return (
    <svg aria-hidden className="h-7 w-14 shrink-0 text-fg-blue" viewBox="0 0 84 32">
      <polyline
        points={values.map((v, i) => i * 13 + 2 + "," + (31 - v / 140)).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}
export default function PromptExplorer() {
  const [draft, edit] = useState(""),
    [terms, show] = useState<string[]>([]),
    [bulk, toggle] = useState(false),
    [cursor, move] = useState(-1),
    [expanded, expand] = useState(false);
  const result = useRef<HTMLElement>(null);
  const query = draft.trim();
  const suggestions =
    query && !bulk && expanded
      ? Array.from(
          new Set([
            ...topics.filter((t) => t.toLowerCase().includes(query.toLowerCase())),
            query + "怎么做",
            query + "案例",
            query + "工具推荐",
          ]),
        )
          .slice(0, 4)
          .map(sample)
      : [];
  function analyze(value: string) {
    const list = Array.from(
      new Set(
        value
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    );
    if (!list.length || list.length > 10) return;
    show(list);
    edit(value);
    expand(false);
    move(-1);
  }
  const limit = query.split("\n").filter((s) => s.trim()).length > 10;
  return (
    <AgentScreen slug="prompt-explorer">
      <div className="mx-auto max-w-6xl space-y-7 p-3 @2xl:p-6">
        <div className="prompt-explorer-sky rounded-2xl px-3 py-10 @2xl:py-16">
          <div className="mx-auto max-w-xl space-y-5">
            <h2 className="text-center text-2xl font-semibold leading-snug">大家都在问 AI 什么？</h2>
            <div className="overflow-hidden rounded-2xl border border-fg-grey-100 bg-background shadow-lg">
              <form
                className="space-y-2 p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  analyze(draft);
                }}
              >
                <NativeTextArea
                  aria-label="提示词"
                  maxLength={1000}
                  rows={bulk ? 5 : 2}
                  className="block w-full resize-none bg-transparent p-1 outline-none focus-visible:ring-1 focus-visible:ring-fg-blue"
                  value={draft}
                  placeholder={bulk ? "每行一个问题，最多 10 个" : "输入问题或关键词"}
                  onFocus={() => expand(true)}
                  onChange={(e) => {
                    edit(bulk ? e.target.value : e.target.value.replaceAll("\n", " "));
                    move(-1);
                    expand(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.nativeEvent.isComposing) return;
                    if (e.key === "Escape") {
                      expand(false);
                      move(-1);
                    }
                    if (!bulk && e.key === "Enter") {
                      e.preventDefault();
                      analyze(suggestions[cursor]?.term || draft);
                    }
                    if (suggestions.length && ["ArrowDown", "ArrowUp"].includes(e.key)) {
                      e.preventDefault();
                      move(
                        cursor < 0
                          ? e.key === "ArrowDown"
                            ? 0
                            : suggestions.length - 1
                          : (cursor + (e.key === "ArrowDown" ? 1 : -1) + suggestions.length) % suggestions.length,
                      );
                    }
                  }}
                />
                <div className="flex flex-wrap items-center justify-end gap-3">
                  <span className="text-xs text-fg-grey-600">批量分析</span>
                  <Toggle
                    ariaLabel="批量分析"
                    checked={bulk}
                    onChange={() => {
                      toggle(!bulk);
                      edit("");
                      move(-1);
                    }}
                  />
                  <Button type="submit" size="sm" disabled={!query || limit}>
                    分析
                  </Button>
                </div>
                {limit && (
                  <p role="alert" className="text-fg-red">
                    一次最多分析 10 个问题
                  </p>
                )}
              </form>
              {!!suggestions.length && (
                <div className="forge-fade-up border-t border-fg-grey-100 p-2">
                  <p className="px-2 py-1 text-xs text-fg-grey-600">相关搜索 · 周提问量</p>
                  {suggestions.map((s, i) => (
                    <Button variant="unstyled"
                      key={s.term}
                      data-suggestion
                      aria-current={cursor === i}
                      className="flex w-full cursor-pointer justify-between gap-2 rounded-lg p-2 hover:bg-fg-grey-50 aria-[current=true]:bg-fg-grey-100"
                      onClick={() => analyze(s.term)}
                    >
                      <span className="truncate">{s.term}</span>
                      <span>{s.total}</span>
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        {terms.length > 0 && (
          <section ref={result} key={terms.join("\n")} className="forge-fade-up space-y-3">
            <div className="flex justify-between">
              <h3 className="font-semibold">分析结果 · {terms.length}</h3>
              <Button variant="unstyled"
                className="cursor-pointer text-fg-grey-600"
                onClick={() => {
                  show([]);
                  edit("");
                  move(-1);
                }}
              >
                清空结果
              </Button>
            </div>
            {terms.map(sample).map((s) => (
              <article
                key={s.term}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-fg-grey-200 p-4"
              >
                <strong className="mr-auto [overflow-wrap:anywhere]">{s.term}</strong>
                <Trend values={s.points} />
                <span>近 7 天 · {s.total} 次</span>
                <span>首尾变化 {s.trend}%</span>
              </article>
            ))}
          </section>
        )}
        <p className="text-xs text-fg-grey-600">本地模拟数据，展示近 7 天提问量及首尾两日变化。</p>
        <div className="grid gap-6 @2xl:grid-cols-2">
          {[popular, trending].map((list, i) => (
            <section key={i}>
              <h3 className="mb-2 font-semibold">{i ? "趋势关键词" : "热门关键词"}</h3>
              {list.slice(0, 8).map((s) => (
                <Button variant="unstyled"
                  key={s.term}
                  data-keyword
                  className="flex w-full cursor-pointer items-center gap-2 border-b border-fg-grey-100 py-3 text-left hover:bg-fg-grey-50"
                  onClick={() => {
                    analyze(s.term);
                    window.requestAnimationFrame(() => result.current?.scrollIntoView?.({ block: "nearest" }));
                  }}
                >
                  <span className="mr-auto truncate">{s.term}</span>
                  {!!i && <Trend values={s.points} />}
                  <span className={s.trend >= 0 ? "text-fg-green-500" : "text-fg-red"}>
                    {s.trend > 0 ? "+" : ""}
                    {s.trend}%
                  </span>
                  <span className="w-14 text-right tabular-nums">{s.total}</span>
                </Button>
              ))}
            </section>
          ))}
        </div>
      </div>
    </AgentScreen>
  );
}
