"use client";

import { useEffect, useRef, useState } from "react";
import { Popover, Button, SetupGuide, TipsPanel, WritingAssistant, type PanelTip, type SetupGroup, type WritingDictation, type WritingTurn } from "@aideui/core";

const groups: SetupGroup[] = [
  { id: "workspace", title: "配置工作区", tasks: [
    { id: "name", label: "为工作区命名", done: false },
    { id: "invite", label: "邀请团队成员", done: false },
    { id: "calendar", label: "连接团队日历", done: false },
  ] },
  { id: "billing", title: "设置账单", tasks: [
    { id: "payment", label: "添加付款方式", done: false },
    { id: "plan", label: "选择订阅方案", done: false },
  ] },
  { id: "account", title: "验证账号", tasks: [{ id: "email", label: "验证邮箱", done: true }] },
];

export function SetupGuideDemo({ preview = false }: { preview?: boolean } = {}) {
  const [items, setItems] = useState(groups);
  const [open, setOpen] = useState(true);
  const [editing, setEditing] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const restore = useRef(false);
  useEffect(() => {
    if (editing || !restore.current || preview) return;
    restore.current = false;
    panel.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }, [open, editing, preview]);

  return (
    <div ref={panel} inert={preview || undefined} className="w-full max-w-[320px]">
      {editing && <form className="w-full space-y-3 rounded-[10px] bg-background p-4 text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-fg-grey-200"
        onKeyDown={event => {
          if (event.key === "Escape" && !event.nativeEvent.isComposing && event.keyCode !== 229) {
            event.preventDefault();
            event.stopPropagation();
            setEditing(false);
          }
        }}
        onSubmit={event => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setItems(items.map(group => ({ ...group, tasks: group.tasks.map(task => ({
            ...task, label: String(data.get(group.id + ":" + task.id) ?? "").trim() || task.label,
          })) })));
          setEditing(false);
        }}>
        <h3 className="text-[15px] font-medium leading-6 tracking-[0.04em]">编辑引导任务</h3>
        {items.map(group => <fieldset key={group.id} className="min-w-0 space-y-1.5">
          <legend className="mb-0.5 text-xs leading-[18px] tracking-[0.04em] text-fg-grey-700">{group.title}</legend>
          {group.tasks.map((task, index) => <input key={task.id} autoFocus={group === items[0] && index === 0} required maxLength={60} name={group.id + ":" + task.id}
            aria-label={group.title + " · 任务 " + (index + 1)} defaultValue={task.label} className="block w-full rounded-md border border-fg-grey-200 px-2 py-1" />)}
        </fieldset>)}
        <div className="flex justify-end gap-2">
          <button type="button" className="cursor-pointer rounded-md px-3 py-1 hover:bg-fg-grey-100" onClick={() => setEditing(false)}>取消</button>
          <button type="submit" className="cursor-pointer rounded-md bg-foreground px-3 py-1 text-background">保存</button>
        </div>
      </form>}
      {open ? <SetupGuide groups={items} sequential className={editing ? "hidden" : undefined}
        onEdit={() => { restore.current = true; setEditing(true); }}
        onClose={() => { restore.current = true; setOpen(false); }}
        onToggle={(groupId, taskId, done) => setItems(rows => rows.map(group => group.id === groupId
          ? { ...group, tasks: group.tasks.map(task => task.id === taskId ? { ...task, done } : task) } : group))} />
        : <div className="flex justify-end"><Button size="sm" onClick={() => { restore.current = true; setOpen(true); }}>打开引导</Button></div>}
    </div>
  );
}

const initialTips: PanelTip[] = [
  { id: "invite", title: "邀请团队成员", description: "邀请同事一起推进项目，集中查看反馈。", action: "邀请" },
  { id: "find", title: "快速搜索", description: <>按 <kbd className="inline-flex h-[18px] items-center rounded bg-fg-grey-100 px-[5px] align-middle font-sans text-xs leading-none ring-1 ring-inset ring-fg-grey-200">⌘K</kbd> 跳转到页面、项目或设置。</>, action: "试一试" },
  { id: "weekly", title: "每周简报", description: "每周一早上收到简报，了解上周有哪些变化。", action: "开启" },
  { id: "chat", title: "连接 Slack", description: "有事项需要你处理时，自动在指定频道发布提醒。", action: "连接" },
  { id: "mobile", title: "移动应用", description: "外出时也能用手机查看动态、审批请求。", action: "获取应用" },
  { id: "pro", title: "升级专业版", description: "不限项目数量，享受优先支持和高级分析。", action: "查看方案", primary: true },
  { id: "theme", title: "切换外观", description: "选择浅色或深色主题，也可以跟随系统设置。", action: "切换" },
  { id: "key", title: "创建 API 密钥", description: "让自己的应用通过 API 访问工作区。", action: "创建密钥" },
  { id: "export", title: "导出数据", description: "下载工作区数据，留作备份或迁移到其他工具。", action: "导出" },
];

export function TipsPanelDemo({ preview = false }: { preview?: boolean } = {}) {
  const [tips, setTips] = useState(initialTips);
  const [open, setOpen] = useState(true);
  const panel = useRef<HTMLDivElement>(null);
  const restore = useRef(false);
  useEffect(() => {
    if (!restore.current || preview) return;
    restore.current = false;
    panel.current?.querySelector<HTMLButtonElement>("button")?.focus();
  }, [open, preview]);
  function togglePanel() {
    restore.current = true;
    setOpen(value => !value);
  }
  return <div ref={panel} inert={preview || undefined} className="w-full min-w-0 max-w-[720px]">
    {open ? <TipsPanel tips={tips} onClose={togglePanel} footerNote="演示仅记录完成状态。"
      onAction={id => setTips(rows => rows.map(tip => tip.id === id ? { ...tip, done: true } : tip))} />
      : <div className="flex justify-center"><Button size="sm" onClick={togglePanel}>打开技巧</Button></div>}
  </div>;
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
  ["润色我的邮件", "您好，随信附上本周项目进展。请您在周五前确认交付时间，方便我们安排下一轮评审。谢谢！"],
  ["让文案更精简", "周五前确认交付时间，下周启动评审。"],
  ["调整表达语气", "方便的话，能否在周五前确认一下交付时间？我们好提前安排评审。"],
  ["起草回复", "收到，谢谢提醒。我将在周四核对进度，并在周五前回复您。"],
  ["写一封会议改期通知", "各位好，原定周三的项目例会调整至周四上午十点，会议地点不变。给大家带来的不便，敬请谅解。"],
];

export function WritingAssistantDemo({ preview = false }: { preview?: boolean } = {}) {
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
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let length = 0;
    let timer: number;
    const write = () => {
      length += reduced ? letters.length : 1;
      const answer = letters.slice(0, length).join("");
      const status = length >= letters.length ? "complete" : "streaming";
      setTurns(rows => rows.map(row => row.id === id ? { ...row, answer, status } : row));
      if (status === "streaming") timer = window.setTimeout(write, 55);
    };
    timer = window.setTimeout(write, reduced ? 0 : 640);
    return () => window.clearTimeout(timer);
  }, [id, request]);
  return (
    <div className="relative mx-auto w-full max-w-[380px]" inert={preview || undefined}>
      <WritingAssistant title="Aide" motion={preview ? "none" : "auto"} onNewChat={() => setTurns([])} turns={turns} suggestions={examples.slice(0, 4).map(([prompt]) => prompt)}
        onSend={prompt => setTurns(rows => [...rows, { id: String(rows.length), prompt, answer: "", status: "streaming" }])}
        onDictate={simulate ? sampleVoice : startVoice} />
      {!preview && <Popover align="end" trigger={<button type="button" className="absolute top-full right-0 mt-1.5 cursor-pointer rounded-md px-1.5 py-1 text-xs tracking-[0.04em] text-fg-grey-700 hover:bg-fg-grey-100">{simulate ? "模拟听写" : "语音识别"}</button>}>
        <label className="flex items-center gap-2 text-xs text-fg-grey-700">
        <input type="checkbox" checked={simulate} onChange={event => setSimulate(event.target.checked)} />
        模拟听写。取消后点击麦克风使用浏览器语音识别。
        </label>
      </Popover>}
    </div>
  );
}
