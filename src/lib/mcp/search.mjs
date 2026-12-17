// Business entities are kept apart on purpose: customer ≠ lead, invoice ≠ payment, order ≠ product.
const entityGroups = {
  customer: ["客户", "顾客", "customer", "client"],
  lead: ["线索", "潜客", "lead", "prospect"],
  sale: ["销售", "成交", "商机", "sale", "deal"],
  order: ["订单", "下单", "order"],
  product: ["商品", "产品", "product", "sku"],
  category: ["分类", "类目", "category"],
  seller: ["卖家", "商家", "seller", "vendor"],
  invoice: ["发票", "账单", "invoice", "bill", "billing"],
  payment: ["支付", "付款", "收款", "回款", "payment"],
  transaction: ["交易", "流水", "transaction"],
  contract: ["合同", "contract"],
  ticket: ["工单", "ticket"],
  wallet: ["钱包", "wallet"],
  project: ["项目", "project"],
  task: ["任务", "待办", "task", "todo"],
  member: ["成员", "member"],
};

// Page intents, used to tell list / detail / new / edit screens apart.
const intentGroups = {
  list: ["列表", "清单", "管理", "list", "table", "index", "datatable"],
  detail: ["详情", "详情页", "档案", "detail", "profile"],
  new: ["新增", "新建", "创建", "添加", "new", "create", "add"],
  edit: ["编辑", "修改", "edit", "update"],
  form: ["表单", "录入", "form"],
};

const synonymGroups = [
  ...Object.values(entityGroups),
  ...Object.values(intentGroups),
  ["看板", "仪表盘", "首页", "仪表板", "概览", "首屏", "dashboard", "overview"],
  ["看板", "任务看板", "任务板", "泳道", "kanban", "board"],
  ["表格", "数据表", "记录表", "table", "datatable"],
  ["设置", "配置", "偏好", "settings", "preference"],
  ["审批", "确认", "approval", "confirm", "confirmation"],
  ["筛选", "过滤", "filter"],
  ["搜索", "检索", "搜索框", "search"],
  ["批量", "多选", "bulk", "selection"],
  ["复选框", "勾选", "checkbox"],
  ["导出", "下载", "export", "download"],
  ["财务", "金融", "finance"],
  ["crm", "客户关系"],
  ["智能体", "助手", "对话", "agent", "ai", "assistant", "chat", "copilot"],
  ["日历", "日程", "calendar", "schedule"],
  ["日期", "日期选择", "日期选择器", "选择日期", "datepicker", "date", "daterange"],
  ["时间选择", "时间选择器", "timepicker"],
  ["文件", "附件", "file", "attachment"],
  ["上传", "文件上传", "upload", "uploader", "dropzone", "fileupload"],
  ["登录", "登入", "登陆", "认证", "login", "signin", "auth"],
  ["注册", "register", "signup"],
  ["密码", "忘记密码", "重置密码", "password"],
  ["状态", "status", "state"],
  ["徽章", "角标", "badge"],
  ["状态徽章", "状态标签", "statusbadge"],
  ["标签", "tag", "tags", "chip"],
  ["图表", "趋势", "统计", "chart", "trend", "graph", "metric"],
  ["指标", "统计卡", "kpi", "metric", "statistic", "statcard"],
  ["弹窗", "弹框", "对话框", "模态框", "modal", "dialog", "popup"],
  ["抽屉", "侧滑面板", "drawer", "sheet"],
  ["面包屑", "breadcrumb"],
  ["开关", "switch", "toggle"],
  ["标签页", "选项卡", "页签", "tabs", "tabbar"],
  ["分页", "pagination", "pager"],
  ["步骤", "分步", "两步", "三步", "四步", "多步", "步骤条", "stepper", "step"],
  ["通知", "消息", "notification", "message"],
  ["轻提示", "toast"],
  ["气泡提示", "文字提示", "tooltip"],
  ["权限", "角色", "role", "permission"],
  ["团队", "team"],
  ["布局", "框架", "侧栏", "shell", "导航", "layout", "sidebar", "navigation", "menu"],
  ["菜单", "menu"],
  ["按钮", "button"],
  ["输入框", "输入", "文本框", "input", "textinput", "textfield", "field"],
  ["多行输入", "文本域", "textarea"],
  ["下拉", "下拉框", "选择", "选择器", "select", "dropdown", "combobox"],
  ["单选", "单选框", "radio"],
  ["滑块", "slider"],
  ["头像", "avatar"],
  ["进度条", "进度", "progress"],
  ["空状态", "emptystate", "empty"],
  ["卡片", "card"],
  ["时间线", "时间轴", "timeline"],
  ["工具栏", "toolbar"],
  ["工作流", "编排", "workflow", "flow", "automation"],
  ["自动化", "automation"],
  ["运营", "经营", "operations"],
  ["运行", "运行时", "runtime", "run"],
  ["监控", "监测", "monitor", "monitoring"],
  ["个人资料", "profile"],
  ["颜色", "主色", "色彩", "color", "accent", "token"],
];

// Loosely related concepts: they still match, but at a much lower weight than real synonyms.
const relatedPairs = [
  ["财务", "发票"], ["财务", "支付"], ["财务", "交易"], ["财务", "钱包"],
  ["新增", "表单"], ["编辑", "表单"],
  ["状态", "徽章"], ["状态徽章", "状态"], ["状态徽章", "徽章"], ["状态", "标签"],
  ["文件", "上传"], ["日期", "日历"], ["成员", "团队"], ["批量", "复选框"], ["弹窗", "抽屉"],
];

const stopWords = new Set(["页面", "一个", "需要", "我要", "我想", "帮我", "生成", "做个", "支持", "包含", "带有", "以及", "还有", "用于", "展示", "显示", "相关", "功能",
  "a", "an", "the", "and", "or", "with", "for", "of", "to", "in", "on", "page", "pages"]);

const isChinese = value => /[一-龥]/.test(value);

// Light English plural folding: customers→customer, categories→category, boxes→box; keeps status/analysis.
export function stem(word) {
  if (word.length < 4 || !/^[a-z]+$/.test(word)) return word;
  if (word.endsWith("ies") && word.length > 4) return word.slice(0, -3) + "y";
  if (/(sses|xes|ches|shes)$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("s") && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

const synonyms = new Map();
for (const group of synonymGroups) for (const word of group) synonyms.set(word, [...new Set([...(synonyms.get(word) ?? []), ...group])]);
const related = new Map();
for (const [left, right] of relatedPairs) {
  for (const [from, to] of [[left, right], [right, left]]) {
    const targets = synonyms.get(to) ?? [to];
    for (const word of synonyms.get(from) ?? [from]) related.set(word, [...new Set([...(related.get(word) ?? []), ...targets])]);
  }
}
const entityOf = new Map(Object.entries(entityGroups).flatMap(([id, words]) => words.map(word => [word, id])));
const intentOf = new Map(Object.entries(intentGroups).flatMap(([id, words]) => words.map(word => [word, id])));
const dictionary = [...new Set([...synonyms.keys(), ...stopWords])].filter(isChinese).sort((left, right) => right.length - left.length);

export const normalize = value => String(value ?? "").toLocaleLowerCase().replace(/[\s_\-/.()（）]+/g, "");

// Longest-match segmentation of continuous Chinese; unknown runs of 2+ chars are kept, stop words and single chars dropped.
function splitChinese(token) {
  const parts = [];
  let chunk = "";
  const flush = () => { if (chunk.length > 1 && !stopWords.has(chunk)) parts.push(chunk); chunk = ""; };
  for (let index = 0; index < token.length;) {
    const word = dictionary.find(entry => token.startsWith(entry, index));
    if (!word) { chunk += token[index]; index += 1; continue; }
    flush();
    if (!stopWords.has(word)) parts.push(word);
    index += word.length;
  }
  flush();
  return parts;
}

function tokenize(query) {
  const raw = String(query ?? "").toLocaleLowerCase().split(/[\s,，、。;；:：|/?？!！"'“”]+/).filter(Boolean);
  const tokens = raw.flatMap(token => token.match(/[一-龥]+|[^一-龥]+/g) ?? []).flatMap(token => {
    if (!isChinese(token)) return [token];
    return token.length > 2 && !synonyms.has(token) ? splitChinese(token) : [token];
  });
  const kept = tokens.filter(token => !stopWords.has(token) && (isChinese(token) || token.length > 1 || /\d/.test(token)));
  return [...new Set(kept.length ? kept : tokens)];
}

export function queryTerms(query) {
  return tokenize(query).map(token => {
    const base = stem(token);
    const strong = synonyms.get(token) ?? synonyms.get(base) ?? [];
    const loose = related.get(token) ?? related.get(base) ?? [];
    const weightOf = new Map();
    const add = (word, weight) => { const variant = normalize(word); if (variant && !(weightOf.get(variant) >= weight)) weightOf.set(variant, weight); };
    add(token, 1);
    add(base, 1);
    for (const word of strong) add(word, 0.7);
    for (const word of loose) add(word, 0.4);
    const variants = [...weightOf.keys()];
    const own = [token, base, ...strong];
    return {
      token,
      variants,
      weights: variants.map(variant => weightOf.get(variant)),
      // Short ASCII words (ai, kpi, tag, form, file…) only match whole words, never substrings like "detail" or "profile".
      short: variants.map(variant => /^[a-z0-9]{1,4}$/.test(variant)),
      intents: [...new Set(own.map(word => intentOf.get(word)).filter(Boolean))],
      entities: [...new Set(own.map(word => entityOf.get(word)).filter(Boolean))],
    };
  });
}

const fieldWeights = [["name", 1], ["title", 0.8], ["label", 0.8], ["category", 0.6], ["family", 0.7], ["description", 0.3], ["body", 0.08]];

const splitWords = value => String(value ?? "").replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").toLocaleLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const wordCache = new WeakMap();

// Whole-word sets per field, built once from the raw item so short keywords can be matched as words.
function entryWords(entry) {
  let words = wordCache.get(entry);
  if (words) return words;
  const item = entry.item ?? {};
  const raw = {
    name: entry.type === "components" ? item.name : item.slug ?? item.name,
    title: item.title ?? item.name,
    label: item.label,
    category: item.category,
    family: item.family,
    description: entry.type === "screens" ? [...(item.blocks ?? []), ...(item.components ?? [])].join(" ") : item.description ?? String(item.signature ?? "").slice(0, 200),
  };
  words = {};
  for (const [field, value] of Object.entries(raw)) {
    const list = splitWords(value);
    words[field] = new Set([...list, ...list.map(stem)]);
  }
  wordCache.set(entry, words);
  return words;
}

// Best field match per term, plus a smaller share of the runner-up so items matching in several fields rank higher.
function termScore(entry, term) {
  const fields = entry.fields;
  let words;
  const perField = fieldWeights.map(([field, weight]) => {
    const value = fields[field];
    if (!value) return 0;
    let best = 0;
    for (let index = 0; index < term.variants.length; index += 1) {
      const variant = term.variants[index];
      let score;
      if (value === variant) score = 100;
      else if (term.short[index]) { words ??= entryWords(entry); score = words[field]?.has(variant) ? 45 : 0; }
      else score = value.startsWith(variant) ? 60 : value.includes(variant) ? 35 : 0;
      if (score) best = Math.max(best, score * weight * term.weights[index]);
    }
    return best;
  }).sort((left, right) => right - left);
  return perField[0] + perField[1] * 0.3;
}

const shapeCache = new Map();

// Reads a screen slug like "ecommerce/orders/[id]/invoice" into its view (list/detail/new/edit) and entities.
function screenShape(slug) {
  let shape = shapeCache.get(slug);
  if (shape) return shape;
  const parts = String(slug ?? "").split("/").filter(Boolean);
  const dynamic = part => part.startsWith("[");
  const last = parts.at(-1) ?? "";
  const nested = parts.length > 2 && !dynamic(last) && dynamic(parts.at(-2));
  const view = last === "new" ? "new" : last === "edit" ? "edit" : dynamic(last) || nested ? "detail" : "list";
  const entityAt = part => entityOf.get(stem(part.replace(/-/g, "")));
  const resources = parts.slice(1).filter((part, index, list) => !dynamic(part) && part !== "new" && part !== "edit" && !(nested && index === list.length - 1));
  shape = { view, entity: resources.length ? entityAt(resources.at(-1)) : undefined, extra: nested ? entityAt(last) : undefined };
  shapeCache.set(slug, shape);
  return shape;
}

const fits = (view, intent) => intent === view || (intent === "form" && (view === "new" || view === "edit"));

function screenFit(shape, intents, entities) {
  if (!shape.entity) return 0;
  let score = 0;
  if (intents.size) score += [...intents].some(intent => fits(shape.view, intent)) ? 30 : -20;
  if (entities.size) score += entities.has(shape.entity) ? 30 : shape.extra && entities.has(shape.extra) ? 10 : -25;
  return score;
}

function distance(left, right) {
  const row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= right.length; j += 1) {
      const current = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (left[i - 1] === right[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[right.length];
}

export function closest(entries, query, limit = 3) {
  const target = normalize(query);
  if (!/[a-z0-9一-龥]/.test(target)) return [];
  const allowed = Math.max(2, Math.floor(target.length / 4));
  return entries
    .map(entry => {
      const name = entry.fields.name ?? "";
      return { entry, gap: Math.abs(name.length - target.length) > allowed ? Infinity : distance(name, target) };
    })
    .filter(item => item.gap <= allowed)
    .sort((left, right) => left.gap - right.gap || left.entry.fields.name.length - right.entry.fields.name.length)
    .slice(0, limit)
    .map(item => item.entry);
}

export function rank(entries, query) {
  const terms = queryTerms(query);
  if (!terms.length) return [];
  const exact = normalize(query);
  const exactKeys = new Set([exact, exact.replace(/(页面|页)$/, ""), stem(exact)].filter(Boolean));
  const intents = new Set(terms.flatMap(term => term.intents));
  const entities = new Set(terms.flatMap(term => term.entities));
  // "profile settings" describes a settings page, not an arbitrary dynamic detail route.
  if (terms.some(term => term.variants.includes("settings"))) intents.delete("detail");
  const intentOnly = terms.every(term => term.intents.length);
  const scored = entries.map(entry => {
    const shape = entry.type === "screens" ? screenShape(entry.item?.slug) : null;
    const scores = terms.map(term => {
      const score = termScore(entry, term);
      // A screen whose route already expresses the asked view (e.g. "详情" → /[id]) counts as a match.
      return shape?.entity && (intentOnly || entities.has(shape.entity) || entities.has(shape.extra)) && term.intents.some(intent => intents.has(intent) && fits(shape.view, intent)) ? Math.max(score, 40) : score;
    });
    const matched = scores.filter(Boolean).length;
    let score = scores.reduce((sum, value) => sum + value, 0) + matched * 20 + (entry.boost ?? 0);
    if (matched) {
      // Full name / slug / title typed exactly wins over partial matches.
      if (exactKeys.has(entry.fields.name)) score += 300;
      else if (exactKeys.has(entry.fields.title)) score += 150;
      if (shape) score += screenFit(shape, intents, entities);
      if (entry.type === "blocks" && entities.size) {
        const resource = entityOf.get(stem(entry.item.slug.split("-")[0]));
        if (resource) score += entities.has(resource) ? 35 : -25;
      }
    }
    return { entry, matched, score };
  }).filter(item => item.matched > 0);
  return scored.sort((left, right) => right.score - left.score || left.entry.fields.name.localeCompare(right.entry.fields.name)).map(item => ({ ...item.entry, score: Math.round(item.score), matchedAll: item.matched === terms.length }));
}
