"use client";

// The AskAi panel and its conversation. Loaded on first open (see ask-ai-entry), so the
// header entry does not pull AgentPanel, streamdown and the agent kit into every PageHeader.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { AskAiProps } from "../components/ui/ask-ai";
import type { AccentColor } from "../components/ui/accent-utils";
import { Button } from "../components/ui/button";
import { AgentPanel } from "../components/ui/agent/agent-panel";
import { AgentMessage, PromptSuggestions } from "../components/ui/agent/agent-conversation";
import { AgentWelcome } from "../components/ui/agent/agent-welcome";
import { StreamingAnswer } from "../components/ui/agent/streaming-answer";
import { ThinkingIndicator } from "../components/ui/agent/thinking";
import type { AskAiLink, AskAiMessage, AskAiSessionItem } from "./ask-ai-types";

const EMPTY_MESSAGES: AskAiMessage[] = [];

export type AskAiPanelProps = Omit<AskAiProps, "color" | "className" | "label" | "suggestions" | "placeholder" | "landingDescription"> & {
  label: string;
  suggestions: string[];
  placeholder: string;
  landingDescription: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accent?: AccentColor;
};

function responseLinks(links: AskAiLink[] = []): AskAiLink[] {
  return links.filter(({ label, href }) => {
    if (!label.trim() || !href.trim()) return false;
    try {
      return ["http:", "https:"].includes(new URL(href, "https://forge.local").protocol);
    } catch {
      return false;
    }
  }).slice(0, 2).map(({ label, href }) => ({ label: label.trim(), href: href.trim() }));
}

export function AskAiPanel({
  label,
  suggestions,
  placeholder,
  onSend,
  disabled,
  messages: messagesSlot,
  composer,
  sessions,
  currentSessionId,
  onNewSession,
  onSelectSession,
  landingTitle,
  landingDescription,
  open,
  onOpenChange,
  accent,
}: AskAiPanelProps) {
  const requestRef = useRef<AbortController | null>(null);
  const [draft, setDraft] = useState("");
  const sessionsControlled = sessions !== undefined;
  const [internalSessions, setInternalSessions] = useState<AskAiSessionItem[]>([]);
  const sessionList = sessions ?? internalSessions;
  const [pickedId, setPickedId] = useState<string | null>(currentSessionId ?? null);
  const activeId = currentSessionId !== undefined ? currentSessionId : pickedId;
  const threadKey = activeId || "default";
  const [threads, setThreads] = useState<Record<string, AskAiMessage[]>>({});
  const threadsRef = useRef(threads);
  useLayoutEffect(() => { threadsRef.current = threads; }, [threads]);
  const conversation = threads[threadKey] ?? EMPTY_MESSAGES;
  const [pending, setPending] = useState(false);
  // The reply that arrived last fades in; replies already read show at once.
  const [fresh, setFresh] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const [failedQuestion, setFailedQuestion] = useState<string | null>(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  function writeThread(key: string, next: AskAiMessage[]) {
    const updated = { ...threadsRef.current, [key]: next };
    threadsRef.current = updated;
    setThreads(updated);
  }

  function selectSession(id: string) {
    if (currentSessionId === undefined) setPickedId(id);
    setError(null);
    setFailedQuestion(null);
    onSelectSession?.(id);
  }

  function startNewSession() {
    setDraft("");
    setError(null);
    setFailedQuestion(null);
    if (!sessionsControlled) {
      const id = `ask-${Date.now()}`;
      setInternalSessions((prev) => [{ id, title: "新对话" }, ...prev]);
      setPickedId(id);
    }
    onNewSession?.();
  }

  function stop() {
    requestRef.current?.abort();
    requestRef.current = null;
    setPending(false);
  }

  async function send(question: string, retry = false) {
    const text = question.trim();
    if (!text || requestRef.current || disabled) return;
    const controller = new AbortController();
    requestRef.current = controller;
    const sentKey = threadKey;
    const prior = threadsRef.current[sentKey] ?? [];
    const history: AskAiMessage[] = retry ? prior : [...prior, { role: "user", content: text }];
    writeThread(sentKey, history);
    if (!sessionsControlled && activeId) {
      setInternalSessions((prev) => prev.map((item) => (
        item.id === activeId && item.title === "新对话"
          ? { ...item, title: text.replace(/\s+/g, " ").slice(0, 80) }
          : item
      )));
    }
    setDraft("");
    setError(null);
    setFailedQuestion(null);
    setPending(true);
    try {
      const response = await onSend(text, {
        messages: history.map((message) => ({ ...message, ...(message.links && { links: message.links.map((link) => ({ ...link })) }) })),
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const reply = typeof response === "string" ? { text: response } : response;
      if (!reply.text.trim()) throw new Error("Empty response");
      const links = responseLinks(reply.links);
      writeThread(sentKey, [...history, { role: "assistant", content: reply.text, ...(links.length > 0 && { links }) }]);
      setFresh(`${sentKey}:${history.length}`);
    } catch {
      if (!controller.signal.aborted) {
        setError("回复暂时未能完成，请重试。");
        setFailedQuestion(text);
      }
    } finally {
      if (!controller.signal.aborted) {
        requestRef.current = null;
        setPending(false);
      }
    }
  }

  const transcript = conversation.length > 0 || pending || error ? (
    <div role="log" aria-label="对话记录" aria-live="polite" className="flex flex-col gap-5">
      {conversation.map((message, index) => message.role === "user"
        ? <AgentMessage key={index} role="user">{message.content}</AgentMessage>
        : (
          <div key={index} className="flex flex-col gap-2">
            <StreamingAnswer text={message.content} format="markdown" size="sm" streaming={fresh === `${threadKey}:${index}`} />
            {message.links && (
              <div className="flex flex-wrap gap-2">
                {message.links.map((link, linkIndex) => <a key={linkIndex} href={link.href} className="max-w-full break-words rounded-full border border-fg-grey-200 px-3 py-1.5 text-sm font-medium text-fg-black hover:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-fg-grey-500">{link.label}</a>)}
              </div>
            )}
          </div>
        ))}
      {pending && <ThinkingIndicator />}
      {error && <div className="flex items-center gap-3"><p role="alert" className="text-sm text-fg-red">{error}</p><Button size="sm" variant="tertiary" color="grey" onClick={() => failedQuestion && void send(failedQuestion, true)}>重试</Button></div>}
    </div>
  ) : undefined;

  const empty = (
    <AgentWelcome
      size="sm"
      title={landingTitle || "有什么可以帮你？"}
      description={landingDescription}
      footer={<PromptSuggestions size="sm" suggestions={suggestions} onSelect={(question) => void send(question)} />}
    />
  );

  return (
    <div data-accent={accent} className="contents">
      <AgentPanel
        title={label}
        open={open}
        onOpenChange={onOpenChange}
        launcher={false}
        empty={empty}
        followKey={`${conversation.length}-${pending}`}
        onNewChat={startNewSession}
        sessions={sessionList}
        currentSessionId={activeId ?? undefined}
        onSelectSession={selectSession}
        composer={composer ?? {
          value: draft,
          onChange: setDraft,
          onSend: (message: string) => void send(message),
          placeholder,
          disabled,
          status: pending ? "running" : "idle",
          onStop: stop,
        }}
      >
        {messagesSlot ?? transcript}
      </AgentPanel>
    </div>
  );
}
