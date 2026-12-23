export type LensCall = {
  id: string;
  /** Epoch milliseconds. */
  at: number;
  latencyMs: number;
  status: "ok" | "slow" | "error";
  tool: string;
};

export type LensPeriod = "24h" | "7d" | "30d";

export function lensDuration(period: LensPeriod): number {
  return (period === "24h" ? 1 : period === "7d" ? 7 : 30) * 86_400_000;
}

function validCall(call: LensCall): boolean {
  return Number.isFinite(call?.at) && Number.isFinite(call.latencyMs) && call.latencyMs >= 0 &&
    typeof call.id === "string" && !!call.id.trim() && typeof call.tool === "string" && !!call.tool.trim() &&
    (call.status === "ok" || call.status === "slow" || call.status === "error");
}

/** Half-open windows keep calls at a boundary in exactly one interval. */
export function lensWindow(calls: readonly LensCall[], start: number, end: number): LensCall[] {
  return calls.filter(call => validCall(call) && call.at >= start && call.at < end);
}

export function lensStats(calls: readonly LensCall[]) {
  const totals = { ok: 0, slow: 0, error: 0 };
  const durations: number[] = [];
  for (const call of calls) {
    if (!validCall(call)) continue;
    totals[call.status]++;
    durations.push(call.latencyMs);
  }
  durations.sort((a, b) => a - b);
  const count = durations.length;
  const nearestRank = (percent: number) => durations[Math.ceil(percent * count / 100) - 1] ?? 0;
  return { count, p95: nearestRank(95), p50: nearestRank(50), ...totals };
}
