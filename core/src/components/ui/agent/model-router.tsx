"use client";

import { useRef, useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { sharePercentages, pick, type AgentLocale } from "./agent-utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";

export type ModelRoute = { id: string; name: string; price: number; p95: number };
export type RoutingPolicy = { id: string; label: string; weights: Record<string, number> };
export type ModelRouterProps = {
  title: ReactNode;
  routes: ModelRoute[];
  policies: RoutingPolicy[];
  initialPolicy?: string;
  initialFallback?: string;
  onDeploy?: (config: { policy: string; fallback: string; shares: Record<string, number> }) => Promise<void>;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const colors = ["text-fg-violet-400", "text-fg-yellow-500", "text-fg-green-500", "text-fg-blue-400"];

export function ModelRouter({ title, routes, policies, initialPolicy, initialFallback, onDeploy, locale = "zh", motion, className }: ModelRouterProps) {
  const [selected, select] = useState(initialPolicy);
  const [backup, setBackup] = useState(initialFallback);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ key: string; ok: boolean }>();
  const deploying = useRef(false);
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const policy = policies.find(p => p.id === selected) ?? policies[0];
  const fallback = routes.find(r => r.id === backup) ?? routes[0];
  const weights = routes.map(r => {
    const n = policy?.weights[r.id];
    return Number.isFinite(n) && n > 0 ? n : 0;
  });
  const total = weights.reduce((a,b) => a+b, 0);
  const shares = sharePercentages(weights);
  const price = total ? routes.reduce((sum,r,i) => sum + weights[i] / total * r.price, 0) : 0;
  const key = JSON.stringify([policy?.id, fallback?.id, routes.map((r,i) => [r.id, weights[i]])]);
  const valid = !!policy && !!fallback && total > 0;
  async function deploy() {
    if (!valid || !onDeploy || deploying.current) return;
    deploying.current = true;
    setPending(true);
    setResult(undefined);
    try {
      await onDeploy({ policy: policy.id, fallback: fallback.id, shares: Object.fromEntries(routes.map((r,i) => [r.id, weights[i] / total])) });
      setResult({ key, ok: true });
    } catch {
      setResult({ key, ok: false });
    } finally {
      deploying.current = false;
      setPending(false);
    }
  }
  const columns = "grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-1 @[20rem]:gap-2";
  return <AgentCard title={title} className={cn("w-full @container", className)}>
    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
      <div><p className="text-fg-grey-600">{text("混合单价", "Blended cost")}</p>
        <output className="text-base font-semibold tabular-nums">{valid ? "$" + price.toFixed(4) : "—"}</output> / 1K tokens</div>
      <div className="flex flex-wrap gap-1">{policies.map(p =>
        <button key={p.id} type="button" disabled={pending} aria-pressed={policy === p} className="cursor-pointer rounded-lg px-2 py-1 aria-pressed:bg-fg-grey-100 disabled:opacity-60" onClick={() => select(p.id)}>{p.label}</button>)}</div>
    </div>
    <div className="my-4 grid grid-cols-2 items-center gap-2">
      <svg aria-hidden className="w-full overflow-visible" height={routes.length * 34} viewBox={`0 0 150 ${Math.max(1, routes.length * 34)}`} preserveAspectRatio="none">
        {routes.map((r,i) => {
          const middle = routes.length * 17, y = i * 34 + 17;
          const d = `M4 ${middle} H36 C64 ${middle} 64 ${y} 88 ${y} H146`;
          const fraction = total ? weights[i] / total : 0;
          return <g key={r.id} className={colors[i % colors.length]}>
            <path d={d} stroke="currentColor" strokeWidth={fraction ? fraction * 14 : 1} opacity={fraction ? .5 : .12} fill="none" />
            {fraction > 0 && !reduced && <circle key={fraction} r="2.6" fill="currentColor">
              <animateMotion path={d} dur={.6 / fraction + "s"} repeatCount="indefinite" />
            </circle>}
            <circle cx="146" cy={y} r="2.5" fill="currentColor" />
          </g>;
        })}
        <circle cx="4" cy={routes.length * 17} r="3" fill="currentColor" />
      </svg>
      <ul>{routes.map(r => <li key={r.id} title={r.name} className="flex h-[34px] min-w-0 items-center text-xs"><span className="truncate">{r.name}</span></li>)}</ul>
    </div>
    <div className="space-y-2 text-xs tabular-nums">
      <div className={cn(columns,"text-fg-grey-600")}><span>{text("模型", "Model")}</span><span className="w-8 text-right @[20rem]:w-9">{text("份额", "Share")}</span><span className="w-10 text-right @[20rem]:w-12">P95</span><span className="w-12 text-right @[20rem]:w-14">$ / 1K</span></div>
      {routes.map((r,i) => <div key={r.id} className={columns}>
        <span className="min-w-0 break-words" title={r.name}>{r.name}</span>
        <span className="w-8 text-right @[20rem]:w-9">{shares[i]}%</span><span className="w-10 text-right @[20rem]:w-12">{(r.p95/1000).toFixed(2)}s</span><span className="w-12 text-right @[20rem]:w-14">{r.price.toFixed(4)}</span>
      </div>)}
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-fg-grey-100 pt-3 text-xs">
      <label className="flex min-w-0 items-center gap-2"><span className="shrink-0">{text("回退模型", "Fallback")}</span>
        <select value={fallback?.id ?? ""} disabled={pending} onChange={e => setBackup(e.target.value)} className="min-w-0 rounded-md border border-fg-grey-200 bg-background px-2 py-1.5">
          {routes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </label>
      {onDeploy && <button type="button" disabled={pending || !valid} onClick={deploy} className="cursor-pointer rounded-lg bg-fg-blue px-3 py-1.5 text-white disabled:opacity-60">
        {pending ? text("部署中…", "Deploying…") : text("部署", "Deploy")}</button>}
    </div>
    <p role="status" className={cn("mt-1 text-xs", !valid || (result?.key === key && !result.ok) ? "text-fg-red" : "text-fg-green-700")}>
      {!valid ? text("请配置有效流量", "Set valid weights") : result?.key === key ? result.ok ? text("已部署", "Deployed") : text("部署失败，请重试", "Deployment failed. Retry.") : null}
    </p>
  </AgentCard>;
}
