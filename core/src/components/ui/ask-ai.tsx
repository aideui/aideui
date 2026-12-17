"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { PlusLinear, StarsLinear } from "../../icons";
import type {
  AskAiRequest,
  AskAiResponse,
  AskAiSessionItem,
} from "../../internal/ask-ai-types";
// Only the entry is static: the panel, its conversation and streamdown load on first open.
import { ASK_AI_ENTRY_CLASS, usePanelInset } from "../../internal/agent-panel-shell";
import {
  loadAskAiPanel,
  loadedAskAiPanel,
  type AskAiPanelComponent,
} from "../../internal/ask-ai-entry";
import { cn } from "../../lib/utils";
import type { AccentColor } from "./accent-utils";

export type {
  AskAiLink,
  AskAiMessage,
  AskAiRequest,
  AskAiResponse,
  AskAiSessionItem,
} from "../../internal/ask-ai-types";

export interface AskAiProps {
  /** Overrides the surrounding accent. Omit to follow the nearest data-accent, or the kit default. */
  color?: AccentColor;
  /** Entry button text and panel title. */
  label?: string;
  suggestions?: string[];
  placeholder?: string;
  /** Return plain text or text with business links. At most two safe links are shown. */
  onSend: (message: string, request: AskAiRequest) => string | AskAiResponse | Promise<string | AskAiResponse>;
  disabled?: boolean;
  className?: string;
  /** Replace the built-in conversation, e.g. with AgentParts driven by your own runtime. */
  messages?: ReactNode;
  /** Replace the built-in composer. */
  composer?: ReactNode;
  /** Earlier conversations, listed under the history button. Displayed as given. */
  sessions?: AskAiSessionItem[];
  currentSessionId?: string;
  onNewSession?: () => void;
  onSelectSession?: (id: string) => void;
  landingTitle?: string;
  /** Supporting copy below the empty-state heading. */
  landingDescription?: string;
}

const DEFAULT_SUGGESTIONS = ["这个页面可以做什么？", "下一步该做什么？", "帮我总结当前内容"];

type LoadState = "loading" | "failed" | "retrying";

function prefetchPanel() {
  loadAskAiPanel().catch(() => {});
}

/**
 * The page-header entry to AideUI Agent: the header button opens the AideUI Agent panel (AgentPanel)
 * with a built-in conversation over `onSend`. For tools, approvals and generative answers, mount
 * AideAgent from @aideui/agent, or pass your own `messages` and `composer`.
 */
export function AskAi({
  color,
  label = "AideUI Agent",
  suggestions = DEFAULT_SUGGESTIONS,
  placeholder = "输入问题…",
  onSend,
  disabled,
  className,
  messages: messagesSlot,
  composer,
  sessions,
  currentSessionId,
  onNewSession,
  onSelectSession,
  landingTitle,
  landingDescription = "告诉我你想了解什么，我来帮你梳理。",
}: AskAiProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [inheritedAccent, setInheritedAccent] = useState<AccentColor | undefined>();
  const accent = color ?? inheritedAccent;
  // Set on first open and kept mounted while closed, so the conversation survives; never on the server.
  const [Panel, setPanel] = useState<AskAiPanelComponent | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const panelRoot = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const loading = useRef(false);

  useLayoutEffect(() => {
    const value = triggerRef.current?.closest("[data-accent]")?.getAttribute("data-accent");
    setInheritedAccent(value === "purple" || value === "blue" || value === "black" ? value : undefined);
  }, [open]);

  useLayoutEffect(() => {
    // Move focus into the newly mounted panel, unless the user moved elsewhere while it loaded.
    const active = document.activeElement;
    if (open && (!active || active === document.body || active === triggerRef.current)) {
      panelRoot.current?.querySelector<HTMLButtonElement>('button[aria-label="关闭"]')?.focus();
    } else if (wasOpen.current && !open && (!active || active === document.body)) {
      triggerRef.current?.focus();
    }
    wasOpen.current = open;
  }, [open, Panel]);

  function setPanelOpen(next: boolean) {
    if (!next) loading.current = false;
    setOpen(next);
  }

  function loadPanel(state: LoadState) {
    const ready = loadedAskAiPanel();
    if (ready) {
      setPanel(() => ready);
      return;
    }
    loading.current = true;
    setLoadState(state);
    loadAskAiPanel().then(
      (component) => { if (loading.current) setPanel(() => component); },
      () => { if (loading.current) setLoadState("failed"); },
    );
  }

  function openPanel() {
    setOpen(true);
    if (!Panel) loadPanel("loading");
  }

  return (
    <>
      <button ref={triggerRef} type="button" aria-label={label} aria-haspopup="dialog"
        aria-expanded={open}
        aria-busy={open && !Panel && loadState !== "failed" ? true : undefined}
        disabled={disabled} onClick={openPanel}
        onPointerEnter={Panel || disabled ? undefined : prefetchPanel}
        onFocus={Panel || disabled ? undefined : prefetchPanel}
        className={cn(ASK_AI_ENTRY_CLASS, "px-3 md:px-4 hover:shadow-[0_4px_16px_-6px_var(--fg-cyan-500)] aria-expanded:shadow-[0_4px_16px_-6px_var(--fg-blue-500)] focus-visible:ring-2 focus-visible:ring-fg-grey-500 disabled:cursor-not-allowed disabled:opacity-50", className)}>
        <StarsLinear size={20} color="var(--fg-blue-500)" />
        <span className="hidden md:inline text-sm font-medium whitespace-nowrap">{label}</span>
      </button>
      <div className="contents" ref={panelRoot} onKeyDown={event => {
        if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing) return;
        if (!(event.target instanceof Element) || !event.target.closest("aside[data-forge-agent]")) return;
        event.stopPropagation();
        setPanelOpen(false);
      }}>
        {Panel ? (
          <Panel
            onSend={onSend}
            messages={messagesSlot}
            composer={composer}
            sessions={sessions}
            currentSessionId={currentSessionId}
            onNewSession={onNewSession}
            onSelectSession={onSelectSession}
            landingTitle={landingTitle}
            label={label}
            suggestions={suggestions}
            placeholder={placeholder}
            disabled={disabled}
            landingDescription={landingDescription}
            open={open}
            onOpenChange={setPanelOpen}
            accent={accent}
          />
        ) : open && (
          <PanelPending
            label={label}
            accent={accent}
            state={loadState}
            onRetry={() => loadPanel("retrying")}
            onClose={() => setPanelOpen(false)}
          />
        )}
      </div>
    </>
  );
}

/** Stands in for the panel while its code loads, and offers a retry if that fails. */
function PanelPending({ label, accent, state, onRetry, onClose }: {
  label: string;
  accent?: AccentColor;
  state: LoadState;
  onRetry: () => void;
  onClose: () => void;
}) {
  usePanelInset(true);
  const retrying = state === "retrying";
  return (
    <div data-accent={accent} className="contents">
      <aside role="dialog" aria-label={label} aria-busy={state !== "failed"} data-forge-agent="pending" className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[400px] flex-col border-l border-fg-grey-200 bg-background shadow-2xl lg:shadow-none">
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-fg-grey-200 pl-4 pr-2">
          <span className="flex items-center gap-1.5 text-sm font-medium tracking-fg text-fg-black"><StarsLinear size={16} color="var(--accent)" />{label}</span>
          <button type="button" aria-label="关闭" title="关闭" onClick={onClose} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-fg-grey-700 transition-colors hover:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-fg-grey-500">
            <PlusLinear size={18} className="rotate-45" />
          </button>
        </header>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          {state === "loading" ? (
            <p role="status" className="text-sm text-fg-grey-700">正在加载 {label}…</p>
          ) : (
            <>
              <p role="alert" className="text-sm text-fg-red">{label} 暂时未能加载，请检查网络后重试。</p>
              {/* Stays mounted while retrying so keyboard focus is not dropped. */}
              <button type="button" aria-disabled={retrying || undefined} onClick={retrying ? undefined : onRetry}
                className="rounded-full border border-fg-grey-200 px-4 py-1.5 text-sm font-medium text-fg-black transition-colors hover:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-fg-grey-500 aria-disabled:cursor-wait aria-disabled:opacity-60">
                {retrying ? "正在重试…" : "重试"}
              </button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
