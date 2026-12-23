import type { LensCall } from "@aideui/core";

// A fixed UTC boundary keeps the graph identical on the server and in the browser.
export const lensEnd = Date.UTC(2026, 11, 17);
const day = 86_400_000;
const tools = ["查找订单", "查询物流", "搜索帮助中心", "读取工单", "核对账单"];

// Interpolate a latency distribution from ordered [sample rank, milliseconds] points.
function samples(...points: [number, number][]) {
  const values: number[] = [];
  let lower = 13;
  for (const [rank, upper] of points) {
    const size = rank - values.length;
    for (let i = 1; i <= size; i++) values.push(Math.round(lower + (upper - lower) * i / size));
    lower = upper;
  }
  return values;
}

function createCalls(): LensCall[] {
  const calls: LensCall[] = [];
  let seed = 75;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function add(daysAgo: number, values: number[], status: LensCall["status"] = "ok", span = 1) {
    for (const latencyMs of values) {
      // A shipping service incident on Friday morning produces a localized spike.
      const incident = daysAgo === 5 && latencyMs > 196;
      const offset = incident ? 0.22 + random() * 0.65 : random() * span;
      calls.push({
        id: "call-" + calls.length,
        at: lensEnd - Math.ceil((daysAgo + offset) * day),
        latencyMs, status,
        tool: incident ? "查询物流" : tools[Math.floor(random() * tools.length)],
      });
    }
  }
  add(30, samples([1870, 79], [3553, 181], [3740, 382]), "ok", 30);
  add(14, samples([320, 78], [530, 148], [575, 193]), "ok", 16);
  add(14, [32, 48, 53, 63, 72, 98, 108, 150, 160, 185], "error", 16);
  add(7, samples([155, 80], [284, 195], [285, 302], [300, 427]), "ok", 7);
  add(6, samples([210, 82], [383, 180], [395, 196], [396, 321], [403, 410]));
  add(5, samples([181, 82], [348, 196], [353, 317], [366, 496]));
  add(5, samples([1, 502], [75, 728], [91, 1180]), "slow");
  add(5, [330, 380, 410, 460, 610, 720, 830], "error");
  add(4, samples([220, 82], [405, 181], [418, 196], [419, 321], [426, 410]));
  add(3, samples([220, 80], [418, 182], [431, 196], [432, 321], [439, 410]));
  add(2, samples([220, 82], [399, 181], [412, 196], [413, 321], [420, 410]));
  add(1, samples([218, 82], [399, 168], [411, 196], [412, 321], [419, 410]));
  add(0, samples([246, 77], [260, 82], [463, 196], [464, 217], [483, 312]));
  add(0, [505], "slow");
  add(0, [98, 159, 193, 240, 271, 314, 351], "error");
  return calls.sort((a, b) => a.at - b.at);
}

export const lensCalls = createCalls();
