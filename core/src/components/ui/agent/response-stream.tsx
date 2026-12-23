"use client";

import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick } from "./agent-utils";
import { PromptQueue, RunControlBody, type RunControlsProps, type QueuedPrompt } from "./composer-parts";
import { LiveAnswerText } from "./streaming-answer";

export type ResponseStreamProps = RunControlsProps & {
  question: string;
  assistantName?: string;
  /** Exact prefix delivered by the transport. Retain this value on interruption and append on resume. */
  text: string;
  queue?: QueuedPrompt[];
  onRemove?: (id: string) => void;
};

/** Controlled response with an integrated composer. The host owns the stream and queued turns. */
export function ResponseStream({ question, assistantName = "Aide", text, queue = [], onRemove, className, locale = "zh", ...controls }: ResponseStreamProps) {
  const running = controls.status === "running";
  const reduced = useReducedMotion(controls.motion);
  const activity = controls.activity ?? pick(locale, "正在回答", "Writing");
  // Announce only completed sentences during a stream. The visible text remains the exact transport prefix.
  const spoken = text.split(/(?<=[。！？!?\n])|(?<=\.)(?=\s)/u);
  if (running && !/[。！？!?\n]$/u.test(text)) spoken.pop();
  return <section className={cn("forge-surface-card flex min-h-[330px] w-full min-w-0 max-w-[520px] flex-col text-[13px] leading-5 text-fg-black [overflow-wrap:anywhere]", className)} tabIndex={0} aria-label={pick(locale, "流式回答", "Response stream")}
    onKeyDown={event => {
      if (running && controls.onStop && event.key === "Escape" && event.keyCode !== 229 && !event.defaultPrevented && !event.nativeEvent.isComposing && !event.repeat) {
        event.preventDefault();
        event.stopPropagation();
        controls.onStop();
      }
    }}>
    <p dir="auto" className="mb-4 max-w-[90%] self-end rounded-xl rounded-br-sm bg-background px-3 py-2 whitespace-pre-wrap shadow-sm ring-1 ring-inset ring-fg-grey-200">{question}</p>
    <PromptQueue items={queue} onRemove={onRemove} motion={controls.motion} locale={locale} />
    <article aria-busy={running} data-status={controls.status} aria-label={assistantName}
      className="flex min-w-0 flex-col gap-2 [&_.forge-streaming-body]:text-[13px] [&_.forge-streaming-body]:leading-5 [&_.forge-streaming-body]:after:rounded-[1px] [&_.forge-streaming-body]:after:[animation-duration:1.1s]">
      <header className="flex min-h-5 flex-wrap items-center gap-2">
        <span aria-hidden className="grid size-4 shrink-0 grid-cols-3 gap-[1.5px] p-px">
          {Array.from("010101101", (bit, i) => <i key={i} style={{ animationDelay: (i % 3 + Math.floor(i / 3)) * 120 + "ms" }}
            className={cn("rounded-[0.5px]", (running || bit === "1") && "bg-current", running && !reduced && "motion-safe:animate-[forge-pulse-dot_1200ms_ease-in-out_infinite]")} />)}
        </span>
        <h3 dir="auto" className={cn("font-medium", labelTracking(assistantName))}>{assistantName}</h3>
        {running && <span aria-hidden className={cn("text-xs leading-[18px] text-fg-grey-700", labelTracking(activity))}>{activity}</span>}
      </header>
      <LiveAnswerText text={text} motion={controls.motion}
        status={running ? "streaming" : controls.status === "done" ? "complete" : "stopped"} />
      <RunControlBody inline {...controls} locale={locale}
        className={cn("mt-0.5 ml-6 [&_input]:rounded-md [&_input]:text-[13px] [&_input]:focus:outline-foreground [&_kbd]:px-[5px] [&_kbd]:text-xs [&_kbd]:leading-[18px] [&_kbd]:tracking-normal [&_button:has(kbd)]:bg-background [&_button:has(kbd)]:pr-2.5 [&_button:has(kbd)]:shadow-xs [&_button:has(kbd)]:hover:bg-fg-grey-50 [&_button]:duration-[160ms]",
          locale === "zh" && "[&_button]:tracking-[0.04em]", reduced && "[&_button]:transition-none [&_input]:transition-none")} />
    </article>
    <span className="sr-only" aria-live="polite" aria-atomic="false" aria-relevant="additions">
      {spoken.map((sentence, index) => <span key={index}>{sentence}</span>)}
    </span>
  </section>;
}
