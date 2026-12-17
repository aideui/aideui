"use client";

import { isValidElement, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnchoredPanel } from "../../../internal/anchored-panel";
import { AskAiCompactComposerContext } from "../../../internal/ask-ai-composer-context";
import { cn } from "../../../lib/utils";
import { ChatInputBar } from "../chat-input-bar";
import { IconButton } from "../icon-button";
import { Conversation } from "./agent-conversation";
import { ConversationList, type ConversationItem } from "./conversation-list";
import { ClockCircleLinear, PenNewSquareLinear, PlusLinear, StarsLinear } from "../../../icons";

import { ASK_AI_ENTRY_CLASS, PANEL_WIDTH, usePanelInset } from "../../../internal/agent-panel-shell";

export const AGENT_PANEL_WIDTH = PANEL_WIDTH;

/** The AideUI Agent entry: white pill with a blue–cyan–green gradient outline. */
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

  if (!open) {
    if (!launcher) return null;
    return (
      <button
        type="button"
        ref={trigger}
        aria-haspopup="dialog"
        data-forge-agent="launcher"
        onClick={() => { setHistoryOpen(false); onOpenChange(true); }}
        className={cn("fixed bottom-5 right-5 z-50", AGENT_ENTRY_CLASS, "shadow-[0_8px_24px_-6px_color-mix(in_srgb,var(--fg-blue-500)_45%,transparent)] hover:scale-[1.03] hover:shadow-[0_10px_28px_-6px_var(--fg-cyan-500)]")}
      >
        <StarsLinear size={20} color="var(--fg-blue-500)" />
        {launcherLabel ?? title}
      </button>
    );
  }

  return (
    <aside ref={panel} tabIndex={-1}
      onKeyDown={event => {
        if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing || historyOpen ||
            !event.currentTarget.contains(event.target as Node)) return;
        event.preventDefault();
        onOpenChange(false);
      }}
      role="dialog" aria-label={title} data-forge-agent="panel" className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[400px] flex-col border-l border-fg-grey-200 bg-background shadow-2xl lg:shadow-none">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-fg-grey-200 pl-4 pr-2">
        <span className="flex items-center gap-1.5 text-sm font-medium tracking-fg text-fg-black"><StarsLinear size={16} color="var(--accent)" />{title}</span>
        <div className="flex items-center">
          {sessions && sessions.length > 0 && onSelectSession && (
            <AnchoredPanel open={historyOpen} onOpenChange={setHistoryOpen} label="历史对话"
              trigger={<IconButton variant="ghost" shape="square" size="sm" aria-label="历史对话" title="历史对话"><ClockCircleLinear size={16} /></IconButton>}>
                <div className="max-h-[28rem] w-72 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl bg-background p-2 shadow-[0px_4px_30px_0px_rgba(77,84,100,0.20)] outline outline-1 outline-offset-[-1px] outline-fg-grey-200">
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
          {onNewChat && <IconButton variant="ghost" shape="square" size="sm" aria-label="新对话" title="新对话" onClick={onNewChat}><PenNewSquareLinear size={16} /></IconButton>}
          {/* The icon set has no bare cross; a turned plus keeps the same stroke. */}
          <IconButton variant="ghost" shape="square" size="sm" aria-label="关闭" title="关闭" onClick={() => onOpenChange(false)}><PlusLinear size={18} className="rotate-45" /></IconButton>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col">
        <Conversation followKey={followKey}>
          {children ?? empty}
        </Conversation>
      </div>
      <div className="shrink-0 px-3 pb-3">
        {notice}
        {isValidElement(composer)
          ? <AskAiCompactComposerContext value={true}>{composer}</AskAiCompactComposerContext>
          : <ChatInputBar multiline sendOnEnter density="compact" showAttachment={false} hasMessages={Boolean(children)} {...(composer as ComponentProps<typeof ChatInputBar>)} />}
      </div>
    </aside>
  );
}
