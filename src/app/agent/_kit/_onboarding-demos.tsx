"use client";

import { useEffect, useState } from "react";
import { Button, SetupGuide, TipsPanel, WritingAssistant, type PanelTip, type SetupGroup, type WritingDictation, type WritingTurn } from "@aideui/core";

const groups: SetupGroup[] = [
  { id: "workspace", title: "配置工作区", tasks: [
    { id: "name", label: "为工作区命名", done: false },
    { id: "invite", label: "邀请团队成员", done: false },
    { id: "calendar", label: "连接团队日历", done: false },
  ] },
  { id: "project", title: "创建首个项目", tasks: [
    { id: "plan", label: "选择项目模板", done: false },
    { id: "task", label: "添加第一项任务", done: false },
  ] },
  { id: "account", title: "验证账号", tasks: [{ id: "email", label: "验证邮箱", done: true }] },
];

export function SetupGuideDemo() {
  const [items, setItems] = useState(groups);
  const [open, setOpen] = useState(true);
  return (
    <div className="flex min-h-80 w-full max-w-sm items-end justify-end">
      {open ? <SetupGuide groups={items} className="w-full" onClose={() => setOpen(false)}
        onToggle={(groupId, taskId, done) => setItems(rows => rows.map(group => group.id === groupId
          ? { ...group, tasks: group.tasks.map(task => task.id === taskId ? { ...task, done } : task) } : group))} />
        : <Button size="sm" onClick={() => setOpen(true)}>打开引导</Button>}
    </div>
  );
}

const initialTips: PanelTip[] = [
  { id: "invite", title: "邀请同事", description: "让项目成员共同维护进度和交付文档。", action: "邀请" },
  { id: "find", title: "快速搜索", description: "按项目名称或任务关键词查找资料。", action: "试一试" },
  { id: "weekly", title: "每周简报", description: "每周一查看团队上周完成的工作。", action: "开启" },
  { id: "chat", title: "群聊通知", description: "把重要进度同步到团队群聊。", action: "连接" },
  { id: "mobile", title: "移动办公", description: "在手机上查看动态并处理待办。", action: "查看" },
  { id: "pro", title: "升级团队版", description: "解锁更多协作者席位和项目分析。", action: "查看方案", primary: true },
  { id: "template", title: "保存模板", description: "将常用的任务清单留给下一个项目。", action: "保存" },
  { id: "calendar", title: "同步日历", description: "在日历中查看项目的重要节点。", action: "同步" },
  { id: "shortcuts", title: "键盘快捷键", description: "用键盘在不同的工作区间切换。", action: "学习" },
];

export function TipsPanelDemo() {
  const [tips, setTips] = useState(initialTips);
  const [open, setOpen] = useState(true);
  return (
    <div className="w-full max-w-3xl space-y-2">
      {open ? <TipsPanel tips={tips} onClose={() => setOpen(false)}
        onAction={id => setTips(rows => rows.map(tip => tip.id === id ? { ...tip, done: true } : tip))} />
        : <Button size="sm" onClick={() => setOpen(true)}>打开技巧</Button>}
      <p className="text-center text-xs text-fg-grey-700">本地演示，仅更新完成状态。</p>
    </div>
  );
}

type RecognitionSession = {
  lang: string;
  interimResults: boolean;
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void;
  onend: () => void;
  onerror: () => void;
  start(): void;
  stop(): void;
  abort(): void;
};

function startVoice(events: WritingDictation) {
  const browser = window as Window & { SpeechRecognition?: new () => RecognitionSession; webkitSpeechRecognition?: new () => RecognitionSession };
  const Constructor = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  if (!Constructor) throw new Error("Voice input unavailable");
  const recognition = new Constructor();
  let transcript = "";
  let confirmed = false;
  recognition.lang = "zh-CN";
  recognition.interimResults = true;
  recognition.onresult = event => {
    const results = Array.from(event.results);
    transcript = results.map(result => result[0]?.transcript ?? "").join("");
    confirmed = results.length > 0 && results.every(result => result.isFinal);
    events.update(transcript);
  };
  recognition.onerror = () => events.fail("听写未完成，请检查麦克风权限或改用键盘输入。");
  recognition.onend = () => {
    if (confirmed && transcript.trim()) events.finish(transcript);
    else events.fail("未收到完整听写结果，请检查输入内容后手动发送。");
  };
  recognition.start();
  return { stop: () => recognition.stop(), abort: () => recognition.abort() };
}

function sampleVoice(events: WritingDictation) {
  const sample = "写一封会议改期通知";
  let length = 0;
  const abort = () => clearInterval(timer);
  const stop = () => { abort(); events.finish(sample.slice(0, length)); };
  const timer = setInterval(() => {
    events.update(sample.slice(0, ++length));
    if (length === sample.length) stop();
  }, 350);
  return { stop, abort };
}

const examples = [
  ["润色邮件", "您好，随信附上本周项目进展。请您在周五前确认交付时间，方便我们安排下一轮评审。谢谢！"],
  ["精简文案", "周五前确认交付时间，下周启动评审。"],
  ["调整语气", "方便的话，能否在周五前确认一下交付时间？我们好提前安排评审。"],
  ["起草回复", "收到，谢谢提醒。我将在周四核对进度，并在周五前回复您。"],
  ["写一封会议改期通知", "各位好，原定周三的项目例会调整至周四上午十点，会议地点不变。给大家带来的不便，敬请谅解。"],
];

export function WritingAssistantDemo() {
  const [turns, setTurns] = useState<WritingTurn[]>([]);
  const [simulate, setSimulate] = useState(true);
  const last = turns.at(-1);
  const pending = last?.status === "streaming" ? last : undefined;
  const request = pending?.prompt;
  const id = pending?.id;
  useEffect(() => {
    if (!request) return;
    const reply = examples.find(([prompt]) => prompt === request)?.[1] ?? `关于“${request}”，建议先写清背景，再列出希望对方采取的行动，最后说明回复期限。`;
    const letters = Array.from(reply);
    let length = 0;
    const timer = setInterval(() => {
      const answer = letters.slice(0, ++length).join("");
      const status = length === letters.length ? "complete" : "streaming";
      if (status === "complete") clearInterval(timer);
      setTurns(rows => rows.map(row => row.id === id ? { ...row, answer, status } : row));
    }, 55);
    return () => clearInterval(timer);
  }, [id, request]);
  return (
    <div className="w-full max-w-md space-y-3">
      <WritingAssistant turns={turns} suggestions={examples.slice(0, 4).map(([prompt]) => prompt)}
        onSend={prompt => setTurns(rows => [...rows, { id: String(rows.length), prompt, answer: "", status: "streaming" }])}
        onDictate={simulate ? sampleVoice : startVoice} />
      <label className="flex items-center gap-2 text-xs text-fg-grey-700">
        <input type="checkbox" checked={simulate} onChange={event => setSimulate(event.target.checked)} />
        模拟听写。取消后点击麦克风使用浏览器语音识别。
      </label>
    </div>
  );
}
