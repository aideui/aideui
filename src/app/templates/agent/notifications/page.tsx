"use client";
import { NativeInput, NativeSelect, NativeTable } from "@aideui/core/components/ui/native-controls";
import { useState } from "react";
import { Toggle } from "@aideui/core";
import { AgentScreen } from "../_screen";
const events = [
  ["提及我的消息", "团队成员在项目中提及我"],
  ["回复", "有人回复我的讨论"],
  ["待我批准", "助手请求写入确认"],
  ["报告完成", "尽调报告已生成"],
  ["风险预警", "发现需要关注的风险"],
  ["任务失败", "计划任务未能完成"],
  ["共享资料", "收到同事分享的文件"],
];
const channels = ["邮件和手机", "邮件", "手机", "仅收件箱"];
function minutes(t: string) {
  return Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
}
export default function Notifications() {
  const [digest, toggle] = useState(true),
    [weekly, week] = useState(false),
    [quiet, mute] = useState(true);
  const [send, when] = useState("08:00"),
    [start, from] = useState("22:00"),
    [end, to] = useState("07:00");
  const [routes, set] = useState([0, 0, 0, 1, 2, 0, 3]);
  const night = start > end;
  const during =
    quiet &&
    send &&
    start &&
    end &&
    start !== end &&
    (night ? send >= start || send < end : send >= start && send < end);
  return (
    <AgentScreen slug="notifications">
      <div className="mx-auto max-w-2xl space-y-8 px-4 py-7">
        <p className="text-fg-grey-600">所有提醒都会进入收件箱。以下设置仅在此页预览，不会发送通知。</p>
        <div className="space-y-4">
          <h2 className="font-semibold">摘要</h2>
          <div className="flex items-center justify-between gap-2">
            <div>
              每日摘要<p className="mt-1 text-xs text-fg-grey-600">汇总待办、项目动态和未读提醒</p>
            </div>
            <Toggle ariaLabel="每日摘要" checked={digest} onChange={() => toggle(!digest)} />
          </div>
          <label className="flex items-center justify-between gap-2">
            发送时间（本地）
            <NativeInput
              aria-label="发送时间"
              type="time"
              required
              disabled={!digest}
              value={send}
              onChange={(e) => when(e.target.value)}
              className="rounded-lg border border-fg-grey-200 bg-background p-2 disabled:opacity-50"
            />
          </label>
          <div className="flex items-center justify-between">
            每周使用报告
            <Toggle ariaLabel="每周使用报告" checked={weekly} onChange={() => week(!weekly)} />
          </div>
        </div>
        <div>
          <h2 className="mb-3 font-semibold">通知类型</h2>
          <div className="overflow-auto">
            <NativeTable caption="事件通知设置" className="w-full text-left">
              <thead className="text-xs text-fg-grey-600">
                <tr>
                  <th className="py-2 font-normal">事件</th>
                  <th className="text-right font-normal">发送到</th>
                </tr>
              </thead>
              <tbody>
                {events.map(([name, desc], i) => (
                  <tr key={name} className="border-t border-fg-grey-100">
                    <td className="py-3 pr-2">
                      {name}
                      <p className="mt-1 text-xs text-fg-grey-600">{desc}</p>
                    </td>
                    <td className="text-right">
                      <NativeSelect
                        aria-label={name}
                        value={routes[i]}
                        onChange={(e) => set(routes.map((v, j) => (i === j ? Number(e.target.value) : v)))}
                        className="rounded-lg border border-fg-grey-100 bg-background p-2 text-xs"
                      >
                        {channels.map((label, n) => (
                          <option key={label} value={n}>
                            {label}
                          </option>
                        ))}
                      </NativeSelect>
                    </td>
                  </tr>
                ))}
              </tbody>
            </NativeTable>
          </div>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">夜间免打扰</h2>
            <Toggle ariaLabel="夜间免打扰" checked={quiet} onChange={() => mute(!quiet)} />
          </div>
          {quiet && (
            <div className="flex flex-wrap items-center gap-3">
              <label>
                从{" "}
                <NativeInput
                  aria-label="开始时间"
                  type="time"
                  required
                  className="rounded-lg border border-fg-grey-200 bg-background p-2"
                  value={start}
                  onChange={(e) => from(e.target.value)}
                />
              </label>
              <label>
                到 {night ? "次日 " : ""}
                <NativeInput
                  aria-label="结束时间"
                  required
                  type="time"
                  className="rounded-lg border border-fg-grey-200 bg-background p-2"
                  value={end}
                  onChange={(e) => to(e.target.value)}
                />
              </label>
            </div>
          )}
          <output className="block rounded-lg bg-fg-grey-50 p-3 leading-6">
            {quiet && (!start || !end || start === end) ? (
              "请选择不同的免打扰起止时间"
            ) : digest && !send ? (
              "请选择摘要发送时间"
            ) : (
              <>
                {quiet && "免打扰 " + ((minutes(end) - minutes(start) + 1440) % 1440) + " 分钟。"}
                {digest
                  ? during
                    ? "摘要将在免打扰结束后 " + end + " 发送"
                    : "每日摘要 " + send
                  : "每日摘要已关闭"}
                {weekly && " · 每周一附使用报告"}
              </>
            )}
          </output>
        </div>
      </div>
    </AgentScreen>
  );
}
