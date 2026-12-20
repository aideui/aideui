"use client";
import { useId, useState } from "react";
import { Button, cn } from "@aideui/core";
export interface PricingPlan {
  name: string;
  monthly: number;
  annual: number;
  visitors: string;
  seats: string;
  spaces: number;
  features: string[];
  recommended?: boolean;
}
export interface PricingPlansProps {
  plans?: PricingPlan[];
  onSelect?: (plan: PricingPlan, annual: boolean) => void;
}
const samples: PricingPlan[] = [
  {
    name: "起步版",
    monthly: 30,
    annual: 288,
    visitors: "1 万",
    seats: "2",
    spaces: 1,
    features: ["基础报表", "邮件支持"],
  },
  {
    name: "成长版",
    monthly: 100,
    annual: 960,
    visitors: "10 万",
    seats: "10",
    spaces: 3,
    features: ["基础报表", "自定义域名", "接口访问", "优先支持"],
    recommended: true,
  },
  {
    name: "企业版",
    monthly: 250,
    annual: 2400,
    visitors: "100 万",
    seats: "不限",
    spaces: 10,
    features: ["自定义域名", "接口访问", "定时报表", "单点登录", "专属支持"],
  },
];
function Price({ amount }: { amount: number }) {
  const digits = String(Number(amount.toFixed(2)))
    .split("")
    .reverse();
  return (
    <span className="inline-flex items-baseline text-3xl font-semibold tabular-nums">
      <span className="sr-only">¥{Number(amount.toFixed(2))}</span>
      <span aria-hidden>¥</span>
      <span aria-hidden className="flex h-9 flex-row-reverse overflow-hidden leading-9">
        {digits.map((digit, i) =>
          digit === "." ? (
            <span key={i}>.</span>
          ) : (
            <span
              key={i}
              className="flex h-9 flex-col motion-safe:transition-transform motion-safe:duration-500"
              style={{ transform: "translateY(-" + Number(digit) * 100 + "%)" }}
            >
              {Array.from("0123456789", (n) => (
                <span key={n} className="h-9 shrink-0">
                  {n}
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </span>
  );
}
export function PricingPlans({ plans = samples, onSelect }: PricingPlansProps) {
  const id = useId();
  const [annual, bill] = useState(true);
  const [open, expand] = useState<string[]>([]);
  const [choice, choose] = useState("");
  return (
    <section aria-label="套餐对比" className="mx-auto max-w-5xl space-y-6 py-6 text-center text-sm">
      <h2 className="text-2xl font-semibold">选择适合团队的套餐</h2>
      <div className="relative inline-grid grid-cols-2 rounded-full bg-fg-grey-100 p-1">
        <span
          aria-hidden
          className={cn(
            "absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-background shadow-sm motion-safe:transition-transform",
            annual && "translate-x-full",
          )}
        />
        {["按月", "按年"].map((label, i) => (
          <button
            type="button"
            key={label}
            className="relative cursor-pointer rounded-full px-6 py-1.5"
            aria-pressed={annual === !!i}
            onClick={() => {
              if (annual !== !!i) {
                bill(!!i);
                choose("");
              }
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid items-start gap-3 text-left md:grid-cols-3">
        {plans.map((p, i) => {
          const shown = open.includes(p.name);
          return (
            <article
              key={p.name}
              className={cn(
                "space-y-4 rounded-xl border bg-background p-4 shadow-sm",
                p.recommended ? "border-fg-blue" : "border-fg-grey-200",
              )}
            >
              <h3 className="flex justify-between font-medium">
                {p.name}
                {p.recommended && <span className="text-xs text-fg-blue">推荐</span>}
              </h3>
              <div>
                <div className="flex items-center gap-1">
                  <Price amount={annual ? p.annual / 12 : p.monthly} /> / 月
                </div>
                <p className="text-xs text-fg-grey-600">
                  {annual ? "每年支付 ¥" + p.annual : "每月支付 ¥" + p.monthly}
                </p>
              </div>
              <Button
                className="w-full"
                variant={p.recommended ? "primary" : "secondary"}
                onClick={() => {
                  choose(p.name);
                  onSelect?.(p, annual);
                }}
              >
                选择{p.name}
              </Button>
              <dl className="space-y-2 border-t border-fg-grey-100 pt-4">
                {[
                  ["每月访客", p.visitors],
                  ["成员席位", p.seats],
                  ["工作空间", p.spaces],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between">
                    <dt className="text-fg-grey-600">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <button
                type="button"
                className="w-full cursor-pointer text-fg-grey-600"
                aria-controls={id + i}
                aria-expanded={shown}
                onClick={() => expand(shown ? open.filter((x) => x !== p.name) : [...open, p.name])}
              >
                {shown ? "收起详情" : "展开详情"}
              </button>
              <div
                id={id + i}
                aria-hidden={!shown}
                className={cn(
                  "grid motion-safe:transition-[grid-template-rows] motion-safe:duration-300",
                  shown ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                )}
              >
                <ul className="min-h-0 space-y-2 overflow-hidden">
                  {p.features.map((feature) => (
                    <li key={feature}>✓ {feature}</li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })}
      </div>
      <output>{choice && "已选" + choice + (annual ? " · 按年" : " · 按月")}</output>
    </section>
  );
}
