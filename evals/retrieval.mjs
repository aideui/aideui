// Offline retrieval evaluation, independent of the generated-page scorer.
import { pathToFileURL } from "node:url";
import { executeTool } from "../src/lib/mcp/server.mjs";
import cases from "./retrieval-cases.json" with { type: "json" };
import tasks from "./tasks.json" with { type: "json" };

export function evaluateRetrieval(run = executeTool) {
  const queries = cases.map(({ query, type, expected, role }) => {
    const result = run("search", { query, type, pageSize: 3 });
    const top = result.items.map(item => item.slug);
    const rank = top.findIndex(slug => expected.includes(slug)) + 1;
    if (!role) return { query, type, expected, top, rank };
    const plan = run("recommend", { need: query });
    return { query, type, expected, top, rank, role, predicted: plan.role,
      recommended: plan[type].some(item => expected.includes(item.slug)) };
  });
  const plans = tasks.map(({ id, prompt, role, expect }) => {
    const plan = run("recommend", { need: prompt });
    const names = plan.components.map(item => item.slug);
    return { id, role, predicted: plan.role, missing: expect.filter(group => !group.some(name => names.includes(name))) };
  });
  const withRole = queries.filter(item => item.role);
  const correct = items => items.filter(item => item.predicted === item.role).length;
  const scores = {
    queries: queries.length, top1: queries.filter(item => item.rank === 1).length, top3: queries.filter(item => item.rank).length,
    roleQueries: withRole.length, roles: correct(withRole), recommended: withRole.filter(item => item.recommended).length,
    tasks: plans.length, taskRoles: correct(plans), taskComponents: plans.filter(item => !item.missing.length).length,
  };
  return { scores, queries, plans };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const report = evaluateRetrieval();
  if (process.argv.includes("--json")) console.log(JSON.stringify(report, null, 2));
  else {
    console.table(report.scores);
    for (const result of report.queries) if (result.rank !== 1 || result.role !== result.predicted || result.recommended === false) console.log(result);
    for (const plan of report.plans) if (plan.role !== plan.predicted || plan.missing.length) console.log(plan);
  }
}
