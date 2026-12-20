"use client";

import { useEffect, useRef, useState } from "react";
import { ChatInputBar, type ComposerSource } from "@aideui/core";
import { CalendarLinear, FolderOpenLinear } from "@aideui/core/icons";

type Dictation = {
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onend: () => void;
  onerror: () => void;
};

const sources: ComposerSource[] = [
  { id: "summary", kind: "skill", label: "文档总结", description: "技能" },
  { id: "plan", kind: "tool", label: "计划模式", description: "只拟定步骤，移除标签即可退出" },
  { id: "report", kind: "tool", label: "11 月经营报告", description: "引用文档" },
];
const apps = [
  { id: "drive", label: "云盘", icon: FolderOpenLinear },
  { id: "calendar", label: "日历", icon: CalendarLinear },
];

export function ChatComposerDemo() {
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [model, setModel] = useState("auto");
  const [permission, setPermission] = useState("ask");
  const [connected, setConnected] = useState<string[]>([]);
  const [receipt, setReceipt] = useState("");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const current = useRef<Dictation | null>(null);
  useEffect(() => () => {
    const recognition = current.current;
    current.current = null;
    recognition?.abort();
  }, []);

  function dictate() {
    if (current.current) { current.current.stop(); return; }
    const browser = window as Window & { SpeechRecognition?: new () => Dictation; webkitSpeechRecognition?: new () => Dictation };
    const Recognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Recognition) { setError("浏览器不支持听写，请用键盘输入。"); return; }
    setError("");
    try {
      const speech = new Recognition();
      current.current = speech;
      speech.lang = "zh-CN";
      speech.onresult = event => {
        if (current.current !== speech) return;
        const transcript = Array.from(event.results, result => result[0].transcript).join("");
        setDraft(previous => previous + transcript);
      };
      speech.onend = () => {
        if (current.current === speech) { current.current = null; setListening(false); }
      };
      speech.onerror = () => {
        if (current.current === speech) setError("听写失败，请检查麦克风权限或用键盘输入。");
        speech.onend();
      };
      speech.start();
      setListening(true);
    } catch {
      current.current = null;
      setListening(false);
      setError("无法启动听写，请用键盘输入。");
    }
  }

  return <div id="chat-composer" className="mx-auto w-full max-w-2xl scroll-mt-24 rounded-3xl bg-fg-grey-50 p-1">
    <input type="file" hidden multiple ref={picker} onChange={event => {
      const added = Array.from(event.target.files ?? []);
      setFiles(previous => [...previous, ...added]);
      event.target.value = "";
    }} />
    <ChatInputBar multiline sendOnEnter rows={2} value={draft} onChange={setDraft} inputLabel="工作区消息"
      placeholder="输入任务或添加参考资料…" onAttach={() => picker.current?.click()} attachLabel="添加文件"
      sources={sources} sourcesLabel="技能、模式和文档" hasAttachments={files.length > 0}
      attachments={files.length ? <div className="flex min-w-0 flex-wrap gap-1">{files.map((file, index) =>
        <button type="button" key={index} aria-label={`移除 ${file.name}`} className="max-w-full truncate rounded-lg bg-fg-grey-100 px-2 py-1 text-xs"
          onClick={() => setFiles(previous => previous.filter((_, i) => i !== index))}>{file.name} ×</button>)}</div> : undefined}
      models={[{ id: "auto", label: "自动" }, { id: "deep", label: "推理" }]} model={model} onModelChange={setModel} modelMenuLabel="工作区模型"
      permissions={[{ id: "ask", label: "先确认" }, { id: "read", label: "只读" }]} permission={permission} onPermissionChange={setPermission} permissionMenuLabel="审批模式"
      onDictate={dictate} dictateLabel={listening ? "结束听写" : "开始听写"} sendDisabled={listening}
      onSend={(message, _, context) => {
        const labels = [model === "auto" ? "自动" : "推理", permission === "ask" ? "写入前确认" : "只读",
          ...connected, ...files.map(file => file.name), ...(context?.sources.map(item => item.label) ?? [])];
        setReceipt([message, labels.join(" · ")].filter(Boolean).join(" — "));
        setFiles([]);
      }} />
    <div className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs text-fg-grey-700">
      <span className="mr-auto">连接应用（演示）</span>
      {apps.map(({ id, label, icon: Icon }) => <button type="button" key={id} aria-pressed={connected.includes(label)}
        className="flex items-center gap-1 rounded-lg px-2 py-1 hover:bg-fg-grey-100 aria-pressed:bg-accent-soft aria-pressed:text-fg-black"
        onClick={() => setConnected(items => items.includes(label) ? items.filter(name => name !== label) : [...items, label])}>
        <Icon size={15} />{label}{connected.includes(label) && " ✓"}</button>)}
    </div>
    {error && <p role="alert" className="px-3 pb-2 text-xs">{error}</p>}
    <p role="status" className="px-3 pb-2 text-xs leading-5 text-fg-grey-700 [overflow-wrap:anywhere]">
      {listening ? "正在听写，再点麦克风结束。" : receipt ? `本地消息 · ${receipt}` : "文件仅保留在本页。听写由浏览器语音服务处理。"}
    </p>
  </div>;
}
