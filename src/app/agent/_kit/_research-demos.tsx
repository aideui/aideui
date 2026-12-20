"use client";

import { useEffect, useRef, useState } from "react";
import { Button, DeepResearchProgress, EmailDraft, FileUpload, type FileItem } from "@aideui/core";

const sections = [
  { id: "sales", title: "销售趋势", summary: "线上订单环比增长 12%。" },
  { id: "returns", title: "退款原因", summary: "尺码问题占退款的 41%。" },
  { id: "action", title: "改进建议", summary: "先为两款外套补齐尺码表。" },
];
const sources = [
  { id: "orders", title: "订单明细", domain: "订单中心", sectionId: "sales" },
  { id: "statement", title: "销售月报", domain: "财务部", sectionId: "sales" },
  { id: "refund", title: "退款清单", domain: "售后中心", sectionId: "returns" },
  { id: "tickets", title: "客服工单", domain: "客服组", sectionId: "returns" },
  { id: "catalog", title: "商品目录", domain: "商品中心", sectionId: "action" },
  { id: "sizes", title: "尺码规范", domain: "运营部", sectionId: "action" },
];

export function ResearchDemo() {
  const [count, setCount] = useState(0);
  const [stopped, setStopped] = useState(false);
  useEffect(() => {
    if (stopped || count >= sources.length) return;
    const timer = setTimeout(() => setCount(count + 1), 4000);
    return () => clearTimeout(timer);
  }, [count, stopped]);
  return <div className="flex w-full max-w-2xl flex-col items-center gap-3">
    <DeepResearchProgress sources={sources} sections={sections} completed={count} stopped={stopped} onStop={() => setStopped(true)} />
    {stopped && <Button size="sm" onClick={() => setStopped(false)}>继续调研</Button>}
    {count === sources.length && <Button size="sm" onClick={() => setCount(0)}>重新调研</Button>}
  </div>;
}

type Transfer = FileItem & { simulateFailure?: boolean };
function transfer(id: string, name: string, size: string, simulateFailure = false): Transfer {
  return { id, name, size, state: "uploading", progress: 0, remainingSeconds: 10, simulateFailure };
}

export function DropzoneDemo() {
  const serial = useRef(0);
  const [files, setFiles] = useState<Transfer[]>([]);
  const active = files.some(file => file.state === "uploading");
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setFiles(items => items.map(file => {
      if (file.state !== "uploading") return file;
      const progress = Math.min(100, (file.progress ?? 0) + 5);
      if (file.simulateFailure && progress >= 35) return { ...file, state: "error", progress: undefined };
      return { ...file, progress, remainingSeconds: (100 - progress) / 10, state: progress === 100 ? "success" : "uploading" };
    })), 500);
    return () => clearInterval(timer);
  }, [active]);
  return <div className="flex w-full max-w-lg flex-col gap-3">
    <FileUpload dropzone className="max-w-none" files={files}
      onUpload={list => {
        const added = Array.from(list, file => transfer(String(++serial.current), file.name, `${Math.ceil(file.size / 1024)} KB`));
        setFiles(items => [...items, ...added]);
      }}
      onRetry={id => setFiles(items => items.map(file => file.id === id ? transfer(id, file.name, file.size) : file))}
      onRemove={id => setFiles(items => items.filter(file => file.id !== id))} />
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span role="status" className="text-xs text-fg-grey-700">已完成 {files.filter(file => file.state === "success").length} / {files.length}</span>
      <Button size="sm" variant="secondary" onClick={() => {
        const examples = [transfer(String(++serial.current), "经营月报.pdf", "4.2 MB"),
          transfer(String(++serial.current), "商品主图.png", "1.8 MB", true), transfer(String(++serial.current), "销售明细.xlsx", "680 KB")];
        setFiles(items => [...items, ...examples]);
      }}>自动播放示例</Button>
    </div>
  </div>;
}

export function EmailDraftDemo() {
  const [revision, setRevision] = useState(0);
  const [sent, setSent] = useState("");
  return <div className="flex w-full max-w-lg flex-col items-center gap-3">
    <EmailDraft key={revision} subject="请核对 11 月经营月报" attachments={["经营月报.pdf"]}
      recipients={[{ id: "lin", name: "林晓", email: "lin@example.com" }, { id: "chen", name: "陈雨", email: "chen@example.com" }]}
      tones={[{ id: "friendly", label: "友好" }, { id: "brief", label: "简短" }, { id: "formal", label: "正式" }]}
      compose={({ name }, { id }) => id === "brief" ? `${name}，请在周五前核对 11 月月报，谢谢。`
        : id === "formal" ? `${name}，您好！\n\n烦请于本周五前核对 11 月经营月报中的订单量及退款金额。如有差异，请附上明细。感谢配合。`
          : `${name}，你好！\n\n11 月的经营月报整理好了，能帮忙看一下订单量和退款金额吗？周五前回复就好，谢谢！`}
      onSend={message => setSent(`本地演示 · ${message.tone.label} · ${message.attachments.length} 个附件`)} />
    {sent && <><span className="text-xs text-fg-grey-700">{sent}</span>
      <Button size="sm" onClick={() => { setSent(""); setRevision(value => value + 1); }}>重新起草</Button></>}
  </div>;
}
