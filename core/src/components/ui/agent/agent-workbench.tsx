"use client";

import { useState, type ReactNode } from "react";
import { DocumentTextLinear, FolderOpenLinear, StarsLinear } from "../../../icons";
import { Modal } from "../modal";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import { pick, type AgentLocale } from "./agent-utils";

export type AgentWorkbenchProps = {
  requester: string;
  avatar?: ReactNode;
  prompt: string;
  assistant: string;
  files: { name: string; detail: string }[];
  tools: { id: string; icon?: ReactNode; name: string; scope: string; activity: string }[];
  /** Chronological history. The last step is current until complete. */
  steps: { label: string; toolId?: string; file?: string }[];
  complete?: boolean;
  locale?: AgentLocale;
  className?: string;
};

export function AgentWorkbench({ requester, avatar, prompt, assistant, files, tools, steps, complete, locale = "zh", className }: AgentWorkbenchProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [node, inspect] = useState<string>();
  const tool = tools.find(item => "tool-" + item.id === node);
  const file = files.find(item => "file-" + item.name === node);
  const detail = tool?.name ?? file?.name ?? (node === "assistant" ? assistant : undefined);
  const current = complete ? undefined : steps.at(-1);
  const edge = (to: string, active: boolean, horizontal = false) => ({
    from: "assistant", to, horizontal, active: active || undefined, revision: active ? steps.length : undefined,
    color: active ? "text-fg-blue" : "text-fg-grey-400",
  });
  const card = "min-w-0 space-y-2 rounded-xl border border-fg-grey-200 bg-background p-3 wrap-anywhere";
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-3 text-xs text-fg-black", className)}>
    <p role="status">{assistant} · {current?.label ?? (complete ? t("已完成", "Complete") : t("就绪", "Ready"))}</p>
    <div className="overflow-x-auto">
      <div className="relative space-y-12 p-1" style={{ minWidth: Math.max(37, tools.length * 11) + "rem" }}>
        <div className="grid grid-cols-[1fr_1.45fr_1.15fr] gap-6">
          <div data-link-node="user" className={card}>
            <strong className="flex items-center gap-2">{avatar}{requester}</strong>
            <p className="rounded-lg bg-fg-grey-50 p-2 leading-relaxed">{prompt}</p>
          </div>
          <div data-link-node="assistant" className={cn(card, "relative")}>
            <strong className="flex items-center gap-2"><StarsLinear size={16} /><button type="button" className="after:absolute after:inset-0" onClick={() => inspect("assistant")}>{assistant}</button></strong>
            <ol className="space-y-2 rounded-lg bg-fg-grey-50 p-2">
              {steps.slice().reverse().map((s, i) => <li key={steps.length - i} aria-current={s === current ? "step" : undefined}
                className="flex items-center gap-1.5 text-fg-grey-800 aria-[current=step]:text-fg-black">
                <span aria-hidden="true">{s === current ? "●" : "✓"}</span>{s.label}
                {tools.find(tool => tool.id === s.toolId)?.icon}
              </li>)}
            </ol>
          </div>
          <div data-link-node="files" className={card}>
            <strong className="flex items-center gap-2"><FolderOpenLinear size={16} />{t("已上传文件", "Uploaded files")} · {files.length}</strong>
            {files.map(f => <button type="button" onClick={() => inspect("file-" + f.name)} key={f.name} className={cn("flex w-full flex-wrap items-center gap-1", f.name === current?.file && "font-semibold underline")}>
              <DocumentTextLinear size={14} />{f.name}<span className="ml-auto text-fg-grey-800">{f.detail}</span>
            </button>)}
          </div>
        </div>
        <div className="grid auto-cols-fr grid-flow-col gap-3">
          {tools.map(tool => <button type="button" onClick={() => inspect("tool-" + tool.id)} key={tool.id} data-link-node={"tool-" + tool.id} className={cn(card, tool.id === current?.toolId && "border-fg-blue")}>
            <div className="flex items-center gap-1.5">{tool.icon}<strong>{tool.name}</strong>
              <span className="ml-auto">{tool.id === current?.toolId ? t("调用中", "Calling") : t("就绪", "Ready")}</span>
            </div>
            <p className="text-fg-grey-800">{tool.scope}</p><p>{tool.activity}</p>
          </button>)}
        </div>
        <AgentLinks edges={[{ from: "user", to: "assistant", horizontal: true, color: "text-fg-grey-400" },
          edge("files", !!current?.file && files.some(f => f.name === current.file), true),
          ...tools.map(tool => edge("tool-" + tool.id, current?.toolId === tool.id))]} />
      </div>
    </div>
    <Modal open={!!detail} title={detail ?? ""} locale={locale} onOpenChange={v => { if (!v) inspect(undefined); }}>
      <p>{tool ? tool.scope + " · " + tool.activity : file?.detail ?? prompt}</p>
      <ol className="mt-3 space-y-2 text-sm">
        {steps.filter(s => tool ? s.toolId === tool.id : file ? s.file === file.name : true).map((s, i) =>
          <li key={i}>{[s.label, tools.find(item => item.id === s.toolId)?.name, s.file].filter(Boolean).join(" · ")}</li>)}
      </ol>
    </Modal>
  </section>;
}
