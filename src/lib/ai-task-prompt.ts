import rawData from "@/lib/mcp/data.json";

// Builds the per-page "复制提示词" task brief. Every fact comes from data.json (scripts/generate-mcp-data.mjs),
// which is regenerated from core, the block registry and the docs pages on dev, build and typecheck.

const SITE = "https://aideui.com";

type Prop = { name: string; optional: boolean; type: string; description: string };
type Component = { name: string; label?: string; source: string; props: Prop[]; defaults: Record<string, string> };
type Family = { slug: string; label: string; components: string[]; examples: { component: string; code: string }[] };
type BlockProp = { name: string; required: boolean; type: string };
type Block = {
  slug: string;
  title: string;
  category: string;
  description: string;
  install: string;
  registry: { dependencies?: string[]; files: { target: string }[]; meta: { example: string; props: { component: string; properties: BlockProp[] }[]; core: { components: string[] } } };
};
const data = rawData as unknown as { coreVersion: string; corePeers: Record<string, string>; components: Component[]; families: Family[]; blocks: Block[] };

const fence = (language: string, code: string) => "```" + language + "\n" + code.trimEnd() + "\n```";
const shortType = (type: string) => {
  const flat = type.replace(/\s*\|\s*undefined$/, "").replace(/\s+/g, " ").trim();
  return flat.length > 80 ? flat.slice(0, 77) + "…" : flat;
};
const peers = () => Object.entries(data.corePeers).map(([name, range]) => `${name} ${range}`).join("、");
const coreInstall = () => `pnpm add @aideui/core@${data.coreVersion} @solar-icons/react@${data.corePeers["@solar-icons/react"]}`;

function header(title: string, url: string, lines: string[]) {
  return [`# 任务：${title}`, "", `页面：${url}（同地址加 .md 是 Markdown 版）`, ...lines].join("\n");
}

function inspectStep(extra: string[] = []) {
  return [
    "## 1. 改动前先检查项目",
    "- 框架与版本：读 package.json，记下 next、react、react-dom、tailwindcss 的实际版本。",
    "- 包管理器：看锁文件（pnpm-lock.yaml / package-lock.json / yarn.lock / bun.lock），下面的 pnpm 命令换成项目在用的那个。",
    "- Tailwind 入口：找到引入 tailwindcss 的全局 CSS（常见 app/globals.css 或 src/app/globals.css）。",
    "- 路径别名：读 tsconfig.json 的 compilerOptions.paths。",
    "- 已有依赖：@aideui/core、@solar-icons/react 是否已装、版本多少。已有的配置和样式复用，不覆盖。",
    ...extra,
  ].join("\n");
}

function compatibilityStep(extra: string[] = []) {
  return [
    "## 2. 兼容性门槛",
    `@aideui/core ${data.coreVersion} 的 peer 要求：${peers()}。`,
    "- 任何一项不满足（例如 Next 14、React 18、Tailwind v3）：停下，说明现状和差距，等我决定。不要静默升级大版本，也不要换别的组件库凑合。",
    "- 项目还没装 Tailwind：按 README「已有项目」一节装 tailwindcss 和 @tailwindcss/postcss，动手前先告诉我。",
    ...extra,
  ].join("\n");
}

function coreSetup() {
  return [
    "已装且版本满足就跳过对应步骤。",
    fence("bash", coreInstall()),
    "在全局 CSS 顶部加入（已有 `@import \"tailwindcss\"` 就不要重复）：",
    fence("css", '@import "tailwindcss";\n@import "@aideui/core/styles.css";\n@source "../node_modules/@aideui/core/dist";'),
    "`@source` 要和 CSS 文件位置对应：app/globals.css 用 `../node_modules/...`，src/app/globals.css 用 `../../node_modules/...`。写错了组件会没有样式。",
  ].join("\n\n");
}

function sharedTail(checkTarget: string, unverified: string[]) {
  return [
    ["## 6. 这里没写、需要你自己核实的", ...unverified.map((line) => "- " + line)].join("\n"),
    [
      "## 7. 规则",
      "- 最小改动：只改完成任务需要的文件，不重排、不顺手重构、不改无关配置。",
      "- 组件从 @aideui/core 引入，图标从 @aideui/core/icons 引入；颜色、字号、间距走 AideUI token，不写死 hex，不手写已有的基础组件。",
      "- API 拿不准就查文档或源码，查不到就问我，不要猜。",
      "- 第 8 步没跑完、没通过，不能说「完成」或「成功」。",
    ].join("\n"),
    [
      "## 8. 验证",
      "1. 项目自己的检查：按 package.json scripts 跑 typecheck、lint、build（例如 `pnpm typecheck`、`pnpm lint`、`pnpm build`）；哪个脚本不存在就在汇报里写明。",
      `2. AideUI 规范检查：下载到临时目录运行，不要提交进仓库：`,
      fence("bash", `curl -fsSL ${SITE}/aideui-check.mjs -o /tmp/aideui-check.mjs\nnode /tmp/aideui-check.mjs ${checkTarget}`),
      "   装了 AideUI MCP 的话，也可以对改动的文件调用 check_code。",
      "3. 启动开发服务器，打开用到的页面，确认组件有样式、没有控制台报错。",
    ].join("\n"),
    [
      "## 9. 可选：给编码助手装 AideUI Skill 和 MCP",
      fence("bash", `curl -fsSL ${SITE}/setup.sh | bash`),
      `装好后写页面前用 MCP 的 recommend 找最接近的模板和组件，写完用 check_code 检查（只读 MCP：${SITE}/api/mcp）。`,
    ].join("\n\n"),
    [
      "## 10. 汇报",
      "- 改了哪些文件（路径）",
      "- 装了哪些依赖（包名@版本），哪些本来就有",
      "- 跑了哪些命令，各自结果",
      "- 哪些没验证、为什么",
    ].join("\n"),
  ].join("\n\n");
}

function propLines(component: Component, example: string) {
  const used = new Set([...example.matchAll(/\b(\w+)=/g)].map((match) => match[1]));
  const picked = component.props.filter((prop) => !prop.optional || used.has(prop.name) || prop.name in component.defaults).slice(0, 10);
  const lines = picked.map((prop) => {
    const fallback = component.defaults[prop.name];
    return `- \`${prop.name}${prop.optional ? "?" : ""}\`: \`${shortType(prop.type)}\`${fallback ? `，默认 \`${fallback}\`` : ""}${prop.description ? `。${prop.description}` : ""}`;
  });
  const rest = component.props.length - picked.length;
  if (rest > 0) lines.push(`- 另有 ${rest} 个可选 props 未列出（含继承的原生属性）。`);
  return lines.join("\n");
}

const SOLAR_ICON = /^[A-Z]\w*(?:Linear|Bold|BoldDuotone|LineDuotone|Broken|Outline)$/;

function familyPrompt(section: "components" | "cases", family: Family) {
  const url = `${SITE}/${section}/${family.slug}`;
  const members = family.components.map((name) => data.components.find((item) => item.name === name)).filter((item): item is Component => Boolean(item));
  const main = members.slice(0, 4);
  const primary = main[0];
  const short = family.examples.filter((item) => item.code.split("\n").length <= 14);
  const primaryExample = short.find((item) => item.component === primary.name);
  const examples = [primaryExample, short.find((item) => item !== primaryExample && main.some((member) => member.name === item.component))].filter((item): item is Family["examples"][number] => Boolean(item)).slice(0, 2);
  const tags = [...new Set(examples.flatMap((item) => [...item.code.matchAll(/<([A-Z]\w*)/g)].map((match) => match[1])))];
  const imports = [...new Set([...main.map((item) => item.name), ...tags.filter((name) => members.some((item) => item.name === name) || data.components.some((item) => item.name === name))])];
  const icons = tags.filter((name) => SOLAR_ICON.test(name) && !imports.includes(name));
  const usage = [
    "## 4. 用法",
    fence("tsx", `import { ${imports.join(", ")} } from "@aideui/core";` + (icons.length ? `\nimport { ${icons.join(", ")} } from "@aideui/core/icons";` : "")),
    primaryExample ? "" : `这一页没有 ${primary.name} 的短示例，写法看 ${url} 或 MCP get_component（detail="full"）。`,
    examples.length ? "最小示例（摘自文档页，示例里的变量换成你的数据）：\n\n" + examples.map((item) => fence("tsx", item.code)).join("\n\n") : "",
    members.length > main.length ? `同一族的其他导出：${members.slice(main.length).map((item) => item.name).join("、")}。` : "",
  ].filter(Boolean).join("\n\n");
  return [
    header(`在当前项目接入 AideUI「${family.label}」`, url, [`包：@aideui/core ${data.coreVersion}｜主组件：${main.map((item) => item.name).join("、")}`]),
    inspectStep(),
    compatibilityStep(),
    "## 3. 安装\n\n" + coreSetup(),
    usage,
    `## 5. ${primary.name} 的 props（类型来自源码）\n\n${propLines(primary, primaryExample?.code ?? "")}`,
    sharedTail("<改过的目录，如 src>", [
      `默认值和运行行为以源码为准：${primary.source}，或 MCP get_component（detail="full"）。`,
      `${main.slice(1).map((item) => item.name).join("、") || "同族其他组件"} 的 props 这里没列，用 get_component 或页面的 API 表查。`,
      "受控/非受控、键盘与无障碍、深色模式、Server/Client Component 边界：读页面和源码确认，不要假设。",
    ]),
  ].join("\n\n") + "\n";
}

function blockPrompt(block: Block) {
  const url = `${SITE}/blocks/${block.slug}`;
  const target = block.registry.files.map((file) => file.target.replace(/^@components\//, "")).join("、");
  const props = block.registry.meta.props[0];
  const propText = props
    ? props.properties.slice(0, 10).map((prop) => `- \`${prop.name}${prop.required ? "" : "?"}\`: \`${shortType(prop.type)}\``).join("\n") + (props.properties.length > 10 ? `\n- 另有 ${props.properties.length - 10} 个未列出。` : "")
    : "- 这个页面组件没有导出 props。";
  return [
    header(`在当前项目安装 AideUI 页面组件「${block.title}」（${block.slug}）`, url, [
      `分类：${block.category}｜${block.description}`,
      "页面组件是复制进项目的源码，不在 npm 包里；装好后可以直接改。",
    ]),
    inspectStep([
      "- shadcn 配置：根目录有没有 components.json，aliases.components 指向哪里。",
      `- 目标文件：components 别名下的 ${target} 是否已存在。`,
    ]),
    compatibilityStep([
      "- 没有 components.json 时，`shadcn add` 会先跑 shadcn init 并改全局 CSS 和配置。跑之前告诉我它会改哪些文件。",
    ]),
    [
      "## 3. 安装",
      `先接好 @aideui/core（这个页面组件依赖 ${(block.registry.dependencies ?? []).join("、") || "@aideui/core"}）。`,
      coreSetup(),
      "再安装页面组件：",
      fence("bash", block.install),
      `源码会写到 components 别名下的 ${target}。shadcn 提示要覆盖已有文件时，先停下问我。`,
      `跑过 shadcn init 的项目，init 写入的 \`--font-sans: var(--font-sans)\` 会让整站变成衬线字，按 ${SITE}/docs/quick-start#shadcn 修正。`,
    ].join("\n\n"),
    "## 4. 用法\n\n" + fence("tsx", block.registry.meta.example) + "\n\n导入路径按项目的 components 别名调整。",
    `## 5. ${props?.component ?? block.slug} 的 props（来自 registry）\n\n${propText}`,
    sharedTail("<改过的目录，如 src 和 components>", [
      `它内部用到的 core 组件：${block.registry.meta.core.components.join("、")}。行为和默认值以安装下来的源码为准。`,
      "示例数据是演示用的：接真实数据时字段、空状态、加载和错误状态要你自己补，并说明是怎么接的。",
      `${url} 的预览是在 AideUI 站点壳里渲染的；放进你的页面后，外层布局和间距要在页面上核对。`,
    ]),
  ].join("\n\n") + "\n";
}

function generalPrompt(url: string) {
  return [
    header("在当前项目用 AideUI（@aideui/core）实现界面", url, [`包：@aideui/core ${data.coreVersion}。先读这一页，再读 ${SITE}/llms.txt，确定要用哪些组件或页面组件。`]),
    inspectStep(),
    compatibilityStep(),
    "## 3. 安装\n\n" + coreSetup() + `\n\n需要整页区块时，去 ${SITE}/blocks 找对应页面组件，用它页面上的 \`npx shadcn@latest add\` 命令安装。`,
    [
      "## 4. 用法",
      fence("tsx", 'import { Button } from "@aideui/core";\n\nexport default function Page() {\n  return <Button>开始使用</Button>;\n}'),
      `具体组件的写法看对应的组件页（${SITE}/components）；每个组件页的「复制提示词」会给出该组件的导入、示例和 props。`,
    ].join("\n\n"),
    "## 5. Props\n\n- 这一页没有绑定具体组件。用到哪个组件，就用 MCP 的 get_component 或组件页的 API 表查它的 props，不要凭印象写。",
    sharedTail("<改过的目录，如 src>", [
      "组件选型：优先用最接近的模板和页面组件，再落到单个组件；找不到合适的就标记 AIDEUI-GAP 并问我，不要自己造一个基础组件。",
      "默认值、受控/非受控、深色模式和 Server/Client Component 边界：以文档页和源码为准。",
    ]),
  ].join("\n\n") + "\n";
}

const SAFE_PATH = /^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/;

/** Returns the task brief for a site path such as "components/button-link", or null for a malformed path. */
export function taskPromptFor(path: string) {
  const clean = path.replace(/^\/+|\/+$/g, "");
  if (clean && !SAFE_PATH.test(clean)) return null;
  const [section, slug, ...rest] = clean.split("/");
  if (!rest.length && slug) {
    if (section === "blocks") {
      const block = data.blocks.find((item) => item.slug === slug);
      if (block) return blockPrompt(block);
    }
    if (section === "components" || section === "cases") {
      const family = data.families.find((item) => item.slug === slug);
      if (family?.components.some((name) => data.components.some((item) => item.name === name))) return familyPrompt(section, family);
    }
  }
  return generalPrompt(`${SITE}/${clean}`.replace(/\/$/, ""));
}
