"use client";
import { NativeInput, NativeSelect } from "@aideui/core/components/ui/native-controls";
import { useState } from "react";
import { Button, cn } from "@aideui/core";
import { AgentScreen, Mark } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";

const levels = ["谨慎", "均衡", "自主"];
const policy = ["自动执行", "先询问", "禁止"];
const palette = ["bg-fg-blue", "bg-fg-yellow-500", "bg-fg-grey-300"];
const apps = [
  ["项目库", "查看项目", "更新阶段", "删除项目"],
  ["文档", "读取附件", "生成草稿", "公开分享"],
  ["财务", "读取报表", "登记费用", "发起付款"],
  ["邮箱", "检索邮件", "起草回复", "发送邮件"],
  ["日历", "查看日程", "创建会议", "邀请外部成员"],
  ["云盘", "读取目录", "移动文件", "永久删除"],
];
const defaults = [0, 1, 2, 3, 4];
const locked = (app: number, action: number) => action === 2 && (app === 0 || app === 5);
function initial(level: number, app: number, action: number) {
  if (locked(app, action)) return 2;
  if (action === 2) return 1;
  if (!level) return 1;
  if (level === 1 && action === 1) return 1;
  return 0;
}
function Meter({ values }: { values: number[] }) {
  return (
    <div aria-hidden className="flex h-1.5 min-w-16 overflow-hidden rounded-full">
      {palette.map((color, i) => (
        <span
          key={color}
          style={{ width: (100 * values.filter((v) => v === i).length) / Math.max(1, values.length) + "%" }}
          className={cn(color, "motion-safe:transition-[width] motion-safe:duration-500")}
        />
      ))}
    </div>
  );
}
export default function Permissions() {
  const mobile = useTemplateMobile();
  const [mode, choose] = useState(1);
  const [connected, connect] = useState(defaults);
  const [changes, modify] = useState<Record<string, number>>({});
  const [limit, setLimit] = useState(500);
  const [draft, edit] = useState("500");
  const [selection, select] = useState<number | null>();
  const id = selection === undefined && !mobile ? 2 : selection;
  const values = (i: number) => [0, 1, 2].map((j) => changes[i + "-" + j] ?? initial(mode, i, j));
  const all = connected.flatMap(values);
  const valid = /^[1-9]\d{0,5}$/.test(draft);
  function reset(level: number) {
    choose(level);
    modify({});
    setLimit(500);
    edit("500");
  }
  return (
    <AgentScreen
      slug="permissions"
      tools={
        <Button size="sm" variant="secondary" onClick={() => reset(1)}>
          重置
        </Button>
      }
      detailLabel="应用权限"
      onClose={() => select(null)}
      detail={
        id != null && (
          <div className="space-y-5">
            <h3 className="flex items-center gap-2 font-semibold">
              <Mark name={apps[id][0]} tone={id % 4} />
              {apps[id][0]}
            </h3>
            {connected.includes(id) ? (
              <>
                {apps[id].slice(1).map((name, j) => (
                  <label key={name} className="flex flex-wrap items-center justify-between gap-2">
                    {name}
                    <NativeSelect
                      aria-label={name}
                      className="rounded-lg border border-fg-grey-200 bg-background p-2"
                      disabled={locked(id, j)}
                      value={values(id)[j]}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (locked(id, j) || (j === 2 && v === 0)) return;
                        modify({ ...changes, [id + "-" + j]: v });
                      }}
                    >
                      {policy.map((s, i) =>
                        j === 2 && i === 0 ? null : (
                          <option key={i} value={i}>
                            {s}
                          </option>
                        ),
                      )}
                    </NativeSelect>
                  </label>
                ))}
                {id === 2 && (
                  <form
                    className="space-y-3 rounded-xl bg-fg-grey-50 p-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (valid) setLimit(Number(draft));
                    }}
                  >
                    <label className="block">
                      单笔费用上限（元）
                      <NativeInput
                        aria-invalid={!valid}
                        inputMode="numeric"
                        value={draft}
                        onChange={(e) => edit(e.target.value)}
                        className="mt-2 w-full rounded-md border border-fg-grey-200 bg-background p-2 aria-invalid:border-fg-red"
                      />
                    </label>
                    {!valid && <p className="text-xs text-fg-red">请输入 1 至 999999 的整数。</p>}
                    <Button type="submit" size="sm" disabled={!valid || Number(draft) === limit}>
                      保存限额
                    </Button>
                    <p role="status" className="text-xs leading-5">
                      超过 {limit} 元至少需要确认，禁止的操作仍然禁止。
                    </p>
                  </form>
                )}
                <p className="text-xs leading-5 text-fg-grey-600">切换档位将恢复对应的动作规则和默认限额。</p>
              </>
            ) : (
              <Button onClick={() => connect([...connected, id])}>连接应用</Button>
            )}
          </div>
        )
      }
    >
      <div className="mx-auto max-w-4xl space-y-6 p-4">
        <div className="space-y-4">
          <h2 className="font-medium">哪些操作可以直接执行？</h2>
          <div className="grid gap-2 @[430px]:grid-cols-3">
            {levels.map((name, i) => (
              <Button variant="unstyled"
                type="button"
                key={name}
                aria-pressed={mode === i}
                className="cursor-pointer space-y-2 rounded-xl border border-fg-grey-200 p-3 text-left aria-pressed:border-fg-blue aria-pressed:bg-fg-grey-50"
                onClick={() => {
                  if (i !== mode) reset(i);
                }}
              >
                <strong>{name}</strong>
                <span className="block text-xs leading-5 text-fg-grey-600">
                  {["每次操作前询问", "允许读取，写入前询问", "允许常规读写，保留敏感操作限制"][i]}
                </span>
              </Button>
            ))}
          </div>
          <output className="flex flex-wrap gap-3 text-xs">
            {policy.map((s, i) => (
              <span key={s}>
                {s} {all.filter((v) => v === i).length}
              </span>
            ))}
          </output>
          <Meter values={all} />
        </div>
        <div>
          <h2 className="mb-2 font-medium">已连接 {connected.length} 个应用</h2>
          {apps.map(([name], i) => (
            <Button variant="unstyled"
              type="button"
              key={name}
              data-app={i}
              aria-pressed={id === i}
              className="flex w-full cursor-pointer items-center gap-3 rounded-lg p-3 text-left hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100"
              onClick={() => select(i)}
            >
              <Mark name={name} tone={i % 4} />
              <span className="flex-1">{name}</span>
              {connected.includes(i) ? (
                <>
                  <Meter values={values(i)} />
                  <span className="text-xs text-fg-grey-600">
                    {values(i).filter((v) => v === 0).length} 项自动
                  </span>
                </>
              ) : (
                <span className="text-fg-blue">未连接</span>
              )}
            </Button>
          ))}
        </div>
        <div className="space-y-2 border-t border-fg-grey-100 pt-4 leading-6">
          <h2 className="font-medium">始终受限</h2>
          <p>付款、分享、发送邮件和邀请外部成员必须先询问或禁止。删除项目和永久删除文件始终禁止。</p>
          <p className="text-xs text-fg-grey-600">本地权限预览，连接和重置均不影响真实账号。</p>
        </div>
      </div>
    </AgentScreen>
  );
}
