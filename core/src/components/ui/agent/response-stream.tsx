"use client";

import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick } from "./agent-utils";
import { PromptQueue, RunControls, type RunControlsProps, type QueuedPrompt } from "./composer-parts";
import { StreamingAnswer } from "./streaming-answer";

export type ResponseStreamProps = RunControlsProps & {
  question: string;
  /** Exact prefix delivered by the transport. Retain this value on interruption and append on resume. */
  text: string;
  queue?: QueuedPrompt[];
  onRemove?: (id: string) => void;
};

/** Controlled response with an integrated composer. The host owns the stream and queued turns. */
export function ResponseStream({ question, text, queue = [], onRemove, className, locale = "zh", ...controls }: ResponseStreamProps) {
  const running = controls.status === "running";
  return <AgentCard className={cn("w-full", className)} tabIndex={0} aria-label={pick(locale, "流式回答", "Response stream")}
    onKeyDown={event => {
      if (running && controls.onStop && event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing && !event.repeat) {
        event.preventDefault();
        event.stopPropagation();
        controls.onStop();
      }
    }}>
    <div className="flex flex-col gap-3 [overflow-wrap:anywhere]">
      <p className="max-w-[90%] self-end whitespace-pre-wrap rounded-2xl bg-fg-grey-100 px-3 py-2 text-sm">{question}</p>
      <div className="min-h-20">
        <StreamingAnswer text={text} locale={locale} motion={controls.motion} duration={0}
          status={running ? "streaming" : controls.status === "done" ? "complete" : "stopped"} />
      </div>
      <PromptQueue items={queue} onRemove={onRemove} motion={controls.motion} locale={locale} />
      <RunControls {...controls} locale={locale} />
    </div>
  </AgentCard>;
}
