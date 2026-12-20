"use client";
import { Button } from "@aideui/core";
import { NativeSelect } from "@aideui/core/components/ui/native-controls";
import { useState } from "react";
import { Toggle, cn } from "@aideui/core";
import { MAP_PATHS, MAP_VIEWBOX } from "@aideui/core/components/ui/map-data";
import { AgentScreen } from "../_screen";

const regions = ["全球", "北美洲", "南美洲", "欧洲", "非洲", "亚洲", "大洋洲"];
const bounds = [
  MAP_VIEWBOX,
  "0 0 124 95",
  "60 84 70 94",
  "142 11 69 55",
  "135 51 99 106",
  "225 29 101 78",
  "269 95 88 82",
];
// Indexes in the local Figma base map. Paths without sample observations stay neutral.
const countries: [string, string, number[], number, number, number][] = [
  ["墨西哥", "MX", [32], 64, 156, 76],
  ["美国", "US", [33, 37], 62, 227, 72],
  ["阿根廷", "AR", [64], 39, 60, 58],
  ["印度", "IN", [308], 29, 150, 69],
  ["中国", "CN", [307], 26, 184, 74],
  ["西班牙", "ES", [191], 24, 42, 86],
  ["德国", "DE", [150], 23, 58, 56],
  ["英国", "GB", [156], 21, 33, 62],
  ["巴西", "BR", [67], 20, 65, 72],
  ["澳大利亚", "AU", [337], 18, 28, 61],
  ["法国", "FR", [193], 17, 46, 68],
  ["日本", "JP", [310], 14, 49, 81],
  ["加拿大", "CA", [10, 11, 14, 29], 13, 31, 67],
  ["南非", "ZA", [267], 12, 21, 77],
  ["埃及", "EG", [215], 10, 19, 64],
  ["意大利", "IT", [166], 9, 34, 60],
  ["秘鲁", "PE", [78], 7, 18, 71],
];
const labels = ["可见度", "声量份额", "正向情感"];
const pathIndex = new Map(countries.flatMap(([, , ids], i) => ids.map((id) => [id, i] as const)));
function flag(code: string) {
  return String.fromCodePoint(...Array.from(code, (c) => 127397 + c.charCodeAt(0)));
}
export default function Regions() {
  const [region, zoom] = useState(0),
    [metric, measure] = useState(0),
    [period, range] = useState(7),
    [active, point] = useState<number>(),
    [shaded, paint] = useState(true);
  const scores = countries.map(([name, code, ids, seen, hits, positive], i) => {
    const delta = period === 7 ? 0 : ((i * 7 + period) % 11) - 5;
    return {
      name,
      code,
      ids,
      i,
      continent: MAP_PATHS[ids[0]].c + 1,
      seen: seen + delta,
      hits: hits + delta * 2,
      positive: positive + delta,
    };
  });
  const total = scores.reduce((n, c) => n + c.hits, 0);
  const data = scores.map((s) => ({ ...s, value: [s.seen, (100 * s.hits) / total, s.positive][metric] }));
  const rows = data.filter((c) => !region || region === c.continent).sort((a, b) => b.value - a.value);
  const selected = active === undefined ? undefined : data[active];
  const max = Math.max(...data.map((c) => c.value));
  function change(value: number) {
    zoom(value);
    point(undefined);
  }
  const hover = (i: number) => ({
    onMouseEnter: () => point(i),
    onMouseLeave: () => point(undefined),
    onFocus: () => point(i),
    onBlur: () => point(undefined),
  });
  return (
    <AgentScreen slug="brand-regions">
      <div className="mx-auto max-w-7xl space-y-5 p-4 @2xl:p-7">
        <h2 className="text-xl font-semibold">品牌在 AI 回答中的表现</h2>
        <div className="flex flex-wrap items-center gap-3">
          <div className="mr-auto flex gap-1">
            {[7, 30, 90].map((n) => (
              <Button variant="unstyled"
                key={n}
                aria-pressed={period === n}
                onClick={() => range(n)}
                className="cursor-pointer rounded-lg px-3 py-2 aria-pressed:bg-fg-grey-100"
              >
                {n} 天
              </Button>
            ))}
          </div>
          <NativeSelect
            className="rounded-lg border border-fg-grey-200 bg-background p-2"
            aria-label="地图范围"
            value={region}
            onChange={(e) => change(Number(e.target.value))}
          >
            {regions.map((r, i) => (
              <option value={i} key={r}>
                {r}
              </option>
            ))}
          </NativeSelect>
          <span className="flex items-center gap-2">
            地图着色
            <Toggle ariaLabel="地图着色" checked={shaded} onChange={() => paint(!shaded)} />
          </span>
        </div>
        <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-4">
            <div className="flex min-h-16 items-center justify-between gap-2">
              {selected ? (
                <div
                  role="tooltip"
                  className="rounded-lg border border-fg-grey-200 bg-background px-3 py-2 shadow-sm"
                >
                  <strong>
                    {flag(selected.code)} {selected.name}
                  </strong>
                  <p className="text-xs text-fg-grey-600">
                    {labels[metric]} {selected.value.toFixed(1)}% · {selected.hits} 次提及
                  </p>
                </div>
              ) : (
                <p className="text-xs text-fg-grey-600">聚焦国家查看指标，按 Enter 放大所在大洲。</p>
              )}
              {region !== 0 && (
                <Button variant="unstyled" className="shrink-0 cursor-pointer text-fg-blue" onClick={() => change(0)}>
                  回到全球
                </Button>
              )}
            </div>
            <svg aria-label="品牌区域地图" className="aspect-[1.8] w-full" viewBox={bounds[region]}>
              {MAP_PATHS.map(({ d, c }, id) => {
                if (region && region !== c + 1) return null;
                const index = pathIndex.get(id);
                if (index === undefined)
                  return <path key={id} d={d} className="fill-fg-grey-100 stroke-background" strokeWidth={0.24} />;
                const country = data[index],
                  hot = active === index;
                return (
                  <path
                    key={id}
                    data-region={country.code}
                    role="button"
                    aria-label={country.name + "地图"}
                    tabIndex={id === country.ids[0] ? 0 : -1}
                    d={d}
                    className={cn(
                      "cursor-pointer stroke-background outline-none",
                      shaded || hot ? "fill-fg-blue" : "fill-fg-grey-200",
                    )}
                    fillOpacity={hot || !shaded ? 1 : 0.16 + (0.72 * country.value) / max}
                    strokeWidth={hot ? 0.65 : 0.25}
                    {...hover(index)}
                    onClick={() => change(country.continent)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        change(country.continent);
                      }
                    }}
                  />
                );
              })}
            </svg>
            <p className="text-xs leading-5 text-fg-grey-600">
              本地样本 · 示意地图。声量份额按全球样本提及数计算，未采样区域以灰色显示。
            </p>
          </div>
          <div className="min-w-0">
            <div className="flex gap-1 border-b border-fg-grey-100 pb-3">
              {labels.map((v, i) => (
                <Button variant="unstyled"
                  className="flex-1 cursor-pointer rounded-lg py-2 text-xs aria-pressed:bg-fg-grey-100"
                  key={v}
                  aria-pressed={metric === i}
                  onClick={() => measure(i)}
                >
                  {v}
                </Button>
              ))}
            </div>
            <ol className="max-h-[560px] overflow-auto">
              {rows.map((c) => (
                <li key={c.code}>
                  <Button variant="unstyled"
                    data-rank={c.code}
                    onClick={() => change(c.continent)}
                    {...hover(c.i)}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-3 text-left",
                      active === c.i && "bg-fg-blue-50",
                    )}
                  >
                    <span>{flag(c.code)}</span>
                    <span className="mr-auto">{c.name}</span>
                    <strong className="tabular-nums">{c.value.toFixed(1)}%</strong>
                    <span className="w-16 text-right text-xs text-fg-grey-600">{c.hits} 次</span>
                  </Button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </AgentScreen>
  );
}
