"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Button, Datepicker, NumberField, SelectOption, Slider, TagInput, Toggle } from "@forge-ui-official/core";
import { CheckCircleLinear, StarsLinear } from "@forge-ui-official/core/icons";

const PROMPT = "预算填 1.2 万，优先级调到 70，城市选广州，12 月 15 日交付，标签加上重点，打开通知，然后保存。";

type Values = { budget: number | null; priority: number; city: string; due?: Date; tags: string[]; notify: boolean };

const START: Values = { budget: 5000, priority: 30, city: "sz", due: undefined, tags: ["复投"], notify: false };

const STEPS: { key: keyof Values; label: string; apply: (values: Values) => Values }[] = [
  { key: "budget", label: "预算 12000", apply: values => ({ ...values, budget: 12000 }) },
  { key: "priority", label: "优先级 70", apply: values => ({ ...values, priority: 70 }) },
  { key: "city", label: "城市 广州", apply: values => ({ ...values, city: "gz" }) },
  { key: "due", label: "交付日期 2026-12-15", apply: values => ({ ...values, due: new Date(2026, 11, 15) }) },
  { key: "tags", label: "标签 复投、重点", apply: values => ({ ...values, tags: ["复投", "重点"] }) },
  { key: "notify", label: "通知 已开启", apply: values => ({ ...values, notify: true }) },
];

// Timeline in ticks of 450ms: type the prompt, read the page, set each field, then ask before saving.
const TYPED = 8;
const READ = TYPED + 2;
const FIRST_FIELD = READ + 2;
const ASK = FIRST_FIELD + STEPS.length * 2 + 1;
const END = ASK + 12;

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const prefersReducedMotion = () => window.matchMedia(MOTION_QUERY).matches;
function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useTick(playing: boolean) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setTick(current => (current >= END ? 0 : current + 1)), 450);
    return () => window.clearInterval(timer);
  }, [playing]);
  return [tick, setTick] as const;
}

export function HomeAgentDemo() {
  const reduced = useSyncExternalStore(subscribeMotion, prefersReducedMotion, () => false);
  const [hovered, setHovered] = useState(false);
  const [rawTick] = useTick(!reduced && !hovered);
  const tick = reduced ? END : rawTick;

  const done = Math.max(0, Math.min(STEPS.length, Math.floor((tick - FIRST_FIELD) / 2) + 1));
  const values = STEPS.slice(0, done).reduce((current, step) => step.apply(current), START);
  const active = tick >= FIRST_FIELD && done <= STEPS.length && tick < ASK ? STEPS[done - 1]?.key : undefined;
  const typed = PROMPT.slice(0, Math.ceil((PROMPT.length * Math.min(tick, TYPED)) / TYPED));
  const field = (key: keyof Values) => `home-demo-field${active === key ? " is-active" : ""}`;

  return (
    <div className="home-demo" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <div className="home-demo-page" aria-label="项目设置示例">
        <div className="home-demo-page-head">
          <div>
            <p className="home-demo-crumb">项目 / 华东增长计划</p>
            <h3>项目设置</h3>
          </div>
          <Button color="blue" size="sm">保存设置</Button>
        </div>
        <div className="home-demo-grid">
          <div className={field("budget")}><NumberField label="预算" min={0} max={1000000} value={values.budget} suffix="元" /></div>
          <div className={field("city")}>
            <SelectOption width="100%" label="城市" value={values.city} options={[{ value: "bj", label: "北京" }, { value: "sh", label: "上海" }, { value: "gz", label: "广州" }, { value: "sz", label: "深圳" }]} color="blue" />
          </div>
          <div className={field("priority")}><Slider label="优先级" min={0} max={100} step={10} value={values.priority} color="blue" /></div>
          <div className={field("due")}><Datepicker className="w-full" label="交付日期" value={values.due} placeholder="选择日期" color="blue" /></div>
          <div className={field("tags")}><TagInput label="标签" value={values.tags} color="blue" /></div>
          <div className={`${field("notify")} home-demo-switch`}>
            <span>接收进度通知</span>
            <Toggle color="blue" checked={values.notify} ariaLabel="接收进度通知" />
          </div>
        </div>
      </div>

      <aside className="home-demo-agent" aria-label="Forge Agent 操作过程">
        <div className="home-demo-agent-head">
          <StarsLinear size={16} color="currentColor" aria-hidden="true" />
          Forge Agent
        </div>
        <div className="home-demo-thread">
          {tick > 0 && <p className="home-demo-user">{typed}</p>}
          {tick >= READ && <p className="home-demo-tool"><CheckCircleLinear size={14} color="currentColor" aria-hidden="true" />读取页面：6 个控件</p>}
          {tick >= FIRST_FIELD && (
            <div className="home-demo-steps">
              <p className="home-demo-tool"><CheckCircleLinear size={14} color="currentColor" aria-hidden="true" />一次设置 6 项，逐项读回</p>
              <ul>
                {STEPS.map((step, index) => (
                  <li key={step.key} data-state={index < done ? "done" : "wait"}>{index < done ? "✓" : "·"} {step.label}</li>
                ))}
              </ul>
            </div>
          )}
          {tick >= ASK && (
            <div className="home-demo-ask">
              <p>6 项都改好了。要点「保存设置」吗？</p>
              <div>
                <Button color="blue" size="sm">保存</Button>
                <Button color="black" variant="tertiary" size="sm">先不保存</Button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
