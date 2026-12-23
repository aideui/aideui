"use client";

import { isValidElement, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnchoredPanel } from "../../../internal/anchored-panel";
import { AskAiCompactComposerContext } from "../../../internal/ask-ai-composer-context";
import { cn } from "../../../lib/utils";
import { ChatInputBar } from "../chat-input-bar";
import { IconButton } from "../icon-button";
import { labelTracking } from "./agent-utils";
import { Conversation } from "./agent-conversation";
import { ConversationList, type ConversationItem } from "./conversation-list";
import { ClockCircleLinear, PenNewSquareLinear, PlusLinear, StarsLinear } from "../../../icons";

import { ASK_AI_ENTRY_CLASS, PANEL_WIDTH, usePanelInset } from "../../../internal/agent-panel-shell";

export const AGENT_PANEL_WIDTH = PANEL_WIDTH;

/** The AideUI Agent entry: a compact, high-contrast launcher. */
export const AGENT_ENTRY_CLASS = ASK_AI_ENTRY_CLASS;

/** An earlier conversation in the history list; `updatedAt` groups it by day. */
export type AgentSession = ConversationItem;

export type AgentPanelProps = {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The floating launcher; turn it off when the app opens the panel from its own button. */
  launcher?: boolean;
  launcherLabel?: string;
  /** Shown above the composer when there is nothing in the conversation yet. */
  empty?: ReactNode;
  /** Changes when content arrives, to keep following the latest reply. */
  followKey?: unknown;
  children?: ReactNode;
  onNewChat?: () => void;
  /** Earlier conversations, listed under the history button. */
  sessions?: AgentSession[];
  currentSessionId?: string;
  onSelectSession?: (id: string) => void;
  onRenameSession?: (id: string, title: string) => void;
  onDeleteSession?: (id: string) => void;
  onPinSession?: (id: string, pinned: boolean) => void;
  /** Above the composer: errors, attachments, notices. */
  notice?: ReactNode;
  /** ChatInputBar props, or your own composer. Quick-action cards (`quickActions`) open on an empty chat and fold once it has messages. */
  composer: ComponentProps<typeof ChatInputBar> | ReactNode;
};

/**
 * The AideUI Agent panel without a runtime: launcher, side panel, header, conversation and composer.
 * AideAgent drives it with the chat runtime; an app with its own runtime (e.g. an app-side agent harness)
 * renders its turns inside it.
 */
export function AgentPanel({ title, open, onOpenChange, launcher = true, launcherLabel, empty, followKey, children, onNewChat, sessions, currentSessionId, onSelectSession, onRenameSession, onDeleteSession, onPinSession, notice, composer }: AgentPanelProps) {
  const [historyOpen, setHistoryOpen] = useState(false);

  const showHistory = historyOpen && !!sessions?.length && !!onSelectSession;
  const panel = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const previousOpen = useRef(false);
  const previousFocus = useRef<HTMLElement | null>(null);
  usePanelInset(open);
  useLayoutEffect(() => {
    if (open && !previousOpen.current) {
      const active = document.activeElement;
      if (!panel.current?.contains(active)) {
        previousFocus.current = active instanceof HTMLElement ? active : null;
        panel.current?.focus({ preventScroll: true });
      }
    } else if (!open && previousOpen.current && document.activeElement === document.body) {
      // Leave focus alone when the user moved elsewhere in the non-modal workspace.
      (trigger.current ?? previousFocus.current)?.focus({ preventScroll: true });
    }
    previousOpen.current = open;
  }, [open]);

  function closePanel() {
    setHistoryOpen(false);
    onOpenChange(false);
  }

  if (!open) {
    if (!launcher) return null;
    return (
      <button
        type="button"
        ref={trigger}
        aria-haspopup="dialog"
        data-forge-agent="launcher"
        onClick={() => { setHistoryOpen(false); onOpenChange(true); }}
        className={cn("fixed right-5 bottom-5 z-50", AGENT_ENTRY_CLASS, "max-w-[calc(100vw-40px)] cursor-pointer shadow-md hover:shadow-lg motion-safe:transition-[color,background-color,box-shadow] motion-safe:duration-[160ms] motion-reduce:transition-none", labelTracking(launcherLabel ?? title))}
      >
        <StarsLinear aria-hidden size={20} className="shrink-0" />
        <span className="truncate">{launcherLabel ?? title}</span>
      </button>
    );
  }

  return (
    <aside ref={panel} tabIndex={-1}
      onKeyDown={event => {
        if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229 || showHistory ||
            !event.currentTarget.contains(event.target as Node)) return;
        event.preventDefault();
        closePanel();
      }}
      role="dialog" aria-label={title} data-forge-agent="panel" className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[400px] min-w-0 flex-col border-l border-foreground/[0.08] bg-background text-[13px] leading-5 text-fg-black shadow-2xl focus-visible:-outline-offset-2 lg:shadow-none motion-safe:transition-[opacity,translate] motion-safe:duration-[220ms,320ms] motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:starting:translate-x-8 motion-safe:starting:opacity-0">
      <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-foreground/[0.06] pr-2 pl-4">
        <h2 className={cn("flex min-w-0 items-center gap-1.5 font-medium", labelTracking(title))}>
          <StarsLinear size={16} aria-hidden className="shrink-0" />
          <span className="truncate" title={title}>{title}</span>
        </h2>
        <div className="flex shrink-0 items-center gap-1 text-fg-grey-700 [&_button]:rounded-lg [&_button]:motion-safe:transition-colors [&_button]:motion-safe:duration-[160ms]">
          {sessions && sessions.length > 0 && onSelectSession && (
            <AnchoredPanel open={showHistory} onOpenChange={setHistoryOpen} label="历史对话"
              trigger={<IconButton variant="ghost" shape="square" size="sm" aria-label="历史对话" title="历史对话"><ClockCircleLinear size={16} /></IconButton>}>
                <div className="max-h-[min(28rem,75dvh)] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-2xl bg-background p-2 shadow-lg ring-1 ring-foreground/[0.08]">
                  <ConversationList
                    items={sessions}
                    currentId={currentSessionId}
                    onSelect={id => { onSelectSession(id); setHistoryOpen(false); }}
                    onRename={onRenameSession}
                    onDelete={onDeleteSession}
                    onPin={onPinSession}
                  />
                </div>
            </AnchoredPanel>
          )}
          {onNewChat && <IconButton variant="ghost" shape="square" size="sm" aria-label="新对话" title="新对话" onClick={() => { setHistoryOpen(false); onNewChat(); }}><PenNewSquareLinear size={16} /></IconButton>}
          {/* The icon set has no bare cross; a turned plus keeps the same stroke. */}
          <IconButton variant="ghost" shape="square" size="sm" aria-label="关闭" title="关闭" onClick={closePanel}><PlusLinear size={18} className="rotate-45" /></IconButton>
        </div>
      </header>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <Conversation followKey={followKey}>
          {children ?? empty}
        </Conversation>
      </div>
      <div className="min-w-0 shrink-0 px-3 pb-[max(12px,env(safe-area-inset-bottom))] [@media(max-height:480px)]:max-h-[65dvh] [@media(max-height:480px)]:overflow-y-auto">
        {notice}
        {isValidElement(composer)
          ? <AskAiCompactComposerContext value={true}>{composer}</AskAiCompactComposerContext>
          : <ChatInputBar multiline sendOnEnter density="compact" showAttachment={false} hasMessages={Boolean(children)} {...(composer as ComponentProps<typeof ChatInputBar>)} />}
      </div>
    </aside>
  );
}
