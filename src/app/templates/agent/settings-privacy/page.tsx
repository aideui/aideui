"use client";
import { useState } from "react";
import { Button, Toggle } from "@aideui/core";
import { defaultLoginSessions } from "@/blocks/settings-security/settings-security";
import { Settings, Heading, Row, Confirm } from "../_settings";
const preferences = [
  ["广告衡量", "使用互动信息评估广告效果。"],
  ["产品分析", "使用功能访问情况改进体验。"],
  ["使用对话改进模型", "允许将对话内容用于训练。"],
  ["可选 Cookie", "记住当前浏览器的界面偏好。"],
  ["产品更新邮件", "接收版本和功能更新。"],
];
const examples = [
  { title: "财务摘要", body: "本月回款已更新。", shared: true },
  { title: "访谈问题", body: "先确认核心客户续约意愿。", shared: true },
  { title: "会议安排", body: "周三上午召开项目会。", shared: false },
];
export default function Privacy() {
  const [enabled, set] = useState([false, true, false, true, false]),
    [sessions, update] = useState(defaultLoginSessions),
    [chats, save] = useState(examples);
  const shared = chats.filter((c) => c.shared);
  return (
    <Settings page="privacy">
      <section>
        <Heading>数据与偏好</Heading>
        {preferences.map(([title, hint], i) => (
          <Row key={title} label={title} hint={hint}>
            <div className="ml-auto">
              <Toggle
                ariaLabel={title}
                checked={enabled[i]}
                onChange={() => set(enabled.map((v, j) => (j === i ? !v : v)))}
              />
            </div>
          </Row>
        ))}
      </section>
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading>活动会话 · {sessions.length}</Heading>
          <Button
            size="sm"
            variant="secondary"
            disabled={sessions.length === 1}
            onClick={() => update(sessions.filter((s) => s.current))}
          >
            退出其他设备
          </Button>
        </div>
        {sessions.map((s) => (
          <Row key={s.id} label={s.device} hint={s.location + " · " + s.lastActive}>
            {s.current ? (
              <span className="ml-auto text-xs text-fg-grey-600">当前设备</span>
            ) : (
              <Button variant="unstyled"
                aria-label={"退出" + s.device}
                className="ml-auto cursor-pointer text-fg-grey-700"
                onClick={() => update(sessions.filter((item) => item.id !== s.id))}
              >
                退出
              </Button>
            )}
          </Row>
        ))}
      </section>
      <section>
        <Heading>已分享的对话 · {shared.length}</Heading>
        {shared.map((c) => (
          <Row key={c.title} label={c.title} hint={c.body}>
            <Button variant="unstyled"
              className="ml-auto cursor-pointer text-fg-blue"
              onClick={() => save(chats.map((item) => (item === c ? { ...item, shared: false } : item)))}
              aria-label={"停止分享" + c.title}
            >
              停止分享
            </Button>
          </Row>
        ))}
        {!shared.length && <p className="py-4 text-fg-grey-600">当前没有公开分享的对话。</p>}
      </section>
      <section>
        <Heading>对话数据</Heading>
        <Row label={"全部对话 · " + chats.length} hint="停止分享会保留原对话。">
          {!!chats.length && (
            <a
              className="text-fg-blue"
              download="example-conversations.json"
              href={"data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(chats, null, 2))}
            >
              导出全部对话
            </a>
          )}
        </Row>
        {!!chats.length && (
          <Row label="危险操作">
            <Confirm
              title="删除全部对话"
              description="将移除当前页面所有示例对话及其分享。"
              onConfirm={() => save([])}
            />
          </Row>
        )}
      </section>
    </Settings>
  );
}
