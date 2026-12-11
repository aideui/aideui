<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/images/readme/logo-dark.svg">
    <img alt="AideUI" src="./public/images/readme/logo.svg" width="64" height="64">
  </picture>
</p>

<h1 align="center">AideUI</h1>

<p align="center">面向中文企业后台和 SaaS 的 React 组件库：组件、页面组件、模板，以及给编码助手的接入。</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@aideui/core"><img alt="npm @aideui/core" src="https://img.shields.io/npm/v/@aideui/core?label=npm&color=3553FF"></a>
  <a href="./LICENSE"><img alt="MIT License" src="https://img.shields.io/github/license/aideui/aideui?color=000A19"></a>
</p>

<p align="center">
  <a href="https://aideui.com">官网</a>
  ·
  <a href="https://aideui.com/docs">文档</a>
  ·
  <a href="https://aideui.com/components">组件</a>
  ·
  <a href="https://aideui.com/blocks">页面组件</a>
  ·
  <a href="https://aideui.com/templates">模板</a>
</p>

<p align="center">
  <img alt="AideUI 首页：标题“为人和AI，构建出色界面”，下方是可按 AI 操作、组件、数据概览、财务、智能体、看板切换的演示区" src="./public/images/readme/hero.png" width="1200">
</p>

### 仓库镜像

| 平台 | 仓库 |
| --- | --- |
| GitHub（权威） | https://github.com/aideui/aideui |
| Gitee | https://gitee.com/aideui/aideui |
| AtomGit | https://atomgit.com/bitlink/forge |

官方开发与 Issue / Release 以 GitHub 为准；Gitee、AtomGit 为国内镜像。

人和 AI 按同一套规则做后台：设计 token、React 组件、`AppLayout`、70 个页面组件、业务模板，以及给 Claude Code、Codex、Cursor 用的 Skill 和 MCP 服务器。

## 为什么用 AideUI

- **整页有现成源码。** 70 个页面组件覆盖看板首屏、数据列表、详情、表单、设置、认证和智能体产品页，用 shadcn 命令一行装进项目；订单、商品、客户、项目等多页模板可以直接改。
- **视觉规范在组件里。** Button、Form、DataTable、Calendar、Chart、Card、Toolbar、Dialog 等走 `@aideui/core`。颜色、字体、圆角、边框和密度不用每页重写。
- **后台壳已经装好。** `AppLayout` 带 sidebar、topbar、profile、notification、language switcher、team switcher 和 page header。
- **编码助手按同一套规则写，还能自查。** Skill 和只读 MCP 服务器提供组件参数、页面组件和模板；写完用 `check_code` 或 `forge-check` 按审计清单检查。

## 快速开始

需要 React 19、Next.js 15 或以上、Tailwind v4，以及项目自行安装的 `@solar-icons/react` ^2.3.2。当前版本见上方 npm 徽章。

### 新项目

从 [AideUI Starter](https://github.com/aideui/starter) 开始。里面有登录、后台壳和加模块的流程。

```bash
git clone https://github.com/aideui/starter.git
cd starter
pnpm install
pnpm dev
```

### 已有项目

```bash
pnpm add @aideui/core
pnpm add -D tailwindcss @tailwindcss/postcss
```

在入口 CSS 里引入样式。`@source` 只保留和文件位置匹配的那一行，否则 Tailwind v4 扫不到组件里的 class。

```css
@import "tailwindcss";
@import "@aideui/core/styles.css";

/* app/globals.css */
@source "../node_modules/@aideui/core/dist";

/* src/app/globals.css */
@source "../../node_modules/@aideui/core/dist";
```

```tsx
import { AppLayout, Button, DataTable, SurfaceCard } from "@aideui/core";
```

更细的安装说明见[文档站的快速开始](https://aideui.com/docs/quick-start)。

### 页面组件

页面组件是复制进项目的源码，不在 core 包里。在[页面组件目录](https://aideui.com/blocks)挑一个，用 shadcn 安装：

```bash
npx shadcn@latest add https://aideui.com/r/kanban-board.json
```

也可以在项目的 `components.json` 里登记命名空间，之后按名字安装：

```json
{ "registries": { "@forge": "https://aideui.com/r/{name}.json" } }
```

## 生态

| | 做什么 | 从哪里开始 |
| --- | --- | --- |
| `@aideui/core` | 组件、设计 token、`AppLayout` | `pnpm add @aideui/core` |
| `@aideui/agent` | 嵌进应用的 AI 助手：回答问题、调用接口、用 AideUI 组件回答、操作页面 | [agent/README.md](agent/README.md) |
| [AideUI Starter](https://github.com/aideui/starter) | 后台脚手架：登录、样板模块、加页面 | `git clone` 后 `pnpm dev` |
| [页面组件](https://aideui.com/blocks) | 70 个可复制的整页源码 | `npx shadcn@latest add https://aideui.com/r/<name>.json` |
| [AideUI Skill](https://aideui.com/docs/ui-for-agents) 与 [MCP](https://aideui.com/docs/mcp) | 让 Codex、Claude Code、Cursor 按组件和 token 写页面 | `curl -fsSL https://aideui.com/setup.sh \| bash` |
| [AideUI Design Extension](https://github.com/aideui/design-extension) | 让本机的 AI 编程助手用你的 Chrome：点选、放置组件改界面，读登录后的页面、截图、看报错 | 独立仓库的 README |

AideUI Design Extension 是 Chrome 插件加本机桥接。它不替代组件库，也不替代 Starter。Starter 负责把后台跑起来，Design Extension 负责改已经跑起来的页面：点中要改的位置，侧边栏里由你本机的 AI 编程助手（Claude Code、Codex 等）带着真实 selector 改文案、样式和交互，或把 AideUI 组件写入源码；也可以从组件盘拖到锚点旁，确认后再写入。改完让同一个助手在你的 Chrome 里截图、看控制台报错来验收。页面内容留在本机，不经过云端。安装方式是启动本机桥接，在 Chrome 里加载 `extension/`。

相关示例：[forge-agent](https://github.com/forge-ui/forge-agent)，一个基于 AideUI 的 AI Agent 产品壳。

## 组件与模板

<table>
  <tr>
    <td width="50%" align="center">
      <a href="https://aideui.com/templates/ecommerce/products"><img alt="电商后台的商品列表" src="./public/images/readme/ecommerce.png"></a><br>
      <a href="https://aideui.com/templates/ecommerce/products">电商后台</a>
    </td>
    <td width="50%" align="center">
      <a href="https://aideui.com/templates/dashboards/ecommerce-1"><img alt="电商仪表盘，含收入、订单和地图" src="./public/images/readme/dashboard.png"></a><br>
      <a href="https://aideui.com/templates/dashboards/ecommerce-1">仪表盘</a>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="https://aideui.com/cases/button-link"><img alt="组件页：按钮的效果与案例，可以直接操作" src="./public/images/readme/components.png"></a><br>
      <a href="https://aideui.com/cases/button-link">组件</a>
    </td>
    <td width="50%" align="center">
      <a href="https://aideui.com/templates/agent"><img alt="智能体对话页，含思考过程、流式回答和输入栏" src="./public/images/readme/agent.png"></a><br>
      <a href="https://aideui.com/templates/agent">智能体</a>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <a href="https://aideui.com/blocks"><img alt="页面组件目录：按看板首屏、AI 与智能体、数据列表等分类的 70 个页面组件" src="./public/images/readme/blocks.png" width="1200"></a><br>
      <a href="https://aideui.com/blocks">页面组件</a>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <a href="https://aideui.com/templates/finance-template/wealth"><img alt="暗色主题的财务后台，含资产、支出和交易" src="./public/images/readme/dark.png" width="1200"></a><br>
      <a href="https://aideui.com/templates/finance-template/wealth">暗色主题 · 财务后台</a>
    </td>
  </tr>
</table>

更多整页示例在[模板目录](https://aideui.com/templates)：项目管理、客户关系、仪表盘外壳，以及 10 个已填数据的控制台。

## 给 AI 编码助手

一条命令装好 AideUI Skill 和只读 MCP 服务器，自动识别本机的 Claude Code、Cursor、Codex：

```bash
curl -fsSL https://aideui.com/setup.sh | bash

# 只装到当前项目，并放好 DESIGN.md
curl -fsSL https://aideui.com/setup.sh | bash -s -- --scope project --design

# 检查是否装好
curl -fsSL https://aideui.com/setup.sh | bash -s -- --check
```

| | 用途 |
| --- | --- |
| [MCP 服务器](https://aideui.com/docs/mcp) `https://aideui.com/api/mcp` | `recommend` 按一句需求给出模板、页面组件和组件；`search`、`get_component`、`get_block`、`get_tokens` 查细节；`check_code` 检查代码 |
| [页面检查](https://aideui.com/docs/check) | `curl -fsSL https://aideui.com/aideui-check.mjs -o aideui-check.mjs && node aideui-check.mjs src`，按审计清单报行号和改法，可放进 CI |
| [DESIGN.md](https://aideui.com/DESIGN.md) | 视觉规则，遵循 google-labs-code/design.md 格式 |
| [llms.txt](https://aideui.com/llms.txt) | 文档索引；每个文档、组件、页面组件页面在地址后加 `.md` 就是 Markdown |
| [AGENTS.md](https://aideui.com/docs/agents-md) | 不装插件时放在项目根目录的使用规则 |

仓库内给 AI 读的清单：[`docs/for-agents/README.md`](./docs/for-agents/README.md)（入口）、[`components.md`](./docs/for-agents/components.md)（组件用途）、[`inventory.json`](./docs/for-agents/inventory.json)（全量导出）。

官网域名暂时不可用时，从 GitHub 获取同一份脚本：

```bash
curl -fsSL https://raw.githubusercontent.com/aideui/aideui/main/public/setup.sh | AIDEUI_SITE=https://raw.githubusercontent.com/aideui/aideui/main/public bash -s -- --mode skill
```

<details>
<summary>新项目提示词，复制给 Codex</summary>

```text
请用 AideUI 生态创建一个新的后台原型项目。

AideUI 仓库地址：https://github.com/aideui/aideui
AideUI Starter 地址：https://github.com/aideui/starter
AideUI Design Extension 地址：https://github.com/aideui/design-extension

请先确认本地已经安装或可读取 AideUI Skill。
然后 clone AideUI Starter 并初始化环境。
请确认项目已经安装 @aideui/core；如果 starter 没有带上，请执行 pnpm add @aideui/core。
同时确认入口 CSS 已引入 @aideui/core/styles.css，并且 Tailwind v4 已配置 @source 指向 @aideui/core/dist。
最后确认 pnpm dev、pnpm typecheck、pnpm build 都可用。

环境就绪后，先主动向我确认业务目标、用户角色、需要的页面/模块、核心数据对象、主要操作流程和验收标准。
我确认后，再开始设计并实现业务模块。

实现时请使用 AideUI Skill；快开走 AideUI Starter，在真实页面上改 UI 走 AideUI Design Extension：
- AideUI Skill 负责约束组件库、token、AppLayout 和基础样式。
- AideUI Starter 负责后台壳、登录、业务样板和加模块流程。
- AideUI Design Extension 负责在真实 Chrome 页面上点选、放置 AideUI 组件并改界面。

页面实现优先使用 AppLayout 和 AideUI 组件，不要手写基础 Button/Card/Table/Form/Layout 样式。
页面布局可以按业务需要设计，但基础颜色、字体、圆角、边框、密度和响应式行为必须遵循 AideUI。

完成后运行 pnpm typecheck 和 pnpm build，并给出可访问地址、页面截图和剩余问题。
```

</details>

## 本地开发

仓库要求 Node.js `>=22.13.0`，包管理器由根目录 `packageManager` 固定为 pnpm 11.1.3。

```bash
pnpm install
pnpm dev
```

常用命令：

```bash
pnpm check           # 类型、lint 和全部测试（CI 跑的就是它）
pnpm build           # 构建组件包和文档站
pnpm typecheck       # 检查组件包和站点类型
pnpm core:build      # 只构建 @aideui/core
pnpm core:typecheck  # 只检查组件包类型
pnpm lint            # ESLint
```

| 路径 | 说明 |
| --- | --- |
| `core/` | `@aideui/core` 源码 |
| `agent/` | `@aideui/agent` 源码 |
| `blocks/` | 页面组件源码，生成到 `public/r/` 供 shadcn 安装 |
| `content/guides/` | 使用指南（Markdown） |
| `docs/for-agents/` | 给 AI 的组件路由表和介绍表，先读 `README.md` |
| `src/app/docs` | 文档页 |
| `src/app/components` | 组件展示和变体 |
| `src/app/cases` | 组件的效果与案例页（组件入口默认打开这里） |
| `src/lib/mcp` | MCP 服务器；数据在构建时由 `pnpm docs:mcp` 生成 |
| `src/app/templates` | 完整后台模板和业务页 |
| `skills/aideui-skill` | 可安装的 AideUI Skill，给 Codex、Claude Code 和 Cursor 用 |
| `public/` | 图片、llms.txt、DESIGN.md、`setup.sh`、`aideui-check.mjs` 和 registry |

## License

源码使用 [MIT License](./LICENSE)。图标使用 Solar Icons：React 实现为 MIT，480 Design 的图形为 CC BY 4.0。完整声明见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。

