"use client";

import { useEffect, useRef, useState } from "react";
import { DropdownPanel, MenuItem } from "@aideui/core";
import {
  AltArrowDownLinear,
  ArrowRightUpLinear,
  CopyLinear,
  DocumentTextLinear,
  StarsLinear,
} from "@aideui/core/icons";

const SITE = "https://aideui.com";

type Status = { key: "prompt" | "page"; result: "done" | "error" } | null;

function pageUrl() {
  return SITE + window.location.pathname;
}

async function taskPrompt() {
  const response = await fetch("/prompts" + window.location.pathname.replace(/\/$/, ""));
  if (!response.ok) throw new Error("prompt " + response.status);
  return response.text();
}

function askPrompt() {
  return `阅读 ${pageUrl()}.md ，它是 AideUI 文档的 Markdown 版本。我接下来会问这一页的问题，请按页面内容回答。`;
}

export function CopyPageMenu() {
  const [status, setStatus] = useState<Status>(null);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  // Fetched once on mount so the click copies text that is already here: writeText-only browsers lose the user gesture while waiting on the network.
  const prompt = useRef<{ text?: string; pending?: Promise<string> }>({});

  useEffect(() => {
    const pending = taskPrompt();
    prompt.current = { pending };
    pending.then((text) => { prompt.current.text = text; }, () => { prompt.current = {}; });
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  async function pageMarkdown() {
    const response = await fetch(window.location.pathname.replace(/\/$/, "") + ".md");
    if (response.ok) return response.text();
    return document.querySelector("article")?.innerText.trim() ?? "";
  }

  async function copy(key: "prompt" | "page", text: () => string | Promise<string>) {
    setOpen(false);
    try {
      // Safari only allows clipboard writes started synchronously in the click; ClipboardItem accepts the pending text.
      const pending = Promise.resolve(text()).then((value) => {
        if (!value) throw new Error("empty");
        return value;
      });
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
        await navigator.clipboard.write([new ClipboardItem({ "text/plain": pending.then((value) => new Blob([value], { type: "text/plain" })) })]);
      } else {
        await navigator.clipboard.writeText(await pending);
      }
      setStatus({ key, result: "done" });
    } catch {
      setStatus({ key, result: "error" });
    }
    window.setTimeout(() => setStatus(null), 2000);
  }

  function openIn(base: string) {
    setOpen(false);
    window.open(base + encodeURIComponent(askPrompt()), "_blank", "noopener,noreferrer");
  }

  const label = (key: "prompt" | "page", idle: string) =>
    status?.key === key ? (status.result === "done" ? "已复制" : "复制失败") : idle;
  const pill = "flex h-9 shrink-0 items-center gap-2 bg-fg-grey-100 px-4 text-sm font-semibold text-fg-black transition-colors hover:bg-fg-grey-200";

  return (
    <div ref={root} className="relative flex max-w-full flex-wrap items-center gap-2" aria-live="polite">
      <button type="button" onClick={() => copy("prompt", () => prompt.current.text ?? prompt.current.pending ?? taskPrompt())} className={`${pill} rounded-full`}>
        <StarsLinear size={14} color="currentColor" />
        {label("prompt", "复制提示词")}
      </button>
      <div className="flex items-center gap-px">
        <button
          type="button"
          onClick={() => copy("page", pageMarkdown)}
          className={`${pill} rounded-s-full`}
        >
          <CopyLinear size={14} color="currentColor" />
          {label("page", "复制页面")}
        </button>
        <button
          type="button"
          aria-label="更多复制方式"
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen((value) => !value)}
          className={`${pill} rounded-e-full px-3`}
        >
          <AltArrowDownLinear size={14} color="currentColor" />
        </button>
      </div>
      {open && (
        <div role="menu" className="absolute end-0 top-full z-30 mt-2">
          <DropdownPanel width="w-56">
            <MenuItem className="w-full" lead={{ kind: "icon", icon: <ArrowRightUpLinear size={18} color="currentColor" /> }} label="在 Claude 中打开" onClick={() => openIn("https://claude.ai/new?q=")} />
            <MenuItem className="w-full" lead={{ kind: "icon", icon: <ArrowRightUpLinear size={18} color="currentColor" /> }} label="在 ChatGPT 中打开" onClick={() => openIn("https://chatgpt.com/?q=")} />
            <MenuItem className="w-full" lead={{ kind: "icon", icon: <DocumentTextLinear size={18} color="currentColor" /> }} label="查看 Markdown" onClick={() => { setOpen(false); window.open(window.location.pathname.replace(/\/$/, "") + ".md", "_blank", "noopener"); }} />
            <MenuItem className="w-full" lead={{ kind: "icon", icon: <DocumentTextLinear size={18} color="currentColor" /> }} label="查看 llms.txt" onClick={() => { setOpen(false); window.open("/llms.txt", "_blank", "noopener"); }} />
          </DropdownPanel>
        </div>
      )}
    </div>
  );
}
