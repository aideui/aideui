"use client";
import { NativeInput, NativeSelect, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useState } from "react";
import { Button, Toggle } from "@aideui/core";
import { AgentScreen, Mark } from "../_screen";
const initial = ["周报先列结论和待办，再列依据。", "金额以万元为单位。", "关注医疗器械和新能源项目。"];
const tools = [
  ["资料检索", "查阅项目文档"],
  ["图表生成", "绘制经营趋势"],
  ["使用记忆", "应用已保存的习惯"],
];
export default function Preferences() {
  const [model, pick] = useState("深度分析"),
    [theme, paint] = useState(""),
    [language, speak] = useState("简体中文"),
    [image, draw] = useState("标准");
  const [fast, toggle] = useState(false),
    [enabled, set] = useState([true, true, false]);
  const [facts, remember] = useState(initial),
    [confirm, ask] = useState(false);
  const [saved, save] = useState("先列出需要我确认的事项。"),
    [draft, edit] = useState(saved);
  return (
    <div data-theme={theme || undefined}>
      <AgentScreen slug="preferences">
        <div className="mx-auto max-w-2xl space-y-7 px-4 py-7">
          <p className="text-fg-grey-600">调整助手的回复方式。修改仅在当前示例中生效。</p>
          <div className="space-y-4">
            <h2 className="font-semibold">模型与外观</h2>
            <label className="flex items-center justify-between">
              默认模型
              <NativeSelect
                aria-label="默认模型"
                value={model}
                onChange={(e) => pick(e.target.value)}
                className="rounded-lg border border-fg-grey-100 bg-background p-2"
              >
                {["自动", "深度分析", "快速回复"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </NativeSelect>
            </label>
            {model !== "自动" && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-fg-grey-50 p-3">
                <div>
                  推荐自动选择<p className="text-xs text-fg-grey-600">根据问题复杂程度匹配模型</p>
                </div>
                <Button size="sm" onClick={() => pick("自动")}>
                  切换为自动
                </Button>
              </div>
            )}
            <label className="flex items-center justify-between">
              图像模型
              <NativeSelect
                aria-label="图像模型"
                className="rounded-lg bg-background p-2"
                value={image}
                onChange={(e) => draw(e.target.value)}
              >
                <option>标准</option>
                <option>高清</option>
              </NativeSelect>
            </label>
            <label className="flex items-center justify-between">
              回复语言
              <NativeSelect
                aria-label="回复语言"
                className="rounded-lg bg-background p-2"
                value={language}
                onChange={(e) => speak(e.target.value)}
              >
                <option>简体中文</option>
                <option>English</option>
                <option>日本語</option>
              </NativeSelect>
            </label>
            <div className="flex items-center justify-between">
              <span>外观</span>
              <div className="flex gap-1">
                {["", "light", "dark"].map((t, i) => (
                  <Button variant="unstyled"
                    key={t}
                    type="button"
                    aria-pressed={theme === t}
                    onClick={() => paint(t)}
                    className="cursor-pointer rounded-lg px-3 py-2 aria-pressed:bg-fg-grey-100"
                  >
                    {["跟随站点", "浅色", "深色"][i]}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between">
              优先快速响应
              <Toggle ariaLabel="优先快速响应" checked={fast} onChange={() => toggle(!fast)} />
            </div>
          </div>
          <div>
            <h2 className="mb-3 font-semibold">对话工具</h2>
            <div className="grid gap-2 @[460px]:grid-cols-3">
              {tools.map(([name, desc], i) => (
                <label
                  key={name}
                  className="cursor-pointer space-y-2 rounded-xl border border-fg-grey-100 p-3 has-checked:border-fg-blue"
                >
                  <span className="flex justify-between">
                    <Mark name={name} tone={i} />
                    <NativeInput
                      type="checkbox"
                      aria-label={name}
                      checked={enabled[i]}
                      onChange={() => set(enabled.map((x, j) => (i === j ? !x : x)))}
                    />
                  </span>
                  <span className="block">{name}</span>
                  <span className="block text-xs text-fg-grey-600">{desc}</span>
                </label>
              ))}
            </div>
          </div>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              save(draft.trim());
              edit(draft.trim());
            }}
          >
            <h2 className="font-semibold">自定义指令</h2>
            <NativeTextArea
              aria-label="自定义指令"
              className="w-full rounded-lg border border-fg-grey-200 bg-background p-3"
              rows={3}
              value={draft}
              maxLength={800}
              onChange={(e) => edit(e.target.value)}
            />
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={draft === saved} size="sm">
                保存指令
              </Button>
              <Button variant="unstyled" type="button" className="cursor-pointer" onClick={() => edit(saved)}>
                还原
              </Button>
              <output className="ml-auto text-xs text-fg-grey-600">
                {draft === saved ? "已保存" : "未保存"} · {draft.length}/800
              </output>
            </div>
          </form>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">已保存的记忆 · {facts.length}</h2>
              {!!facts.length && (
                <Button variant="unstyled" type="button" className="cursor-pointer text-fg-red" onClick={() => ask(!confirm)}>
                  {confirm ? "取消" : "清空记忆"}
                </Button>
              )}
            </div>
            {confirm && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-fg-grey-50 p-3">
                确认清空本页所有记忆？
                <Button
                  size="sm"
                  onClick={() => {
                    remember([]);
                    ask(false);
                  }}
                >
                  确认清空
                </Button>
              </div>
            )}
            {facts.map((fact, i) => (
              <div key={fact} className="flex items-center justify-between gap-3 border-t border-fg-grey-100 py-2">
                {fact}
                <Button variant="unstyled"
                  type="button"
                  className="shrink-0 cursor-pointer text-fg-grey-600"
                  aria-label={"删除记忆 " + (i + 1)}
                  onClick={() => {
                    remember(facts.filter((v) => v !== fact));
                    ask(false);
                  }}
                >
                  删除
                </Button>
              </div>
            ))}
            {!facts.length && <p>暂无记忆</p>}
          </div>
        </div>
      </AgentScreen>
    </div>
  );
}
