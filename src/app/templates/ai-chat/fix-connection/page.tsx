"use client";
import { useEffect, useState } from "react";
import { Button, cn } from "@aideui/core";
import { ChatWorkspace } from "../_workspace";
const checks = ["服务可达", "凭据有效", "组织匹配", "工作区可读", "用量可查"];
export default function FixConnection() {
  const [panel, show] = useState(false);
  const [step, tick] = useState(0);
  const [saved, save] = useState(false);
  const fixed = step >= 6;
  const complete = step === 8;
  const failed = step === 5;
  const passed = step <= 2 ? step : step < 5 ? step - 1 : step < 6 ? 3 : step < 8 ? 4 : 5;
  useEffect(() => {
    if (failed || complete) return;
    const timer = window.setTimeout(() => tick(step + 1), fixed ? 900 : 1800);
    return () => window.clearTimeout(timer);
  }, [step, complete, failed, fixed]);
  function status(i: number) {
    if (i === 2 && step >= 3 && !fixed) return "不匹配";
    if (i === 4 && failed) return "受阻";
    if (i === 4 && fixed && !complete) return "复查中";
    return step > i ? "通过" : step === i ? "检测中" : "未检测";
  }
  function restart() {
    save(false);
    tick(0);
  }
  const actions = (
    <div className="flex flex-wrap gap-2">
      {failed && <Button onClick={() => tick(6)}>修正组织并复查</Button>}
      {complete && !saved && <Button onClick={() => save(true)}>同意并保存</Button>}
      {(failed || complete) && (
        <Button variant="secondary" onClick={restart}>
          重新检测
        </Button>
      )}
    </div>
  );
  return (
    <ChatWorkspace
      title="修复连接"
      label="连接详情"
      open={panel}
      toggle={show}
      panel={
        <div className="mx-auto max-w-md space-y-6 py-4">
          <div className="flex items-center justify-between">
            <strong>研究工作区</strong>
            <output className="text-fg-blue">{saved ? "已保存" : passed + " / 5 通过"}</output>
          </div>
          <dl className="space-y-3 rounded-xl border border-fg-grey-100 bg-background p-4 text-xs">
            <div className="flex gap-3">
              <dt className="w-16">访问令牌</dt>
              <dd>•••• •••• 32</dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-16">组织</dt>
              <dd>
                {fixed ? (
                  <>
                    <del className="text-fg-grey-600">studio-01</del>{" "}
                    <ins className="inline-block rounded bg-fg-grey-50 px-2 text-fg-blue no-underline ring-1 ring-fg-blue motion-safe:animate-[pulse_700ms_ease-in-out_1]">
                      studio-02
                    </ins>
                  </>
                ) : (
                  "studio-01"
                )}
              </dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-16">服务地址</dt>
              <dd>workspace.example</dd>
            </div>
          </dl>
          <ol className="rounded-xl border border-fg-grey-100 bg-background px-4">
            {checks.map((name, i) => {
              const result = status(i);
              return (
                <li
                  key={name}
                  className="flex items-center justify-between border-b border-fg-grey-100 py-4 last:border-none"
                >
                  {name}
                  <span
                    className={cn(
                      "text-xs",
                      result === "不匹配" || result === "受阻"
                        ? "text-fg-red"
                        : result === "通过"
                          ? "text-fg-green-500"
                          : result === "未检测"
                            ? "text-fg-grey-600"
                            : "text-fg-blue",
                    )}
                  >
                    {result}
                  </span>
                </li>
              );
            })}
          </ol>
          {actions}
          <p className="text-xs text-fg-grey-600">仅使用本地样本，保存结果只在当前页面有效。</p>
        </div>
      }
    >
      <div className="space-y-5 overflow-y-auto p-5 leading-6">
        <p className="ml-auto w-fit rounded-xl bg-fg-grey-100 p-3">昨天还能查询用量，今天为什么一直报错？</p>
        <p>我会逐项检查服务和访问权限。确认之前不会保存任何更改。</p>
        <div role="status">
          {failed
            ? "找到原因了。5 项检查中有 3 项通过。组织字段仍是 studio-01，当前令牌属于 studio-02，因此无法查询用量。"
            : saved
              ? "已在本页保存 studio-02，连接恢复正常。"
              : complete
                ? "5 项检查全部通过。请确认是否保存新的组织设置。"
                : fixed
                  ? "已暂时改为 studio-02，正在复查用量权限。"
                  : "正在检测" + checks[step] + "…"}
        </div>
        {actions}
        <Button className="@[720px]:hidden" variant="secondary" onClick={() => show(true)}>
          查看检测结果
        </Button>
      </div>
    </ChatWorkspace>
  );
}
