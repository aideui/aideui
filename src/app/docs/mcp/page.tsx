import Link from "next/link";
import { DocArticle, DocHeader, DocSection } from "../_shared";
import { toolNames } from "@/lib/mcp/server.mjs";
import { CodeBlock } from "../ui-for-agents/_code-block";


const sections = [
  { id: "connect", title: "连接客户端" },
  { id: "tools", title: "工具与示例提问" },
  { id: "boundary", title: "数据与边界" },
];

export default function McpPage() {
  return (
    <DocArticle toc={sections}>
      <DocHeader title="让 AI 通过 MCP 使用 AideUI" description="公开、只读、无鉴权的 Streamable HTTP 服务；不保存会话，不修改项目。" />
      <DocSection {...sections[0]}>
        <p>一条命令装好 Skill 和 MCP（自动识别本机的 Claude Code、Cursor、Codex）：</p>
        <CodeBlock lang="bash" code={`curl -fsSL https://aideui.com/setup.sh | bash
# 只装到当前项目，并加上 DESIGN.md
curl -fsSL https://aideui.com/setup.sh | bash -s -- --scope project --design
# 检查是否装好
curl -fsSL https://aideui.com/setup.sh | bash -s -- --check`} />
        <p>也可以按客户端手动配置：</p>
        <h3 className="font-semibold text-fg-black">Claude Code</h3>
        <CodeBlock lang="bash" code="claude mcp add --transport http aideui https://aideui.com/api/mcp" />
        <h3 className="font-semibold text-fg-black">Codex：~/.codex/config.toml</h3>
        <CodeBlock lang="toml" code={`[mcp_servers.aideui]
url = "https://aideui.com/api/mcp"`} />
        <h3 className="font-semibold text-fg-black">Cursor：.cursor/mcp.json</h3>
        <CodeBlock lang="json" code={`{
  "mcpServers": {
    "aideui": { "url": "https://aideui.com/api/mcp" }
  }
}`} />
      </DocSection>
      <DocSection {...sections[1]}>
        <ul className="flex flex-wrap gap-2">{toolNames.map(name => <li key={name}><code className="rounded bg-fg-grey-100 px-1.5 py-0.5 font-mono text-[13px] text-fg-black">{name}</code></li>)}</ul>
        <p>写新页面时先调用 recommend，传一句需求（例如“订单列表，带筛选和批量导出”），它会返回页面角色、最接近的模板页面、页面组件、建议选用的组件和要先读的规范。组件的 origins 会注明推荐依据，包括模板引用、区块引用、关键词和搜索结果。再按需用 get_screen、get_block、get_component 查细节，用 get_tokens 查颜色。</p>
        <p>列表与搜索支持 page（从 1 开始）和 pageSize（1–50）；搜索 type 可选 all、components、blocks、screens、guides、rules。详情使用返回的 slug；规范使用 topic。</p>
        <p>search 按相关度排序，支持中英文、多个关键词和常见同义词（看板 / 仪表盘 / dashboard，审批 / 确认），默认不返回 TypeScript 类型；查不到时会给出拼写相近的名称。get_component、get_block、get_screen 默认返回精简结果（import、Props、默认值、安装命令、案例地址），一般只有几千字；当 omitted.propCount 大于 0 时，部分可选参数已省略。需要完整参数、源码或示例时加 detail=&quot;full&quot;。名称不区分大小写和连字符，DataTable、data-table 都能查到。每个结果都带 coreVersion。</p>
        <p>组件参数的 type 和 choices 可用于核对合法取值。比如 Button 的 variant 支持 tertiary。图标名请从 get_rules 的 icons 主题返回的 exports 中选取，按原名从 @aideui/core/icons 导入。</p>
        <p>还可读取 aideui://rules 资源，使用 aideui-page（传 need）或 aideui-dashboard（传 goal）提示。例如：“按 AideUI 规范设计运营看板，先列模板和区块，再核对状态与审计清单，不要自行增加基础组件。”</p>
      </DocSection>
      <DocSection {...sections[2]}>
        <p>唯一规范正文为 aideui-skill；MCP 是可选数据源，不能替代规范。数据由仓库生成并随函数打包；core 版本来自 core/package.json。</p>
        <p>defaults 是直接函数参数的初始化表达式，不推断运行时派生值；未提取时明确提示核对 sourceCode。examples 来自真实案例源码，可能包含项目内依赖，不能直接当成独立文件运行。</p>
        <p>get_screen 的 references 按文件列出入口、最近一层布局及模板目录内关联源码的静态引用。区块内部依赖请用 get_block 查看。静态引用可能包含条件分支，实际渲染以运行结果为准。动态路由的 previewUrl 为 null。</p>
        <p>例如，订单详情页的入口负责处理路由参数。先查 references，再将其中的 file 原样传回 get_screen，就能单独读取详情内容。</p>
        <CodeBlock lang="json" code={JSON.stringify({ slug: "ecommerce/orders/[id]", file: "src/app/templates/(dashboard)/ecommerce/orders/[id]/_content.tsx" }, null, 2)} />
        <p>安装：<code>npx skills add https://github.com/aideui/aideui --skill aideui-skill</code>。另见 <Link href="/guides/ai">AI 使用指南</Link> 与 <a href="/llms.txt">llms.txt</a>。</p>
        <p>服务仅支持 POST；GET/DELETE 返回 405。SDK 校验协议、Accept 与输入，跨源 Origin 返回 403；无 Origin 的原生 MCP 客户端可正常连接。</p>
      </DocSection>
    </DocArticle>
  );
}
