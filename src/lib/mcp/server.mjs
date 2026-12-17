import { branchSummary } from "../branch-reference.mjs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import data from "./data.json" with { type: "json" };
import { expandComponent } from "./component-catalog.mjs";
import { closest, normalize, queryTerms, rank } from "./search.mjs";
import { checkCode, ruleList } from "../../../public/aideui-check.mjs";

const groups = { components: data.components, blocks: data.blocks, screens: data.screens, guides: data.guides, rules: data.rules };
const componentByName = new Map(data.components.map(item => [item.name, item]));
const controlNames = new Map(data.components.filter(item => item.kind === "value" && /^[A-Z]/.test(item.name)).map(item => [normalize(item.name), item.name]));
const screenBySlug = new Map(data.screens.map(item => [item.slug, item]));
const screenBySource = new Map(data.screens.map(item => [item.source, item]));
const aliases = { icons: "icons", status: "status-presentation", layout: "layout-grid", "page-standards": "page-recommended-standard" };
export const toolNames = ["search", "recommend", "list_components", "get_component", "list_blocks", "get_block", "list_screens", "get_screen", "get_tokens", "check_code", "get_rules", "list_guides", "get_guide"];
const pagination = { page: z.number().int().min(1).default(1), pageSize: z.number().int().min(1).max(50).default(20) };
const detail = { detail: z.enum(["summary", "full"]).default("summary") };
const clip = (value, length) => { const text = String(value ?? "").replace(/\s+/g, " ").trim(); return text.length > length ? text.slice(0, length - 1) + "…" : text; };
const summary = item => ({ slug: item.slug, title: item.title ?? item.name, ...(item.label ? { label: item.label } : {}), ...(item.category ? { category: item.category } : {}), description: clip(item.description ?? item.signature ?? "", 160), ...(item.kind ? { kind: item.kind } : {}) });

const index = [
  ...data.components.map(item => ({ type: "components", item, boost: (item.kind === "value" ? 10 : -30) + (item.oneShotDefault ? 25 : 0), fields: { name: normalize(item.name), title: normalize(item.name), label: normalize(item.label), family: normalize(item.family), description: normalize(item.signature?.slice(0, 200)) } })),
  ...data.blocks.map(item => ({ type: "blocks", item, boost: 15, fields: { name: normalize(item.slug), title: normalize(item.title), category: normalize(item.category), description: normalize(item.description), body: normalize(item.component) } })),
  ...data.screens.map(item => ({ type: "screens", item, boost: item.components.length || item.blocks.length ? 5 : -30, fields: { name: normalize(item.slug), title: normalize(item.title), description: normalize([...item.blocks, ...item.components].join(" ")) } })),
  ...data.guides.map(item => ({ type: "guides", item, boost: 5, fields: { name: normalize(item.slug), title: normalize(item.title), body: normalize(item.content) } })),
  ...data.rules.map(item => ({ type: "rules", item, boost: 0, fields: { name: normalize(item.slug), title: normalize(item.title), body: normalize(item.content) } })),
];

function search({ query, type = "all", includeTypes = false, page = 1, pageSize = 20 }) {
  const exact = normalize(query);
  const results = rank(index.filter(entry => (type === "all" || entry.type === type) && (includeTypes || entry.item.kind !== "type" || entry.fields.name === exact)), query);
  return {
    coreVersion: data.coreVersion,
    total: results.length,
    page,
    pageSize,
    ...(results.length && !results.some(entry => entry.matchedAll) ? { note: "没有同时命中全部关键词的结果，以下按相关度排序。" } : {}),
    ...(!results.length ? { suggestions: closest(index.filter(entry => type === "all" || entry.type === type), query).map(entry => entry.item.slug) } : {}),
    items: results.slice((page - 1) * pageSize, page * pageSize).map(entry => ({ type: entry.type, ...summary(entry.item) })),
  };
}

function find(items, slug, type) {
  const exact = items.find(entry => entry.slug === slug);
  if (exact) return exact;
  const loose = items.filter(entry => normalize(entry.slug) === normalize(slug));
  if (loose.length === 1) return loose[0];
  const found = search({ query: slug, type, pageSize: 3 });
  const suggestions = found.items.length ? found.items.map(entry => entry.slug) : found.suggestions;
  throw new Error("未找到：" + slug + (suggestions.length ? "；可能是：" + suggestions.join("、") : "；请先 search 或 list"));
}

// Native controls can inherit hundreds of React attributes. Keep the component's leading
// props, required/defaulted props and common inputs in the summary. Full remains lossless.
const commonProps = new Set("children className id name ref type value defaultValue checked disabled required readOnly placeholder autoComplete autoFocus accept multiple rows min max maxLength onClick onChange onBlur onFocus onKeyDown aria-label aria-describedby role".split(" "));
function componentResult(item, level) {
  if (level === "full") return item;
  const visible = item.props.length <= 100 ? item.props : item.props.filter((prop, i) =>
    i < 20 || !prop.optional || Object.hasOwn(item.defaults, prop.name) || commonProps.has(prop.name));
  const props = visible.map(prop => {
    const choices = data.propChoices[item.name]?.[prop.name];
    return { name: prop.name, type: clip(prop.type, 160), required: !prop.optional,
      ...(choices ? { choices } : {}), ...(prop.description ? { description: clip(prop.description, 160) } : {}) };
  });
  const example = item.examples[0];
  return {
    name: item.name, ...(item.label ? { label: item.label } : {}), kind: item.kind, import: item.import, signature: clip(item.signature, 600), props, defaults: item.defaults,
    ...(item.branches ? { branches: branchSummary(item) } : {}),
    cases: item.cases.map(route => "https://aideui.com" + route), related: item.related.slice(0, 12), coreVersion: item.coreVersion, source: item.source,
    omitted: { propCount: item.props.length - props.length, sourceCodeChars: item.sourceCode.length, exampleChars: example?.code.length ?? 0, documentationChars: item.documentation.length, hint: "需要全部 Props、源码、完整示例和模块文档时用 detail=\"full\"。示例来自：" + (example?.source ?? "无") },
  };
}

function blockResult(item, level) {
  if (level === "full") return item;
  const files = item.registry.files.map(file => ({ path: file.path, lines: file.content.split("\n").length, exports: [...file.content.matchAll(/export (?:function|const) (\w+)/g)].map(match => match[1]) }));
  return { slug: item.slug, title: item.title, category: item.category, description: item.description, component: item.component, install: item.install, dependencies: item.registry.dependencies, files, screens: item.registry.meta?.screens ?? [], preview: "https://aideui.com/blocks/" + item.slug, coreVersion: data.coreVersion, omitted: { hint: "需要完整源码时用 detail=\"full\"，或直接运行 install 命令。" } };
}

function screenResult(item, level, file) {
  // Only serve files in this screen's build-time graph. No runtime filesystem access.
  if (file !== undefined) {
    const reference = item.references.find(entry => entry.file === file);
    if (!reference) throw new Error("该文件不在页面的 references 中：" + file);
    const sourceCode = screenBySource.get(file)?.sourceCode ?? data.screenSources[file];
    return { slug: item.slug, coreVersion: data.coreVersion, ...reference, sourceCode };
  }
  if (level === "full") return { ...item, coreVersion: data.coreVersion };
  const { sourceCode, ...rest } = item;
  return { ...rest, coreVersion: data.coreVersion, omitted: { sourceCodeChars: sourceCode.length, hint: "用 detail=full 获取入口源码，或传入 references 中的 file 获取单个依赖文件的源码。" } };
}

const rolePatterns = [
  ["settings", /设置|配置|偏好|\b(settings?|preferences?)\b/i],
  ["auth", /登录|登陆|注册|找回密码|忘记密码|重置密码|\b(auth|log[ -]?in|sign[ -]?(in|up)|register|(?:forgot|reset) password)\b/i],
  ["layout", /框架|布局|导航栏|侧栏|\b(layout|app shell|sidebar)\b/i],
  ["collection", /(?:任务|项目|敏捷)看板|泳道|\b(kanban|board)\b/i],
  ["detail", /详情|档案|\b(details?|profile)\b/i],
  ["form-page", /表单|新建|新增|创建|编辑|录入|\b(new|add|create|edit|forms?)\b/i],
  ["dashboard", /监控|看板|仪表[板盘]|概览|首屏|日历|日程|\b(dashboard|overview|monitor(?:ing)?|calendar|schedule)\b/i],
  ["collection", /列表|表格|清单|流水|管理|\b(tables?|lists?|directory|manager)\b/i],
  ["agent", /智能体|助手|对话|会话|\b(agents?|assistant|chat|copilot)\b/i],
];
const roleRules = {
  dashboard: ["screens", "status-presentation"], collection: ["status-presentation", "audit-checklist"],
  detail: ["page-patterns"], "form-page": ["overlay-focus"], settings: ["layout-grid"],
  agent: ["ask-ai-host-contract"], auth: ["audit-checklist"], layout: ["layout-grid", "screens"],
};

function recommend({ need }) {
  // Prefer the page being requested over secondary actions, fields and navigation links.
  const focus = need.trim().split(/[，,。:：；;\n]|\s+with\s+|带有|支持/i, 1)[0].replace(/^(?:帮我|请)?(?:做|生成|设计|创建)(?:一个|个)/, "").trim() || need;
  const classify = text => rolePatterns.find(([, pattern]) => pattern.test(text))?.[0];
  const role = classify(focus) ?? classify(need) ?? "collection";
  const pick = (type, count) => {
    const hits = search({ query: focus, type, pageSize: count }).items;
    return hits.length || focus === need || type === "screens" ? hits : search({ query: need, type, pageSize: count }).items;
  };
  const screens = pick("screens", 3);
  const blocks = pick("blocks", 4);
  const used = new Map();
  const add = (name, weight, origin) => {
    const item = componentByName.get(name);
    if (item?.kind !== "value" || !/^[A-Z]/.test(name)) return;
    const hit = used.get(name) ?? { item, score: 0, origins: [] };
    hit.score += weight;
    hit.origins.push(origin);
    used.set(name, hit);
  };
  // Weight the nearest example most. Common layout dependencies shouldn't crowd out requested controls.
  blocks.forEach(({ slug }, i) => {
    for (const name of data.blockComponents[slug]) add(name, [10, 4, 2, 1][i], "block/" + slug);
  });
  screens.forEach(({ slug }, i) => {
    for (const name of screenBySlug.get(slug).components) add(name, [6, 3, 1][i], "screen/" + slug);
  });
  // Exact names and strong synonyms for each requested control can surface even in a long brief.
  const named = new Set();
  for (const term of queryTerms(need)) {
    const key = term.variants.find((variant, i) => term.weights[i] >= 0.7 && controlNames.has(variant));
    if (key) named.add(controlNames.get(key));
  }
  for (const name of named) add(name, 13, "keyword");
  const controls = search({ query: need, type: "components", pageSize: 6 }).items;
  controls.forEach(({ slug }, i) => add(slug, 9 - i, "search"));
  const components = [...used.values()].sort((a, b) => b.score - a.score).slice(0, 10)
    .map(({ item, origins }) => ({ ...summary(item), origins }));
  return {
    need, role, coreVersion: data.coreVersion,
    screens, blocks, components,
    rules: ["page-recommended-standard", ...roleRules[role]].map(slug => ({ slug, title: data.rules.find(rule => rule.slug === slug)?.title })),
    next: ["先 get_screen 或 get_block 看最接近的现成页面，能复用就不重写。", "从 @aideui/core 引入组件，用 get_component 核对每个参数的 type 和 choices。图标仅使用 get_rules(topic=icons) 的 exports 中的名字，从 @aideui/core/icons 引入。", "颜色用 get_tokens 查语义 token，不写 hex。", "写完后调用 check_code 检查，再按 audit-checklist 人工核对视觉和交互。"],
  };
}

const tokenWords = { 主色: "accent", 强调: "accent", 焦点: "focus", 背景: "background", 底色: "surface", 卡片: "surface", 正文: "text-primary", 次要: "text-secondary", 辅助: "text-muted", 禁用: "disabled", 文字: "text", 边框: "border", 分割线: "divider", 危险: "danger", 删除: "danger", 警告: "warning", 遮罩: "overlay", 悬停: "hover", 蓝: "fg-blue", 紫: "fg-violet", 绿: "fg-green", 红: "fg-red", 黄: "fg-yellow", 灰: "fg-grey", 青: "fg-cyan" };
function getTokens({ query, layer = "semantic" }) {
  const term = query ? Object.entries(tokenWords).reduce((value, [word, token]) => value.replace(word, token), query.toLocaleLowerCase()).replace(/\s+/g, "") : "";
  const tokens = data.tokens.filter(token => (layer === "all" || token.layer === layer || (term && layer === "semantic" && token.layer === "primitive")) && (!term || token.name.includes(term) || token.value.toLocaleLowerCase().includes(term)));
  return { coreVersion: data.coreVersion, total: tokens.length, tokens: tokens.slice(0, 60), usage: "业务代码优先用语义 token（如 var(--accent)）；原始色阶在 Tailwind 里写作 bg-fg-blue-500、text-fg-grey-700。默认主色是蓝色。深色模式在 <html> 上加 data-theme=\"dark\"：卡片和面板背景用 bg-background，不要写 bg-white。" };
}

export function executeTool(name, args) {
  if (name === "search") return search(args);
  if (name === "recommend") return recommend(args);
  if (name === "get_tokens") return getTokens(args);
  if (name === "check_code") return { ...checkCode(args.code, args.filename), rules: args.listRules ? ruleList : undefined };
  const group = name === "get_rules" ? "rules" : name.split("_")[1] + (name.startsWith("get_") ? "s" : "");
  const items = groups[group];
  if (!items) throw new Error("未知工具");
  if (name.startsWith("list_")) return { coreVersion: data.coreVersion, total: items.length, page: args.page, pageSize: args.pageSize, items: items.slice((args.page - 1) * args.pageSize, args.page * args.pageSize).map(summary) };
  const item = find(items, name === "get_rules" ? aliases[args.topic] ?? args.topic : args.slug, group);
  if (name === "get_rules" && item.slug === "icons") return { ...item, exports: data.icons };
  if (name === "get_component") return componentResult(expandComponent(data, item), args.detail);
  if (name === "get_block") return blockResult(item, args.detail);
  if (name === "get_screen") return screenResult(item, args.detail, args.file);
  return item;
}

const descriptions = {
  search: "按相关度检索组件、页面组件（blocks）、模板页面（screens）、指南和规范。支持中英文和多个关键词，例如“订单列表 筛选 批量”。默认不返回 TypeScript 类型，includeTypes=true 时返回。",
  recommend: "输入一句页面需求，返回页面角色、最接近的模板页面、页面组件、组件和要先读的规范。写新页面前先调用。",
  list_components: "分页列出 core 导出。",
  get_component: "查询组件的 import、Props、默认值、案例地址和相关导出。默认精简，omitted.propCount 表示省略的参数个数。detail=\"full\" 返回全部参数、源码、完整示例和模块文档。名称不区分大小写和连字符。",
  list_blocks: "分页列出页面组件。",
  get_block: "查询页面组件的安装命令、依赖、文件和关联模板。默认精简；detail=\"full\" 返回完整源码。",
  list_screens: "分页列出模板页面。",
  get_screen: "查询模板路由和按文件列出的静态引用 references。detail=full 返回入口源码，传 file 可读取 references 内指定文件的源码。",
  get_tokens: "查询设计 token。query 可用中文（主色、正文、边框、危险）或 token 名；layer 默认 semantic，可选 primitive、dark（<html data-theme=\"dark\"> 下的取值）、all。",
  check_code: "检查一段页面代码是否违反 AideUI 规范：写死的 hex 颜色、裸 px、引入其他 UI 库、手写按钮/表格/表单控件/弹窗、紫色默认主题、solid 状态、灰色标题、href=\"#\"、空事件处理。返回行号、审计编号和改法。写完页面后调用，全部错误修完再交付。",
  get_rules: "读取规范全文；topic 支持 tokens、icons、status、layout、page-standards、audit-checklist、blocks、screens，也支持 reference 相对路径。icons 的 exports 是可用图标名清单。",
  list_guides: "列出使用指南。",
  get_guide: "读取一篇使用指南全文。",
};

function inputSchema(name) {
  if (name === "search") return { query: z.string().trim().min(1).max(200), type: z.enum(["all", "components", "blocks", "screens", "guides", "rules"]).default("all"), includeTypes: z.boolean().default(false), ...pagination };
  if (name === "recommend") return { need: z.string().trim().min(1).max(300) };
  if (name === "check_code") return { code: z.string().min(1).max(200000), filename: z.string().max(200).default("page.tsx"), listRules: z.boolean().default(false) };
  if (name === "get_tokens") return { query: z.string().trim().max(60).optional(), layer: z.enum(["semantic", "primitive", "dark", "all"]).default("semantic") };
  if (name.startsWith("list_")) return pagination;
  if (name === "get_rules") return { topic: z.string().min(1).max(160) };
  if (name === "get_screen") return { slug: z.string().min(1).max(160), file: z.string().min(1).max(512).optional(), ...detail };
  if (["get_component", "get_block"].includes(name)) return { slug: z.string().min(1).max(160), ...detail };
  return { slug: z.string().min(1).max(160) };
}

export function createServer() {
  const server = new McpServer({ name: "aideui", version: data.coreVersion });
  for (const name of toolNames) {
    server.registerTool(name, { description: descriptions[name], inputSchema: inputSchema(name), annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } }, async args => {
      try { const result = executeTool(name, args); return { structuredContent: { result }, content: [{ type: "text", text: JSON.stringify(result) }] }; }
      catch (error) { return { isError: true, content: [{ type: "text", text: error.message }] }; }
    });
  }
  server.registerResource("aideui-rules", "aideui://rules", { description: "AideUI 唯一规范目录", mimeType: "application/json" }, async uri => ({ contents: [{ uri: uri.href, mimeType: "application/json", text: JSON.stringify(data.rules.map(summary)) }] }));
  server.registerPrompt("aideui-dashboard", { description: "按 AideUI 规范规划运营看板", argsSchema: { goal: z.string().min(1).max(500) } }, async ({ goal }) => ({ messages: [{ role: "user", content: { type: "text", text: "目标：" + goal + "。先 get_rules 读取 page-standards、status、audit-checklist，再 list_screens 选择主模板，检索 Blocks 与组件 API。按 Screen → Blocks → Components 输出配方，缺失能力标记 AIDEUI-GAP 并询问。区分技术检查与浏览器验收。" } }] }));
  server.registerPrompt("aideui-page", { description: "按 AideUI 规范实现任意后台页面", argsSchema: { need: z.string().min(1).max(500) } }, async ({ need }) => ({ messages: [{ role: "user", content: { type: "text", text: "需求：" + need + "。先调用 recommend 拿到页面角色和最接近的模板页面、页面组件；能复用就复制，不重写。再用 get_component 查参数、get_tokens 查颜色。组件从 @aideui/core 引入，图标从 @aideui/core/icons 引入，不写 hex。写完调用 check_code 修完所有错误，再按 audit-checklist 自查。" } }] }));
  return server;
}

export async function handleRequest(request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return new Response("Origin not allowed", { status: 403 });
  if (request.method !== "POST") return new Response("Stateless endpoint only supports POST", { status: 405, headers: { Allow: "POST" } });
  const server = createServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try { return await transport.handleRequest(request); }
  finally { await server.close(); }
}
