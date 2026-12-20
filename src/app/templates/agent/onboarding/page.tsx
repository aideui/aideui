"use client";
import { NativeInput, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useState } from "react";
import { Button, Toggle, cn } from "@aideui/core";
import { defaultIntegrations } from "@/blocks/integrations-directory/integrations-directory";
import { AgentScreen } from "../_screen";
const steps = ["设置工作区", "连接工具", "邀请团队", "创建首个智能体"];
const agents = [
  ["研究助手", "检索资料，提炼行业与公司动态。"],
  ["投后助手", "汇总回款和经营指标，生成周报。"],
  ["审阅助手", "检查报告引用和财务口径。"],
];
const input = "w-full rounded-lg border border-fg-grey-200 bg-background p-3";
export default function Onboarding() {
  const [step, jump] = useState(1),
    [done, finish] = useState([0]),
    [skipped, defer] = useState<number[]>([]);
  const [name, rename] = useState("青山投资"),
    [tools, connect] = useState(["feishu"]),
    [invites, invite] = useState(""),
    [agent, pick] = useState(0);
  const addresses = invites
    .trim()
    .split(/[\s,，;；]+/)
    .filter(Boolean);
  const invalid =
    addresses.length > 10
      ? "最多邀请 10 人"
      : addresses.some((mail) => !/^\S+@[^@\s]+\.[^@\s]+$/.test(mail) || mail.split("@").length !== 2)
        ? "请检查邮箱格式"
        : new Set(addresses.map((s) => s.toLowerCase())).size !== addresses.length
          ? "邮箱重复"
          : "";
  const next =
    step === 0
      ? !!name.trim()
      : step === 1
        ? !!tools.length
        : step === 2
          ? addresses.length > 0 && !invalid
          : true;
  function advance(skip: boolean) {
    const completed = done.filter((i) => i !== step),
      later = skipped.filter((i) => i !== step);
    (skip ? later : completed).push(step);
    finish(completed);
    defer(later);
    const remaining = steps.findIndex((_, i) => i > step && !completed.includes(i) && !later.includes(i));
    jump(remaining < 0 ? 4 : remaining);
  }
  function change(i: number) {
    finish(done.filter((n) => n !== i));
    defer(skipped.filter((n) => n !== i));
  }
  const resume = steps.findIndex((_, i) => !done.includes(i));
  const active = step < steps.length;
  return (
    <AgentScreen slug="onboarding">
      <div className="mx-auto grid max-w-4xl gap-6 px-5 py-8 @2xl:grid-cols-[200px_minmax(0,1fr)] @2xl:gap-10 @2xl:py-16">
        <aside className="min-w-0 space-y-4">
          <p className="text-xs text-fg-grey-600">入门清单</p>
          <h2 className="truncate text-lg font-semibold" title={name}>
            欢迎加入{name.trim() || "工作区"}
          </h2>
          <output className="block text-sm text-fg-grey-600">已完成 {done.length} / 4</output>
          <div className="flex gap-1" aria-hidden>
            {steps.map((s, i) => (
              <span
                key={s}
                className={cn("h-1 flex-1 rounded-full", done.includes(i) ? "bg-fg-blue" : "bg-fg-grey-100")}
              />
            ))}
          </div>
          <ol className="grid grid-cols-2 gap-1 @2xl:grid-cols-1">
            {steps.map((s, i) => (
              <li key={s}>
                <Button variant="unstyled"
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-3 text-left text-sm aria-[current=step]:bg-fg-grey-100 disabled:cursor-default disabled:text-fg-grey-500"
                  disabled={
                    (i !== 0 && !done.includes(0)) || (i > step && !done.includes(i) && !skipped.includes(i))
                  }
                  aria-current={step === i ? "step" : undefined}
                  onClick={() => jump(i)}
                >
                  <span
                    className={cn(
                      "grid size-5 shrink-0 place-items-center rounded-full border border-fg-grey-200 text-xs",
                      done.includes(i) && "text-fg-green-500",
                    )}
                  >
                    {done.includes(i) ? "✓" : i + 1}
                  </span>
                  <span>
                    {s}
                    {skipped.includes(i) && <span className="block text-xs text-fg-grey-600">已跳过</span>}
                  </span>
                </Button>
              </li>
            ))}
          </ol>
        </aside>
        <div className="min-w-0 space-y-5">
          <p className="text-xs text-fg-grey-600">{active ? "第 " + (step + 1) + " 步，共 4 步" : "设置概览"}</p>
          <h3 className="text-xl font-semibold">
            {active ? steps[step] : resume < 0 ? "工作区已就绪" : "稍后继续设置"}
          </h3>
          <p className="text-sm text-fg-grey-600">仅在本页演示，不连接外部服务或发送邀请。刷新后重置。</p>
          {step === 0 && (
            <label className="block space-y-2">
              <span>工作区名称</span>
              <NativeInput
                className={input}
                value={name}
                maxLength={48}
                onChange={(e) => {
                  change(0);
                  rename(e.target.value);
                }}
              />
            </label>
          )}
          {step === 1 && (
            <ul className="divide-y divide-fg-grey-100">
              {defaultIntegrations.slice(0, 6).map((app) => {
                const enabled = tools.includes(app.id);
                return (
                  <li className="flex items-center gap-3 py-3" key={app.id}>
                    <span
                      className={cn("grid size-8 shrink-0 place-items-center rounded-lg font-semibold", app.tone)}
                    >
                      {app.initial}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {app.name}
                        {enabled && <span className="ml-2 text-xs text-fg-green-500">已选</span>}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-fg-grey-600">{app.description}</p>
                    </div>
                    <Toggle
                      ariaLabel={"连接" + app.name}
                      checked={enabled}
                      onChange={() => {
                        change(1);
                        connect(enabled ? tools.filter((t) => t !== app.id) : [...tools, app.id]);
                      }}
                    />
                  </li>
                );
              })}
            </ul>
          )}
          {step === 2 && (
            <label className="block space-y-2">
              <span>成员邮箱，每行一个，最多 10 人</span>
              <NativeTextArea
                className={input}
                rows={5}
                placeholder="name@example.com"
                value={invites}
                onChange={(e) => {
                  change(2);
                  invite(e.target.value);
                }}
              />
              {invalid && (
                <span className="block text-fg-red" role="alert">
                  {invalid}
                </span>
              )}
            </label>
          )}
          {step === 3 && (
            <div className="space-y-3">
              {agents.map(([title, note], i) => (
                <label
                  key={title}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl border p-4",
                    agent === i ? "border-fg-blue" : "border-fg-grey-200",
                  )}
                >
                  <NativeInput
                    type="radio"
                    name="agent"
                    checked={agent === i}
                    onChange={() => {
                      change(3);
                      pick(i);
                    }}
                  />
                  <span>
                    {title}
                    <span className="mt-1 block text-xs text-fg-grey-600">{note}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
          {active ? (
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-fg-grey-100 pt-5">
              {step > 0 && (
                <>
                  <Button variant="unstyled" className="mr-auto cursor-pointer text-fg-grey-600" onClick={() => advance(true)}>
                    跳过
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => jump(step - 1)}>
                    上一步
                  </Button>
                </>
              )}
              <Button size="sm" disabled={!next} onClick={() => advance(false)}>
                {step === 3 ? "完成" : "继续"}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <ul className="space-y-4 rounded-xl bg-fg-grey-50 p-5">
                {[name.trim(), tools.length + " 个工具", addresses.length + " 位成员", agents[agent][0]].map(
                  (s, i) => (
                    <li className="[overflow-wrap:anywhere]" key={i}>
                      {steps[i]} · {done.includes(i) ? s : "待设置"}
                    </li>
                  ),
                )}
              </ul>
              <Button onClick={() => jump(resume < 0 ? 0 : resume)}>{resume < 0 ? "检查设置" : "继续设置"}</Button>
            </div>
          )}
        </div>
      </div>
    </AgentScreen>
  );
}
