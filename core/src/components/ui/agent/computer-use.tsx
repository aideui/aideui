"use client";

import { AgentCard, CardActions, SoftBadge, fieldInput, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type ComputerField = { id: string; label: string; value: string; action: string };
export type ComputerUseProps = {
  title: string;
  location: string;
  fields: ComputerField[];
  /** Index of the current target. Pass fields.length when finished. */
  current: number;
  manual: boolean;
  onManualChange: (manual: boolean) => void;
  onChange: (field: string, value: string) => void;
  locale?: AgentLocale;
  className?: string;
};

/** Local preview of an agent filling a browser form. The host pauses work while the user has control. */
export function ComputerUse({ title, location, fields, current, manual, onManualChange, onChange, locale = "zh", className }: ComputerUseProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const index = Math.max(0, Math.min(fields.length, Math.floor(current)));
  const done = index === fields.length;
  const working = !manual && !done;
  return <AgentCard title={title} className={cn("w-full [overflow-wrap:anywhere]", className)}
    action={<SoftBadge tone={manual ? "yellow" : done ? "green" : "blue"}>{manual ? t("已接管", "Manual") : done ? t("已完成", "Done") : t("操作中", "Working")}</SoftBadge>}
    footer={<CardActions aside={<span role="status" className={cn("text-fg-grey-700", working && "forge-text-shimmer")}>
      {index}/{fields.length} · {manual ? t("可以直接编辑字段", "Edit the fields") : done ? t("表单已填好", "Form ready") : fields[index]?.action}
    </span>}>
      {!done && <button type="button" className={rowAction} onClick={() => onManualChange(!manual)}>
        {manual ? t("交还助手", "Hand back") : t("接管", "Take over")}
      </button>}
    </CardActions>}>
    <div className="overflow-hidden rounded-xl border border-fg-grey-200">
      <div className="flex items-center gap-2 bg-fg-grey-50 px-3 py-2 text-xs text-fg-grey-700">
        <span aria-hidden className="tracking-widest text-fg-grey-500">•••</span><span className="min-w-0 flex-1 truncate text-center">{location}</span>
      </div>
      <div className="p-4">
        <div className="relative">
          {fields.map((field, i) => <label key={field.id} className="flex h-20 flex-col gap-1 text-xs text-fg-grey-700">
            <span className="truncate">{i < index && <span className="mr-1 text-fg-green-600" aria-hidden>✓</span>}{field.label}</span>
            <input readOnly={!manual} value={field.value} aria-current={working && index === i ? "step" : undefined}
              onChange={event => { if (manual) onChange(field.id, event.target.value); }}
              className={cn(fieldInput, working && index === i && "bg-accent-soft outline-accent")} />
          </label>)}
          {working && <span aria-hidden className="pointer-events-none absolute right-4 top-0 flex items-start text-fg-black transition-transform duration-500 ease-in-out motion-reduce:transition-none"
            style={{ transform: `translateY(${index * 5 + 2.65}rem)` }}>
            <svg width="18" height="22" viewBox="0 0 18 22" fill="currentColor"><path d="M1 1L16 12L9 13L6 20Z" stroke="var(--background)" strokeLinejoin="round" /></svg>
            <span className="mt-3 rounded-lg bg-fg-black px-2 py-1 text-2xs text-white">{t("助手", "Agent")}</span>
          </span>}
        </div>
      </div>
    </div>
  </AgentCard>;
}
