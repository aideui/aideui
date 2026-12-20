"use client";

import { useState } from "react";
import { StarsLinear, LinkLinear, FileTextLinear } from "@aideui/core/icons";
import { AgentCodeBlock, CurrencyConverter, RatingStars, RatingThumbs, ImageGrid, ProductRow, ScrollArea } from "@aideui/core";
import { DataDisplayKitExamples } from "../_admin-kit-examples";
import { PageHeading, Section, SubSection } from "../_shared";
import { ApiBlock, DocExample, ExampleGrid } from "../_doc-blocks";
import { CodeBlock, type ApiTableRow } from "../_api-table";

const CODE_IMPORT = `import { CurrencyConverter, RatingStars, ImageGrid, ProductRow, ScrollArea } from "@aideui/core";`;

const scrollLogs = Array.from({ length: 24 }, (_, index) => `09:${String(index * 2).padStart(2, "0")} 同步任务 #${1024 + index} 完成`);

const CODE_REVIEWCODE = `"use client";
import { AgentCodeBlock } from "@aideui/core";

export default function ReviewCodeDemo() {
  return <div className="flex w-full min-w-0 max-w-xl flex-col gap-4">
    <AgentCodeBlock filename="reviewer.ts" highlightLines={[8, 9]} lines={[
      'import { defineAgent } from "./agent";',
      "",
      "export const reviewer = defineAgent({",
      '  name: "代码审查",',
      '  model: "reviewer",',
      '  tools: ["readDiff", "listFiles"],',
      '  instructions: "根据变更内容检查错误、兼容性和测试覆盖情况，写入仓库前必须请求确认。",',
      '  approval: { required: true, timeout: "2h" },',
      "  maxSteps: 24,",
      "});",
    ]} />
    <AgentCodeBlock filename="Bash" lineNumbers={false} lines={["node review.js --dry-run", "node review.js --watch"]} />
  </div>;
}`;

function ReviewCodeDemo() {
  return <div className="flex w-full min-w-0 max-w-xl flex-col gap-4">
    <AgentCodeBlock filename="reviewer.ts" highlightLines={[8, 9]} lines={[
      'import { defineAgent } from "./agent";',
      "",
      "export const reviewer = defineAgent({",
      '  name: "代码审查",',
      '  model: "reviewer",',
      '  tools: ["readDiff", "listFiles"],',
      '  instructions: "根据变更内容检查错误、兼容性和测试覆盖情况，写入仓库前必须请求确认。",',
      '  approval: { required: true, timeout: "2h" },',
      "  maxSteps: 24,",
      "});",
    ]} />
    <AgentCodeBlock filename="Bash" lineNumbers={false} lines={["node review.js --dry-run", "node review.js --watch"]} />
  </div>;
}

const CODE_SOURCES = `"use client";
import { ScrollArea } from "@aideui/core";
import { LinkLinear, FileTextLinear } from "@aideui/core/icons";

export default function SourceListDemo() {
  const sources = [
    ["按量计费的价格变化", "stripe.com", 4],
    ["团队如何估算推理成本", "a16z.com", 9],
    ["各模型服务商的用量定价", "artificialanalysis.ai", 6],
    ["按席位还是按使用量付费", "openviewpartners.com", 7],
    ["第三季度账单导出", "财务组", 2],
    ["模型服务的成本结构", "调研笔记", 5],
    ["企业套餐对比", "产品组", 3],
    ["年度协议续约情况", "销售组", 4],
    ["客户访谈纪要", "调研笔记", 8],
    ["用量峰值分析", "数据组", 5],
    ["预算执行情况", "财务组", 6],
    ["第四季度预测", "数据组", 3],
  ];
  return <div className="w-full max-w-96 rounded-2xl border border-fg-grey-200 bg-background text-fg-black">
    <div className="flex justify-between border-b border-fg-grey-200 p-3 text-xs">
      <strong>参考来源</strong><span className="text-fg-grey-800">已读 {sources.length} 项</span>
    </div>
    <ScrollArea ariaLabel="参考来源" height="230px" fadeEdges focusOnOverflow>
      <ul className="px-3 py-1">
        {sources.map(([title, site, minutes]) => <li key={title} className="flex items-center gap-2 py-2 text-xs text-fg-grey-800">
          <LinkLinear className="shrink-0" />
          <div className="min-w-0 flex-1"><p className="truncate text-sm text-fg-black">{title}</p>{site}</div>
          <span>{minutes} 分钟</span>
        </li>)}
      </ul>
    </ScrollArea>
    <ScrollArea orientation="horizontal" ariaLabel="参考文件" fadeEdges focusOnOverflow className="border-t border-fg-grey-200">
      <ul className="flex w-max gap-2 p-3">
        {["季度账单.csv", "定价草案.pdf", "访谈记录.txt", "预测模型.xlsx", "用量明细.csv"].map(file =>
          <li key={file} className="flex items-center gap-1 rounded-md border border-fg-grey-200 p-1.5 text-xs"><FileTextLinear />{file}</li>)}
      </ul>
    </ScrollArea>
  </div>;
}`;

function SourceListDemo() {
  const sources = [
    ["按量计费的价格变化", "stripe.com", 4],
    ["团队如何估算推理成本", "a16z.com", 9],
    ["各模型服务商的用量定价", "artificialanalysis.ai", 6],
    ["按席位还是按使用量付费", "openviewpartners.com", 7],
    ["第三季度账单导出", "财务组", 2],
    ["模型服务的成本结构", "调研笔记", 5],
    ["企业套餐对比", "产品组", 3],
    ["年度协议续约情况", "销售组", 4],
    ["客户访谈纪要", "调研笔记", 8],
    ["用量峰值分析", "数据组", 5],
    ["预算执行情况", "财务组", 6],
    ["第四季度预测", "数据组", 3],
  ];
  return <div className="w-full max-w-96 rounded-2xl border border-fg-grey-200 bg-background text-fg-black">
    <div className="flex justify-between border-b border-fg-grey-200 p-3 text-xs">
      <strong>参考来源</strong><span className="text-fg-grey-800">已读 {sources.length} 项</span>
    </div>
    <ScrollArea ariaLabel="参考来源" height="230px" fadeEdges focusOnOverflow>
      <ul className="px-3 py-1">
        {sources.map(([title, site, minutes]) => <li key={title} className="flex items-center gap-2 py-2 text-xs text-fg-grey-800">
          <LinkLinear className="shrink-0" />
          <div className="min-w-0 flex-1"><p className="truncate text-sm text-fg-black">{title}</p>{site}</div>
          <span>{minutes} 分钟</span>
        </li>)}
      </ul>
    </ScrollArea>
    <ScrollArea orientation="horizontal" ariaLabel="参考文件" fadeEdges focusOnOverflow className="border-t border-fg-grey-200">
      <ul className="flex w-max gap-2 p-3">
        {["季度账单.csv", "定价草案.pdf", "访谈记录.txt", "预测模型.xlsx", "用量明细.csv"].map(file =>
          <li key={file} className="flex items-center gap-1 rounded-md border border-fg-grey-200 p-1.5 text-xs"><FileTextLinear />{file}</li>)}
      </ul>
    </ScrollArea>
  </div>;
}

const CODE_SCROLLAREA_USAGE = `<ScrollArea ariaLabel="运行日志" maxHeight="200px" contentClassName="flex flex-col gap-2 pr-3">
  {logs.map(log => <p key={log}>{log}</p>)}
</ScrollArea>`;

const SCROLLAREA_PROPS: ApiTableRow[] = [
  { attr: "fadeEdges", type: "boolean", defaultValue: "false", description: "仅在有更多内容的边缘渐隐。" },
  { attr: "focusOnOverflow", type: "boolean", defaultValue: "false", description: "即使有区域名称，也只在溢出时加入 Tab 顺序。" },
  { attr: "children", type: "ReactNode", defaultValue: "—", description: "滚动内容。" },
  { attr: "maxHeight / height", type: "string", defaultValue: "—", description: "滚动区域的最大高度或固定高度。" },
  { attr: "orientation", type: "'vertical' | 'horizontal' | 'both'", defaultValue: "'vertical'", description: "显示哪个方向的滚动条。" },
  { attr: "ariaLabel", type: "string", defaultValue: "—", description: "区域名称；传了以后可以用 Tab 聚焦、用方向键滚动。" },
  { attr: "contentClassName", type: "string", defaultValue: "—", description: "内容容器的 class。" },
];

const CODE_CURRENCY_USAGE = `<CurrencyConverter
  title="兑换"
  subtitle="实时汇率"
  fromCurrency="USD"
  toCurrency="EUR"
  exchangeRateText="1 USD = 0.92 EUR"
/>`;

const CODE_ANSWER_RATING = `"use client";
import { useState } from "react";
import { RatingStars, RatingThumbs } from "@aideui/core";
import { StarsLinear } from "@aideui/core/icons";

export default function AnswerRatingDemo() {
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const [score, setScore] = useState(4);
  return <div className="w-full max-w-96 rounded-2xl border border-fg-grey-200 bg-background p-4 text-sm text-fg-black">
    <div className="flex items-center gap-2 font-medium"><StarsLinear />调研助手<span className="text-xs text-fg-grey-800">2 分钟前</span></div>
    <p className="mt-2 leading-5">本季度，五家竞品中有三家涨价，涨幅在 8% 到 15% 之间。其中两家改为按年计费，其余仍按月计费。</p>
    <div className="my-2 flex items-center justify-between text-xs text-fg-grey-800">
      <span aria-live="polite">{vote === null ? "这条回答有帮助吗？" : vote === "up" ? "有帮助" : "没帮助"}</span>
      <RatingThumbs value={vote} onChange={setVote} />
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-fg-grey-200 py-3">
      <span>本次评分</span>
      <RatingStars value={score} onChange={setScore} clearable showValue={false} ariaLabel="本次评分" />
      <span className="text-xs text-fg-grey-800">{["未评分", "很差", "较差", "一般", "很好", "出色"][score]}</span>
    </div>
    <div className="flex flex-wrap items-center gap-2 text-xs text-fg-grey-800">
      <RatingStars value={4.5} size="sm" showValue={false} />4.5 · 已有 2,384 次评分
    </div>
  </div>;
}`;

function AnswerRatingDemo() {
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const [score, setScore] = useState(4);
  return <div className="w-full max-w-96 rounded-2xl border border-fg-grey-200 bg-background p-4 text-sm text-fg-black">
    <div className="flex items-center gap-2 font-medium"><StarsLinear />调研助手<span className="text-xs text-fg-grey-800">2 分钟前</span></div>
    <p className="mt-2 leading-5">本季度，五家竞品中有三家涨价，涨幅在 8% 到 15% 之间。其中两家改为按年计费，其余仍按月计费。</p>
    <div className="my-2 flex items-center justify-between text-xs text-fg-grey-800">
      <span aria-live="polite">{vote === null ? "这条回答有帮助吗？" : vote === "up" ? "有帮助" : "没帮助"}</span>
      <RatingThumbs value={vote} onChange={setVote} />
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-fg-grey-200 py-3">
      <span>本次评分</span>
      <RatingStars value={score} onChange={setScore} clearable showValue={false} ariaLabel="本次评分" />
      <span className="text-xs text-fg-grey-800">{["未评分", "很差", "较差", "一般", "很好", "出色"][score]}</span>
    </div>
    <div className="flex flex-wrap items-center gap-2 text-xs text-fg-grey-800">
      <RatingStars value={4.5} size="sm" showValue={false} />4.5 · 已有 2,384 次评分
    </div>
  </div>;
}

const CODE_RATING_SIZES = `<RatingStars value={4.2} size="sm" />
<RatingStars value={4.2} size="md" />
<RatingStars value={4.2} size="lg" />`;

const CODE_IMAGEGRID_USAGE = `<ImageGrid images={urls} overflowCount={3} />`;

const CODE_PRODUCTROW_USAGE = `<ProductRow
  image="https://i.pravatar.cc/44?img=20"
  title="商品名称"
  subtitle="3 种规格"
/>`;

const CURRENCY_PROPS: ApiTableRow[] = [
  { attr: "title / subtitle", type: "string", defaultValue: "'汇率换算' / '实时估算仅供参考'", description: "卡片头部文案。" },
  { attr: "color", type: "'purple' | 'blue' | 'dark'", defaultValue: "'blue'", description: "换算按钮的颜色。" },
  { attr: "fromCurrency / toCurrency", type: "string", defaultValue: "'USD'", description: "两个输入框的货币代码。" },
  { attr: "fromValue / toValue", type: "string", defaultValue: "—", description: "受控值。传了就用 controlled 模式，不传用 placeholder。" },
  { attr: "exchangeRateText", type: "string", defaultValue: "'1 EUR = 1.09 USD'", description: "底部汇率说明。" },
  { attr: "onConvert / onFromChange / onToChange", type: "() => void | (v: string) => void", defaultValue: "—", description: "交互回调。" },
];

const RATING_PROPS: ApiTableRow[] = [
  { attr: "onChange", type: "(value: number) => void", defaultValue: "—", description: "提供回调后支持键盘和指针评分。" },
  { attr: "clearable", type: "boolean", defaultValue: "false", description: "重复点击已选星级时清零。" },
  { attr: "value", type: "number", defaultValue: "—", description: "评分值，0-5（或自定义 total）。" },
  { attr: "total", type: "number", defaultValue: "5", description: "总星数。" },
  { attr: "showValue", type: "boolean", defaultValue: "true", description: "是否显示 \"X.X/N\" 数字。" },
  { attr: "size", type: "'sm' | 'md' | 'lg'", defaultValue: "'md'", description: "尺寸。" },
];

const IMAGEGRID_PROPS: ApiTableRow[] = [
  { attr: "images", type: "string[]", defaultValue: "—", description: "图片 URL 数组，横向并列渲染。" },
  { attr: "size", type: "'sm' | 'md' | 'lg'", defaultValue: "'md'", description: "单图尺寸（sm 48 / md 64 / lg 80）。" },
  { attr: "overflowCount", type: "number", defaultValue: "—", description: "尾部 +N 占位，> 0 时才渲染。" },
  { attr: "overflowClassName", type: "string", defaultValue: "bg-fg-blue-50 text-fg-blue", description: "溢出块的配色 class，默认 AideUI 蓝。" },
];

const PRODUCTROW_PROPS: ApiTableRow[] = [
  { attr: "image", type: "string", defaultValue: "—", description: "左侧 44×44 缩略图 URL。" },
  { attr: "imageSlot", type: "ReactNode", defaultValue: "—", description: "自定义图槽（优先级高于 image）。" },
  { attr: "title", type: "string", defaultValue: "—", description: "主标题。" },
  { attr: "subtitle", type: "string", defaultValue: "—", description: "副标题。" },
];

const gridImages = [
  "https://i.pravatar.cc/64?img=21",
  "https://i.pravatar.cc/64?img=22",
  "https://i.pravatar.cc/64?img=23",
];

export default function OtherWidgetCasePage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeading
        title="实用组件"
        hint="换算、评分、图片和商品行各做一件事。星级尺寸只演示一次。"
      />

      <Section title="用法" description="从货币换算卡片开始。金额和汇率文案由外面传入。">
        <SubSection title="导入" stack>
          <CodeBlock code={CODE_IMPORT} />
        </SubSection>
        <SubSection title="最小示例" stack>
          <DocExample id="currencyconverter" title="CurrencyConverter" summary="左右两个币种，底部是汇率说明。" code={CODE_CURRENCY_USAGE} minHeight={360}>
            <CurrencyConverter title="兑换" subtitle="实时汇率" fromCurrency="USD" toCurrency="EUR" exchangeRateText="1 USD = 0.92 EUR" />
          </DocExample>
        </SubSection>
      </Section>

      <Section title="例子">
        <ExampleGrid>
          <DocExample id="answerrating" apiId="ratingthumbs" title="回答反馈与评分" summary="悬停预览，点击选择，再次点击清除。用方向键调整，Home 清空星级。底部展示只读平均分。" code={CODE_ANSWER_RATING} minHeight={320}>
            <AnswerRatingDemo />
          </DocExample>
          <DocExample id="ratingstars" title="RatingStars" summary="sm、md、lg 三档，分值算法相同。" code={CODE_RATING_SIZES}>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <RatingStars value={4.2} size="sm" />
              <RatingStars value={4.2} size="md" />
              <RatingStars value={4.2} size="lg" />
            </div>
          </DocExample>
          <DocExample id="imagegrid" title="ImageGrid" summary="横向排图片。overflowCount 把装不下的数量收成 +N。" code={CODE_IMAGEGRID_USAGE}>
            <ImageGrid images={gridImages} overflowCount={3} />
          </DocExample>
          <DocExample id="productrow" title="ProductRow" summary="一行商品：缩略图、名称和规格说明。" code={CODE_PRODUCTROW_USAGE}>
            <ProductRow image="https://i.pravatar.cc/44?img=20" title="商品名称" subtitle="3 种规格" />
          </DocExample>
          <DocExample id="reviewcode" apiId="agentcodeblock" title="代码块（AgentCodeBlock）" summary="高亮审批配置和最大步数。长行在代码区横向滚动，复制时只取代码正文。" code={CODE_REVIEWCODE} minHeight={490}>
            <ReviewCodeDemo />
          </DocExample>
          <DocExample id="sources" apiId="scrollarea" title="来源与文件" summary="来源列表上下滚动，附件水平滚动。边缘渐隐提示还有内容，可拖动滚动条或用键盘浏览。" code={CODE_SOURCES} minHeight={360}>
            <SourceListDemo />
          </DocExample>
          <DocExample id="scrollarea" title="ScrollArea" summary="原生滚动，细滚动条只在悬停和滚动时出现。" code={CODE_SCROLLAREA_USAGE} minHeight={240}>
            <ScrollArea ariaLabel="运行日志" maxHeight="200px" className="w-full max-w-sm rounded-xl border border-fg-grey-200 bg-background" contentClassName="flex flex-col gap-2 p-4 pr-5 text-sm text-fg-grey-700">
              {scrollLogs.map(log => <p key={log}>{log}</p>)}
            </ScrollArea>
          </DocExample>
        </ExampleGrid>
      </Section>

      <DataDisplayKitExamples />

      <Section title="API">
        <ApiBlock id="currencyconverter" title="CurrencyConverter" rows={CURRENCY_PROPS} />
        <ApiBlock id="ratingthumbs" title="RatingThumbs" rows={[
          { attr: "value", type: "'up' | 'down' | null", defaultValue: "—", description: "有帮助、没帮助或未评价。" },
          { attr: "onChange", type: "(value: 'up' | 'down' | null) => void", defaultValue: "—", description: "方向键切换选项，重复按下清除。" },
        ]} />
        <ApiBlock id="ratingstars" title="RatingStars" rows={RATING_PROPS} />
        <ApiBlock id="imagegrid" title="ImageGrid" rows={IMAGEGRID_PROPS} />
        <ApiBlock id="productrow" title="ProductRow" rows={PRODUCTROW_PROPS} />
        <ApiBlock id="agentcodeblock" title="AgentCodeBlock" rows={[
          { attr: "filename", type: "string", defaultValue: "—", description: "文件名或语言。" },
          { attr: "lines", type: "string[]", defaultValue: "—", description: "按行传入的代码。" },
  { attr: "highlightLines", type: "readonly number[]", defaultValue: "[]", description: "高亮的原始行号，从 1 开始。" },
  { attr: "lineNumbers", type: "boolean", defaultValue: "true", description: "是否显示代码行号，不影响复制内容。" },
        ]} />
        <ApiBlock id="scrollarea" title="ScrollArea" rows={SCROLLAREA_PROPS} />
      </Section>
    </div>
  );
}
