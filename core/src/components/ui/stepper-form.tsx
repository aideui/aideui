"use client";

import { motion } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircleLinear } from "../../icons";
import { useReducedMotion } from "../../internal/motion";
import type { MotionPreference } from "../../lib/motion";
import { cn } from "../../lib/utils";
import { Button } from "./button";

export interface StepperFormProps {
  steps: readonly {
    id: string;
    label: string;
    title: string;
    description?: string;
    content: ReactNode | ((edit: (id: string) => void) => ReactNode);
    /** Return an inline error to stay on this step. */
    validate?: () => string | undefined;
  }[];
  onComplete: () => void;
  success: ReactNode;
  locale?: "zh" | "en";
  motion?: MotionPreference;
  className?: string;
}

export function StepperForm({ steps, onComplete, success, locale = "zh", motion: preference = "auto", className }: StepperFormProps) {
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<string>();
  const [direction, setDirection] = useState(1);
  const focus = useRef<HTMLDivElement>(null);
  const previous = useRef(index);
  const reduced = useReducedMotion(preference);
  const en = locale === "en";
  const current = steps[index];
  const last = index === steps.length - 1;
  useLayoutEffect(() => {
    if (previous.current !== index) focus.current?.focus({ preventScroll: true });
    previous.current = index;
  }, [index]);
  function go(next: number) {
    if (next < 0 || next > steps.length || next === index) return;
    setDirection(next < index ? -1 : 1);
    setError(undefined);
    setIndex(next);
  }
  if (!steps.length) return null;
  return <motion.div layout={reduced ? false : "size"} transition={{ duration: 0.24 }}
    className={cn("w-full max-w-md overflow-hidden rounded-2xl border border-fg-grey-200 bg-background p-4 text-sm text-fg-black", className)}>
    <ol className="mb-5 flex gap-2" aria-label={en ? "Setup progress" : "设置进度"}>
      {steps.map((step, i) => <li key={step.id} className="min-w-0 flex-1" aria-current={i === index ? "step" : undefined}>
        <div className="mb-2 h-1 overflow-hidden rounded-full bg-fg-grey-200">
          <div className={cn("h-full origin-left bg-fg-blue", i > index && "scale-x-0", !reduced && "transition-transform duration-300")} />
        </div>
        <span className={cn("flex items-center gap-1 text-xs wrap-anywhere", i === index ? "font-semibold" : "text-fg-grey-800")}>
          {i < index ? <CheckCircleLinear size={14} aria-label={en ? "Completed" : "已完成"} /> : <span className="shrink-0 tabular-nums">{i + 1}</span>}<span className="min-w-0">{step.label}</span>
        </span>
      </li>)}
    </ol>
    <motion.div key={current?.id ?? "complete"} ref={focus} tabIndex={-1} className="outline-none"
      onKeyDown={event => {
        if (event.key === "Enter" && event.target === event.currentTarget && !event.nativeEvent.isComposing && !last) {
          event.preventDefault();
          event.currentTarget.querySelector("form")?.requestSubmit();
        }
      }}
      initial={reduced ? false : { x: direction * 18, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.2 }}>
      {current ? <form noValidate onInput={() => setError(undefined)} onSubmit={event => {
        event.preventDefault();
        const message = current.validate?.();
        if (message) {
          setError(message);
          event.currentTarget.querySelector<HTMLElement>("[aria-invalid=true], input:invalid, textarea:invalid")?.focus();
          return;
        }
        if (last) onComplete();
        go(index + 1);
      }}>
        <h3 className="text-base font-semibold">{current.title}</h3>
        {current.description && <p className="mt-1 text-xs text-fg-grey-800">{current.description}</p>}
        <div className="my-4 flex flex-col gap-3">
          {typeof current.content === "function" ? current.content(id => {
            const target = steps.findIndex(step => step.id === id);
            if (target < index) go(target);
          }) : current.content}
        </div>
        {error && <p role="alert" className="mb-3 text-xs text-(--status-red-fg)">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-fg-grey-200 pt-3">
          {index > 0 && <Button type="button" size="sm" color="grey" variant="secondary" onClick={() => go(index - 1)}>{en ? "Back" : "上一步"}</Button>}
          <Button type="submit" size="sm" color="dark">{last ? (en ? "Confirm" : "确认") : (en ? "Continue" : "继续")}</Button>
        </div>
      </form> : <div className="flex flex-col items-center gap-4 py-4">
        <div role="status">{success}</div>
        <Button size="sm" variant="secondary" onClick={() => go(0)}>{en ? "Start again" : "重新开始"}</Button>
      </div>}
    </motion.div>
  </motion.div>;
}
