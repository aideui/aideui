"use client";

import { useEffect, useRef, useState } from "react";
import {
  AttachmentList, CheckboxWithLabel, Composer, ComposerAction, ComposerHeader, ComposerInput, ComposerSend, ComposerToolbar,
  type AttachmentItem, type ComposerFileRejection,
} from "@aideui/core";
import { PaperclipLinear } from "@aideui/core/icons";
import { Section } from "../../cases/_shared";

const MAX_FILES = 4;
const MAX_SIZE = 10 * 1024 * 1024;
const REASONS: Record<ComposerFileRejection["reason"], string> = { type: "格式不支持", size: "超过 10 MB", count: `最多 ${MAX_FILES} 个` };

type Attached = AttachmentItem & { file: File };

/** The simulated network failure in the history case. */
class DemoSendError extends Error {}

function AttachmentsCase() {
  const [files, setFiles] = useState<Attached[]>([]);
  const [notice, setNotice] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  const nextId = useRef(0);
  // Object URLs are made and revoked in event handlers, never inside state updaters, which may run twice.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => { urls.forEach(url => URL.revokeObjectURL(url)); urls.clear(); };
  }, []);
  const release = (items: Attached[]) => items.forEach(item => {
    if (!item.previewUrl) return;
    URL.revokeObjectURL(item.previewUrl);
    previews.current.delete(item.previewUrl);
  });

  const add = (picked: File[], source: string) => {
    const items = picked.map(file => {
      const previewUrl = file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined;
      if (previewUrl) previews.current.add(previewUrl);
      return { id: String(nextId.current++), name: file.name, size: file.size, previewUrl, file };
    });
    setNotice(`${{ drop: "拖入", paste: "粘贴", picker: "选择" }[source] ?? source}了 ${picked.length} 个文件`);
    setFiles(current => [...current, ...items]);
  };
  const remove = (id: string) => {
    release(files.filter(item => item.id === id));
    setFiles(current => current.filter(item => item.id !== id));
  };
  const send = (text: string) => {
    setSent(current => [...current, files.length ? `${text || "（只发附件）"}（附件 ${files.length} 个）` : text]);
    release(files);
    setFiles([]);
    setNotice("");
  };

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <Composer
        placeholder="把发票拖进来，或者直接粘贴截图…"
        accept="image/*,.pdf,.xlsx,.csv"
        maxFiles={MAX_FILES - files.length}
        maxFileSize={MAX_SIZE}
        onFiles={add}
        onFilesRejected={rejections => setNotice(rejections.map(({ file, reason }) => `${file.name}：${REASONS[reason]}`).join("；"))}
        hasAttachments={files.length > 0}
        onSend={send}
      >
        {files.length > 0 && <ComposerHeader><AttachmentList items={files} onRemove={remove} /></ComposerHeader>}
        <ComposerInput />
        <ComposerToolbar>
          <ComposerAction label="添加附件" icon={<PaperclipLinear size={18} />} pickFiles />
          <span className="ml-auto"><ComposerSend /></span>
        </ComposerToolbar>
      </Composer>
      {notice && <p role="status" className="text-xs text-fg-grey-700">{notice}</p>}
      {sent.length > 0 && <p className="text-xs text-fg-grey-500">已发送：{sent.join(" · ")}</p>}
    </div>
  );
}

function HistoryCase() {
  const [history, setHistory] = useState(["本周退款按原因拆一下", "导出成 Excel 发给财务"]);
  const [failNext, setFailNext] = useState(true);
  const [error, setError] = useState("");
  // Composer puts the draft back and rethrows; this page already shows the error, so it marks its own demo failure handled.
  useEffect(() => {
    const handled = (event: PromiseRejectionEvent) => { if (event.reason instanceof DemoSendError) event.preventDefault(); };
    window.addEventListener("unhandledrejection", handled);
    return () => window.removeEventListener("unhandledrejection", handled);
  }, []);
  const send = (text: string) => {
    // Which send fails is decided when it is sent, so a quick second send can still go through.
    const fails = failNext;
    if (fails) setFailNext(false);
    setError("");
    return new Promise<void>((resolve, reject) => {
      setTimeout(() => {
        if (fails) {
          setError(`「${text}」发送失败：网络断开`);
          reject(new DemoSendError("offline"));
          return;
        }
        setHistory(current => [...current, text]);
        resolve();
      }, 600);
    });
  };
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <CheckboxWithLabel checked={failNext} onChange={setFailNext} label="下一次发送失败" />
      <Composer placeholder="按 ↑ 找回发过的话…" history={history} onSend={send}>
        <ComposerInput />
        <ComposerToolbar><span className="ml-auto"><ComposerSend /></span></ComposerToolbar>
      </Composer>
      {error && <p role="alert" className="text-xs text-fg-red">{error}</p>}
      <p className="text-xs text-fg-grey-500">历史：{history.join(" · ")}</p>
    </div>
  );
}

export function ComposerCases() {
  return (
    <div className="flex flex-col gap-8">
      <Section title="拖拽、粘贴附件" description="把文件拖到输入框上松开、在输入框里粘贴截图，或点回形针选择；组件只收集文件交给 onFiles，上传和列表由宿主管。accept、maxFiles、maxFileSize 挡下的文件走 onFilesRejected，带原因。有附件时传 hasAttachments，正文为空也能发送。">
        <AttachmentsCase />
      </Section>
      <Section title="历史与发送失败" description="传 history 后，光标在首行按 ↑、末行按 ↓ 翻看发过的消息，翻到底回到正在写的草稿；输入法组字时不翻。onSend 返回的 Promise 失败时，刚发的内容放回输入框；之后又发了新消息或改过内容就不放回。组件只负责放回草稿，错误照常抛出，宿主仍应自行展示；restoreOnError={false} 可关闭。">
        <HistoryCase />
      </Section>
    </div>
  );
}
