"use client";

import { useState, type Key, type ReactNode } from "react";
import { asset } from "@/lib/asset";
import {
  DataTable,
  SpreadsheetTable,
  FullWidthTable,
  TableCell,
  useLocalPage,
  StatusBadge,
  ProgressBadge,
  CellText,
  CellTextSubtitle,
  CellMuted,
  CellImageText,
  CellKebabMenu,
  CellStatusDot,
  CellNumber,
  CellProgressBar,
  CellCode,
  CellRating,
  CellFile,
  CellActions,
  CellLink,
  Avatar,
  AvatarGroup,
  CircleIcon,
} from "@aideui/core";
import type {
  ColumnDef,
  StatusBadgeColor,
  ProgressBadgeColor,
  AvatarInitialColor,
} from "@aideui/core";
import { CheckCircleLinear, CardBold } from "@aideui/core/icons";
import { TableKitExamples } from "../_table-kit-examples";
import { PageHeading, Section, SubSection } from "../_shared";
import { ApiBlock, DocExample, ExampleGrid } from "../_doc-blocks";
import { CodeBlock, type ApiTableRow } from "../_api-table";

function SpreadsheetDemo() {
  return <SpreadsheetTable title="设计工具" headers={["工具", "分类", "网站", "续费日期"]}
    defaultRows={[
      ["Figma", "设计", "figma.com", "2026-03-12"],
      ["Linear", "项目管理", "linear.app", "2026-01-04"],
      ["Vercel", "托管", "vercel.com", "2026-08-21"],
      ["Framer", "建站", "framer.com", "2026-05-02"],
      ["Loom", "视频", "loom.com", "2026-11-18"],
    ]}
    renderCell={(value, col) => {
      if (col === 0) return <strong className="font-medium">{value}</strong>;
      if (col === 1) return <StatusBadge label={value} color={value === "设计" ? "purple" : value === "项目管理" ? "blue" : value === "视频" ? "green" : "grey"} />;
      return value;
    }} />;
}

const CODE_SHEET = `"use client";

import { SpreadsheetTable, StatusBadge } from "@aideui/core";

export default function SpreadsheetDemo() {
  return <SpreadsheetTable title="设计工具" headers={["工具", "分类", "网站", "续费日期"]}
    defaultRows={[
      ["Figma", "设计", "figma.com", "2026-03-12"],
      ["Linear", "项目管理", "linear.app", "2026-01-04"],
      ["Vercel", "托管", "vercel.com", "2026-08-21"],
      ["Framer", "建站", "framer.com", "2026-05-02"],
      ["Loom", "视频", "loom.com", "2026-11-18"],
    ]}
    renderCell={(value, col) => {
      if (col === 0) return <strong className="font-medium">{value}</strong>;
      if (col === 1) return <StatusBadge label={value} color={value === "设计" ? "purple" : value === "项目管理" ? "blue" : value === "视频" ? "green" : "grey"} />;
      return value;
    }} />;
}`;

type OrderRow = {
  invoice: string;
  product: string;
  productSubtitle: string;
  image: string;
  customer: string;
  email: string;
  initials: string;
  avatarColor: AvatarInitialColor;
  date: string;
  status: string;
  statusColor: StatusBadgeColor;
  amount: string;
  trend: string;
  trendColor: ProgressBadgeColor;
};

const orderRows: OrderRow[] = [
  {
    invoice: "#302012",
    product: "手工收纳包",
    productSubtitle: "另有 3 件商品",
    image: asset("/images/stat-card.png"),
    customer: "林晓",
    email: "jane@example.com",
    initials: "JC",
    avatarColor: "purple",
    date: "1 分钟前",
    status: "待处理",
    statusColor: "yellow",
    amount: "$121.00",
    trend: "+10%",
    trendColor: "green",
  },
  {
    invoice: "#302011",
    product: "智能手表 E2",
    productSubtitle: "+1 other products",
    image: asset("/images/stat-card.png"),
    customer: "Wade Warren",
    email: "wade@example.com",
    initials: "WW",
    avatarColor: "blue",
    date: "1 分钟前",
    status: "Processing",
    statusColor: "cyan",
    amount: "$590.00",
    trend: "-5%",
    trendColor: "red",
  },
  {
    invoice: "#302002",
    product: "Smartwatch E1",
    productSubtitle: "",
    image: asset("/images/stat-card.png"),
    customer: "Esther Howard",
    email: "esther@example.com",
    initials: "EH",
    avatarColor: "green",
    date: "5 小时前",
    status: "已完成",
    statusColor: "green",
    amount: "$125.00",
    trend: "+12%",
    trendColor: "green",
  },
];

const orderColumns: ColumnDef<OrderRow>[] = [
  { key: "invoice", header: "订单号", valueKind: "identifier", sortable: true, width: "w-28", render: (row) => <CellText>{row.invoice}</CellText> },
  {
    key: "product",
    header: "商品",
    sortable: true,
    flex: true,
    render: (row) => <CellImageText src={row.image} title={row.product} subtitle={row.productSubtitle || undefined} />,
  },
  { key: "date", header: "日期", valueKind: "identifier", width: "w-32", render: (row) => <CellMuted>{row.date}</CellMuted> },
  {
    key: "customer",
    header: "客户",
    flex: true,
    render: (row) => (
      <div className="flex-1 flex items-center gap-2">
        <Avatar initials={row.initials} color={row.avatarColor} size="md" />
        <div className="flex-1 flex flex-col gap-1 min-w-0">
          <span className="text-fg-black text-sm font-semibold leading-5 tracking-fg line-clamp-1">{row.customer}</span>
          <span className="text-fg-grey-700 text-xs font-normal leading-4 tracking-fg line-clamp-1">{row.email}</span>
        </div>
      </div>
    ),
  },
  { key: "status", header: "状态", width: "w-32", render: (row) => <StatusBadge label={row.status} color={row.statusColor} /> },
  {
    key: "amount",
    header: "金额",
    valueKind: "number",
    sortable: true,
    width: "w-40",
    render: (row) => <CellNumber value={row.amount} badge={row.trend} badgeColor={row.trendColor} />,
  },
];

const CODE_IMPORT = `import {
  DataTable, FullWidthTable, TableCell,
  StatusBadge, ProgressBadge,
  CellText, CellMuted, CellTextSubtitle,
  CellImageText, CellFile,
  CellNumber, CellProgressValue, CellProgressBar,
  CellStatusDot, CellCode, CellRating,
  CellActions, CellLink, CellKebabMenu,
  type ColumnDef,
} from "@aideui/core";`;

const CODE_PROGRESS_USAGE = `<ProgressBadge label="+12%" color="green" />
<ProgressBadge label="-5%" color="red" />
<ProgressBadge label="0%" color="grey" />`;

const CODE_HEADER_CELL = `// 最完整组合：checkbox + icon + 文字 + 排序。
// 通过 props 自由裁剪：去掉 checkbox / leadIcon / sortable / children 即得其他变体。
<TableCell
  variant="header"
  checkbox
  leadIcon={<CardBold size={20} />}
  sortable
>
  Product
</TableCell>`;

const CODE_REG_TEXT = `<CellText>项目概览</CellText>
<CellMuted>补充说明</CellMuted>
<CellTextSubtitle title="项目概览" subtitle="补充说明" />`;

const CODE_SQUARE_IMG = `<CellImageText src="/img.png" title="项目概览" subtitle="补充说明" />`;

const CODE_CIRCLE_IMG = `<CellImageText
  src="/flag-au.png"
  title="澳大利亚"
  subtitle="ilahmbudi@mail.co..."
  rounded="full"
/>`;

const CODE_USER = `<div className="flex items-center gap-2">
  <Avatar initials="IB" color="blue" size="md" />
  <div className="flex flex-col">
    <span className="text-fg-black text-sm font-semibold">李文</span>
    <span className="text-fg-grey-700 text-xs">ilahmbudi@mail.co...</span>
  </div>
</div>`;

const CODE_USER_GROUP = `<div className="w-full max-w-sm space-y-3 text-sm text-fg-black">
  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fg-grey-100 pb-3">
    <strong>发布 4.2</strong>
    <AvatarGroup max={3} overflowCount={125}>
      <Avatar src="/images/blocks/people/lin-yue.jpg" alt="林悦" size="sm" />
      <Avatar mark="101111101" alt="分诊助手" size="sm" />
      <Avatar initials="JW" color="purple" size="sm" />
      <Avatar initials="PR" color="red" size="sm" />
    </AvatarGroup>
  </div>
  <div className="flex items-center gap-3">
    <Avatar src="/images/blocks/people/lin-yue.jpg" status="online" size="sm" />
    <div>林悦<p className="text-xs text-fg-grey-800">在线 · 设计负责人</p></div>
  </div>
  <div className="flex items-center gap-3">
    <Avatar initials="JW" status="away" color="purple" size="sm" />
    <div>Jonas Weber<p className="text-xs text-fg-grey-800">暂离 · 评审 #482</p></div>
  </div>
  <div className="flex items-center gap-3">
    <Avatar initials="PR" status="busy" color="red" size="sm" />
    <div>Priya Raman<p className="text-xs text-fg-grey-800">忙碌 · 通话中</p></div>
  </div>
  <div className="flex items-center gap-3">
    <Avatar initials="CM" status="offline" size="sm" />
    <div>Chris Moore<p className="text-xs text-fg-grey-800">离线 · 昨日加入</p></div>
  </div>
  <div className="flex items-center gap-3">
    <Avatar mark="101111101" size="sm" />
    <div>分诊助手<p className="text-xs text-fg-grey-800">正在汇总 54 条工单</p></div>
  </div>
  <div className="flex items-center gap-3">
    <Avatar initials="N" shape="square" color="blue" size="sm" />
    <div>Northwind<p className="text-xs text-fg-grey-800">工作区 · 24 位成员</p></div>
  </div>
</div>`;

const CODE_BADGE = `<div className="flex items-center gap-2">
  <CircleIcon color="purple" size="sm"><StarLinear size={14} /></CircleIcon>
  <div className="flex flex-col">
    <span className="text-fg-black text-sm font-semibold">项目名称</span>
    <span className="text-fg-grey-700 text-xs">ilahmbudi@mail.co...</span>
  </div>
</div>`;

const CODE_FILES = `<CellFile name="report.xls" size="400 kb" />
<CellFile name="slides.pptx" size="400 kb" />
<CellFile name="cover.png" />`;

const CODE_NUMBERS = `// 金额、数量、单价、百分比默认右对齐。左对齐必须显式写 align="left"。
<CellNumber value="$400" trend="up" />

// 涨跌徽章变体（badge + badgeColor）
<CellNumber value="$400" badge="+10%" badgeColor="green" />`;

const CODE_COLUMN_ALIGN = `// 右对齐数字：金额、数量、单价、百分比及同类可比较数值。列头同右。
{ key: "amount", header: "金额", valueKind: "number", width: "w-32",
  render: (row) => <CellNumber value={row.amount} /> }

// 左对齐标识：工号、日期、时间、电话、邮编、订单号、业务 ID。列头同左。
{ key: "orderNo", header: "订单号", valueKind: "identifier", width: "w-36",
  render: (row) => <CellText>{row.orderNo}</CellText> }

// 数字列要左对齐：align 与 alignOverrideReason 必须同时出现，禁止静默省略。
{ key: "lineNo", header: "行号", valueKind: "number", align: "left",
  alignOverrideReason: "行号按阅读顺序排列，不参与金额比较",
  render: (row) => <CellNumber value={row.lineNo} align="left" /> }`;

const CODE_LABEL_BADGE = `<StatusBadge label="示例文本" color="purple" />
<StatusBadge label="示例文本" color="blue" />
<StatusBadge label="示例文本" color="yellow" />
<StatusBadge label="示例文本" color="red" />
<StatusBadge label="示例文本" color="cyan" />
<StatusBadge label="示例文本" color="green" />
<StatusBadge label="示例文本" color="grey" />`;

const CODE_STATUS_DOT = `<CellStatusDot label="Text" color="purple" />`;

const CODE_PROGRESS_BAR = `<CellProgressBar value="$400" percent={0} color="gray" />
<CellProgressBar value="$400" percent={45} color="purple" />
<CellProgressBar value="$400" percent={100} color="blue" />
<CellProgressBar value="$400" percent={45} color="red" />
<CellProgressBar value="$400" percent={45} color="yellow" />
<CellProgressBar value="$400" percent={45} color="cyan" />
<CellProgressBar value="$400" percent={100} color="green" />`;

const CODE_CODE_CELL = `<CellCode code="#302012" />`;

const CODE_ACTION = `// 图标组（mail/phone/chat/eye/pen/trash + kebab）
<CellActions actions={["mail", "phone", "chat", "eye", "pen", "trash"]} />

// 只 kebab
<CellKebabMenu />

// 行内链接动作（5 色）
<CellLink label="链接" color="green" />
<CellLink label="链接" color="red" />`;

const CODE_RATING = `<CellRating score="5.0" />`;

const orderExampleCode = (wide: boolean) => `"use client";

import { useState, type Key } from "react";
import { ${wide ? "FullWidthTable" : "DataTable"}, useLocalPage } from "@aideui/core";

const orders = ["#302012", "#302011", "#302002"].map(invoice => ({ invoice }));

export default function Orders() {
  const [keys, setKeys] = useState<Set<Key>>(new Set());
  ${wide ? "const [size, setSize] = useState(2);" : "const size = 2;"}
  const page = useLocalPage(orders, size);
  return (
    <${wide ? "FullWidthTable" : "DataTable"}
      title="近期订单"
      columns={[{ key: "invoice", header: "订单号", render: row => row.invoice }]}
      rows={page.rows}
      getRowKey={row => row.invoice}
      showCheckbox
      selectedRowKeys={keys}
      onSelectedRowKeysChange={setKeys}${wide ? `
      showRowCount
      currentRowCount={size}
      rowCountOptions={[2, 3]}
      onRowCountChange={setSize}
      totalRows={orders.length}` : ""}
      showPagination
      currentPage={page.currentPage}
      totalPages={page.totalPages}
      onPageChange={page.onPageChange}
      paginationLabel={page.firstRow + "–" + page.lastRow + " / " + orders.length}
    />
  );
}`;

const CODE_DATATABLE_USAGE = orderExampleCode(false);
const CODE_FULLWIDTH_USAGE = orderExampleCode(true);

function OrderTableDemo({ wide = false }: { wide?: boolean }) {
  const [selected, setSelected] = useState<Set<Key>>(new Set());
  const [size, setSize] = useState(2);
  const [sort, setSort] = useState<{ key: string; direction: "asc" | "desc" }>();
  const data = orderRows.slice();
  if (sort) {
    const read = (row: OrderRow) => sort.key === "amount" ? Number(row.amount.slice(1))
      : sort.key === "product" ? row.product : row.invoice;
    data.sort((a, b) => {
      const x = read(a), y = read(b);
      const delta = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "zh-CN");
      return sort.direction === "asc" ? delta : -delta;
    });
  }
  const page = useLocalPage(data, size);
  const Table = wide ? FullWidthTable : DataTable;
  return (
    <Table<OrderRow>
      title="近期订单"
      subtitle={`共 ${data.length} 笔，已选 ${selected.size} 笔`}
      color={wide ? "black" : "blue"}
      showCheckbox
      getRowKey={row => row.invoice}
      selectedRowKeys={selected}
      onSelectedRowKeysChange={setSelected}
      columns={orderColumns}
      rows={page.rows}
      sortColumnKey={sort?.key}
      sortDirection={sort?.direction}
      onSort={key => {
        setSort({ key, direction: sort?.key === key && sort.direction === "asc" ? "desc" : "asc" });
        page.onPageChange(1);
      }}
      {...(wide && { showRowCount: true, currentRowCount: size, rowCountOptions: [2, 3], onRowCountChange: setSize, totalRows: data.length })}
      showPagination
      currentPage={page.currentPage}
      totalPages={page.totalPages}
      onPageChange={page.onPageChange}
      paginationLabel={`${page.firstRow}–${page.lastRow} / ${data.length}`}
    />
  );
}

const HEADER_CELL_PROPS: ApiTableRow[] = [
  { attr: "variant", type: "'header' | 'body'", defaultValue: "'body'", description: "表头还是表体单元格。" },
  { attr: "children", type: "ReactNode", defaultValue: "—", description: "标题文字。可省略以得到 icon-only header。" },
  { attr: "leadIcon", type: "ReactNode", defaultValue: "—", description: "标题前的 20px icon（与 checkbox 等高，建议用 Bold 实心样式）。" },
  { attr: "sortable", type: "boolean", defaultValue: "false", description: "是否显示右侧排序 ▾ 按钮。" },
  { attr: "onSort", type: "() => void", defaultValue: "—", description: "点击排序按钮回调。" },
  { attr: "checkbox", type: "boolean", defaultValue: "false", description: "是否显示左侧勾选框。" },
  { attr: "checked", type: "boolean", defaultValue: "false", description: "勾选状态。" },
  { attr: "onCheckedChange", type: "(checked) => void", defaultValue: "—", description: "勾选回调。" },
  { attr: "checkboxColor", type: "'purple' | 'blue' | 'green' | 'red' | 'orange' | 'black'", defaultValue: "'black'", description: "勾选框语义色（CheckboxColor）。" },
];

const STATUS_PROPS: ApiTableRow[] = [
  { attr: "label", type: "string", defaultValue: "—", description: "徽章文字。" },
  { attr: "color", type: "'purple' | 'blue' | 'yellow' | 'cyan' | 'green' | 'red' | 'grey'", defaultValue: "'grey'", description: "语义色。表格里优先用 green / yellow / red / grey。" },
  { attr: "variant", type: "'soft' | 'solid'", defaultValue: "'soft'", description: "soft 是浅底描边，solid 是实心白字胶囊。" },
];

const STATUS_DOT_PROPS: ApiTableRow[] = [
  { attr: "label", type: "string", defaultValue: "—", description: "状态文字。" },
  { attr: "color", type: "'purple' | 'blue' | 'green' | 'red' | 'yellow' | 'cyan' | 'grey' | 'black'", defaultValue: "'grey'", description: "圆点语义色，8 色。" },
  { attr: "emphasis", type: "'strong' | 'subtle'", defaultValue: "'strong'", description: "文字权重：strong = fg-black semibold，subtle = fg-grey-900 medium。" },
];

const PROGRESS_BAR_PROPS: ApiTableRow[] = [
  { attr: "value", type: "string", defaultValue: "—", description: "左侧主数值（如 $400）。" },
  { attr: "percent", type: "number", defaultValue: "0", description: "0-100 的进度百分比，自动 clamp。" },
  { attr: "color", type: "ProgressBarColor", defaultValue: "'blue'", description: "填充色，7 色。" },
];

const NUMBER_PROPS: ApiTableRow[] = [
  { attr: "value", type: "string", defaultValue: "—", description: "主数值。金额、数量、单价、百分比及同类可比较数值。" },
  { attr: "trend", type: "'up' | 'down'", defaultValue: "—", description: "方向箭头（不带百分比时使用）。" },
  { attr: "badge", type: "string", defaultValue: "—", description: "涨跌徽章文字，与 badgeColor 搭配。" },
  { attr: "badgeColor", type: "'green' | 'red' | 'grey'", defaultValue: "'green'", description: "徽章颜色。" },
  { attr: "subdued", type: "boolean", defaultValue: "false", description: "弱化主数值（fg-grey-900 medium）。" },
  { attr: "align", type: "'left' | 'right'", defaultValue: "'right'", description: "默认右对齐，使用 token --forge-table-align-number。左对齐必须显式传入 align=\"left\"，并在列上写 alignOverrideReason。" },
];

const COLUMN_DEF_PROPS: ApiTableRow[] = [
  { attr: "valueKind", type: "'number' | 'identifier'", defaultValue: "—", description: "number = 金额、数量、单价、百分比及同类可比较数值，默认右对齐。identifier = 工号、日期、时间、电话、邮编、订单号、业务 ID 及同类标识，默认左对齐。省略时按普通文本左对齐。" },
  { attr: "align", type: "'left' | 'right'", defaultValue: "number 为 right，其余为 left", description: "列内容与列头同向。数字列不要靠漏写 valueKind 留在左边。" },
  { attr: "alignOverrideReason", type: "string", defaultValue: "—", description: "数字列 align=\"left\" 时必填，写明为何不右对齐。空字符串视为未写。缺省会警告，并在表头/单元格标 data-forge-align-violation。" },
];

const FILE_PROPS: ApiTableRow[] = [
  { attr: "name", type: "string", defaultValue: "—", description: "文件名（含扩展名，决定 icon）。" },
  { attr: "size", type: "string", defaultValue: "—", description: "副标题文件大小，如 '400 kb'。" },
  { attr: "icon", type: "ReactNode", defaultValue: "—", description: "自定义 icon，替代 FileTypeIcon。" },
];

const ACTIONS_PROPS: ApiTableRow[] = [
  { attr: "actions", type: "CellActionKey[]", defaultValue: "[]", description: "'mail' | 'phone' | 'chat' | 'eye' | 'pen' | 'trash' 的任意组合。" },
  { attr: "showKebab", type: "boolean", defaultValue: "true", description: "是否追加 kebab menu。" },
  { attr: "iconColor", type: "string", defaultValue: "'var(--fg-grey-700)'", description: "所有 icon 颜色（@aideui/core/icons 需用 color prop）。" },
  { attr: "onAction / onKebab", type: "(key) => void", defaultValue: "—", description: "点击回调。" },
];

const PROGRESS_PROPS: ApiTableRow[] = [
  { attr: "label", type: "string", defaultValue: "—", description: "百分比或增量文字。" },
  { attr: "color", type: "'green' | 'red' | 'grey'", defaultValue: "'green'", description: "涨跌色。" },
];

const REGTEXT_PROPS: ApiTableRow[] = [
  { attr: "CellText.children", type: "ReactNode", defaultValue: "—", description: "主文本（fg-black / 14px / semibold）。" },
  { attr: "CellMuted.children", type: "ReactNode", defaultValue: "—", description: "辅助文本（fg-grey-900 / 14px / medium）。" },
  { attr: "CellTextSubtitle.title", type: "string", defaultValue: "—", description: "主文本。" },
  { attr: "CellTextSubtitle.subtitle", type: "string", defaultValue: "—", description: "副标题（fg-grey-700 / 12px）。" },
];

const IMAGETEXT_PROPS: ApiTableRow[] = [
  { attr: "src", type: "string", defaultValue: "—", description: "缩略图 URL。" },
  { attr: "title", type: "string", defaultValue: "—", description: "右侧主文本。" },
  { attr: "subtitle", type: "string", defaultValue: "—", description: "右侧副标题。" },
  { attr: "rounded", type: "'lg' | 'full'", defaultValue: "'lg'", description: "圆角形态：lg = 方形圆角缩略图；full = 圆形（用于头像 / 国旗）。" },
];

const USERGROUP_PROPS: ApiTableRow[] = [
  { attr: "Avatar.shape", type: "'circle' | 'square'", defaultValue: "'circle'", description: "圆形或圆角方形。" },
  { attr: "Avatar.status", type: "'online' | 'away' | 'busy' | 'offline'", defaultValue: "—", description: "状态点优先于 online。建议同时用文字说明状态。" },
  { attr: "Avatar.mark", type: "string", defaultValue: "—", description: "九位 0 和 1 从左到右逐行绘制像素标记。图片优先，标记无效时显示首字母。" },
  { attr: "children", type: "ReactNode", defaultValue: "—", description: "嵌套 Avatar 组件，自动 -space-x-2 重叠。" },
  { attr: "max", type: "number", defaultValue: "不限", description: "最多显示的头像数量，其余自动计入尾部徽标。" },
  { attr: "overflowCount", type: "number", defaultValue: "0", description: "未传入头像的额外人数。与隐藏人数相加，超过 99 时显示 99+，保留实际人数供读屏使用。" },
];

const CODE_CELL_PROPS: ApiTableRow[] = [
  { attr: "code", type: "string", defaultValue: "—", description: "编号文本，如 #302012。fg-black / 14px / semibold。" },
];

const RATING_PROPS: ApiTableRow[] = [
  { attr: "score", type: "string | number", defaultValue: "—", description: "右侧分值，自由格式。" },
  { attr: "color", type: "string", defaultValue: "'var(--fg-yellow)'", description: "星形图标颜色（CSS 颜色值）。" },
];

const DATATABLE_PROPS: ApiTableRow[] = [
  { attr: "columns", type: "ColumnDef<Row>[]", defaultValue: "—", description: "列定义数组，每列带 render 函数。" },
  { attr: "rows", type: "Row[]", defaultValue: "—", description: "数据数组。" },
  { attr: "title", type: "string", defaultValue: "—", description: "表头标题。" },
  { attr: "subtitle", type: "string", defaultValue: "—", description: "表头副标题。" },
  { attr: "badge", type: "ReactNode", defaultValue: "—", description: "title 右侧的 Label / 计数徽章。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'black'", description: "强调色，影响分页当前页。" },
  { attr: "showCheckbox", type: "boolean", defaultValue: "false", description: "是否显示首列勾选框。" },
  { attr: "checkboxColor", type: "CheckboxColor", defaultValue: "'black'", description: "勾选框颜色，默认跟随克制表体，不另开一套强调色。" },
  { attr: "selectedRowKeys", type: "ReadonlySet<Key>", defaultValue: "—", description: "推荐：按稳定业务 key 控制选中状态，排序、过滤和分页后仍对应同一记录。" },
  { attr: "onSelectedRowKeysChange", type: "(keys: Set<Key>) => void", defaultValue: "—", description: "key 模式选择回调；始终返回新 Set，不修改传入集合。" },
  { attr: "selectedRows", type: "Set<number>", defaultValue: "—", description: "已弃用（@deprecated）：按行索引的选中集合，排序或过滤后会指向别的记录；新代码改用 selectedRowKeys。" },
  { attr: "onSelectRow", type: "(index: number, checked: boolean) => void", defaultValue: "—", description: "索引模式下单行勾选回调，与已弃用的 selectedRows 配套；新代码改用 onSelectedRowKeysChange。" },
  { attr: "onSelectAll", type: "(checked: boolean) => void", defaultValue: "—", description: "索引模式下表头全选回调，与已弃用的 selectedRows 配套；新代码改用 onSelectedRowKeysChange。" },
  { attr: "onSort", type: "(columnKey: string) => void", defaultValue: "—", description: "点击可排序列头时回调，参数为列 key；排序本身由调用方完成。" },
  { attr: "sortColumnKey", type: "string", defaultValue: "—", description: "受控排序列 key，同时驱动 aria-sort。" },
  { attr: "sortDirection", type: "'asc' | 'desc'", defaultValue: "—", description: "受控排序方向，驱动 aria-sort 与箭头方向。" },
  { attr: "getRowKey", type: "(row: Row, index: number) => Key", defaultValue: "index", description: "返回稳定业务 key，同时用于 React 行节点与 key 模式选择。" },
  { attr: "emptyState", type: "ReactNode", defaultValue: "'暂无数据'", description: "rows 为空时的跨列表格内容。" },
  { attr: "headerActions", type: "ReactNode", defaultValue: "—", description: "表头右侧操作区，常放 Datepicker + Button。" },
  { attr: "footerLeft", type: "ReactNode", defaultValue: "—", description: "表格底部左侧插槽。" },
  { attr: "footerRight", type: "ReactNode", defaultValue: "—", description: "表格底部右侧插槽。" },
  { attr: "showPagination", type: "boolean", defaultValue: "false", description: "底部是否显示翻页。" },
  { attr: "currentPage", type: "number", defaultValue: "1", description: "当前页。" },
  { attr: "totalPages", type: "number", defaultValue: "1", description: "总页数。" },
  { attr: "onPageChange", type: "(page: number) => void", defaultValue: "—", description: "点击页码或上/下一页时回调，参数为目标页。" },
  { attr: "paginationLabel", type: "string", defaultValue: "—", description: "左下角范围说明文字。" },
  { attr: "tableMinWidth", type: "CSSProperties['minWidth']", defaultValue: "按列数估算", description: "表格内容最小宽度；不传时按列角色估算，超出只在组件内部横向滚动。" },
  { attr: "loading", type: "boolean", defaultValue: "false", description: "rows 为空时显示骨架行，否则在现有行上叠加 spinner。" },
  { attr: "maxHeight", type: "number | string", defaultValue: "—", description: "表体固定高度（如 480 或 \"60vh\"），行滚动时表头保持不动。" },
  { attr: "expandable", type: "{ render: (row: Row, rowIndex: number) => ReactNode; rowExpandable?: ((row: Row) => boolean) | undefined }", defaultValue: "—", description: "行下方的展开内容，由 chevron 列切换；rowExpandable 决定哪些行可展开。" },
  { attr: "getRowChildren", type: "(row: Row) => Row[] | undefined", defaultValue: "—", description: "树形表格：返回子行，首列显示展开开关与缩进。" },
  { attr: "expandedRowKeys", type: "ReadonlySet<Key>", defaultValue: "—", description: "受控展开行，作用于 expandable 与树形行；省略时为非受控。" },
  { attr: "defaultExpandedRowKeys", type: "Iterable<Key>", defaultValue: "—", description: "非受控模式下的初始展开行。" },
  { attr: "onExpandedRowKeysChange", type: "(keys: Set<Key>) => void", defaultValue: "—", description: "展开状态变化回调，返回新 Set。" },
  { attr: "columnSettings", type: "boolean", defaultValue: "false", description: "表头增加列设置菜单。" },
  { attr: "hiddenColumnKeys", type: "ReadonlySet<string>", defaultValue: "—", description: "受控隐藏列 key。" },
  { attr: "onHiddenColumnKeysChange", type: "(keys: Set<string>) => void", defaultValue: "—", description: "隐藏列变化回调，返回新 Set。" },
  { attr: "bulkActions", type: "(selectedKeys: Set<Key>) => ReactNode", defaultValue: "—", description: "有选中行时，在表格上方的操作条里渲染批量操作。" },
  { attr: "virtualized", type: "{ rowHeight: number; overscan?: number }", defaultValue: "—", description: "只渲染可见行；需配合 maxHeight，与 expandable、树形行同用时被忽略。" },
  { attr: "pageSize", type: "number", defaultValue: "—", description: "页脚每页行数当前值。" },
  { attr: "pageSizeOptions", type: "number[]", defaultValue: "—", description: "每页行数可选项。" },
  { attr: "onPageSizeChange", type: "(size: number) => void", defaultValue: "—", description: "切换每页行数回调。" },
  { attr: "showQuickJumper", type: "boolean", defaultValue: "false", description: "在分页旁增加“跳转到页”输入框。" },
  { attr: "locale", type: "'zh' | 'en'", defaultValue: "'zh'", description: "内置文案与 aria-label 语言；英文页面传 \"en\"。" },
  { attr: "className", type: "string", defaultValue: "—", description: "额外 className。" },
];

const FULLWIDTH_PROPS: ApiTableRow[] = [
  { attr: "columns / rows", type: "ColumnDef<Row>[] / Row[]", defaultValue: "—", description: "列定义与数据，签名同 DataTable。" },
  { attr: "showRowCount", type: "boolean", defaultValue: "false", description: "是否显示每页数量选择器。" },
  { attr: "currentRowCount", type: "number", defaultValue: "10", description: "每页行数当前值。" },
  { attr: "rowCountOptions", type: "number[]", defaultValue: "[10, 25, 50]", description: "每页行数选项。" },
  { attr: "onRowCountChange", type: "(count: number) => void", defaultValue: "—", description: "表头选择每页行数时回调。更新页长并重置页码。" },
  { attr: "totalRows", type: "number", defaultValue: "—", description: "精确总记录数；未提供时摘要只显示当前范围，不再猜测总数。" },
  { attr: "showCheckbox / selectedRowKeys", type: "同 DataTable", defaultValue: "—", description: "勾选逻辑；推荐使用稳定 key 模式。" },
  { attr: "showPagination / currentPage / totalPages", type: "同 DataTable", defaultValue: "—", description: "翻页控制。" },
  { attr: "locale", type: "'zh' | 'en'", defaultValue: "'zh'", description: "内置文案与 aria-label 语言，同 DataTable；英文页面传 \"en\"。" },
];

function CellPreviewRow({ children }: { children: ReactNode }) {
  return (
    <div className="self-stretch px-6 py-4 bg-background border border-fg-grey-200 rounded-lg flex justify-start items-center gap-2">
      {children}
    </div>
  );
}

export default function TableCasePage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeading
        title="数据表格"
        hint="按行列展示数据，支持选择、排序、分页和自定义单元格。可比较数字右对齐，标识左对齐，列头与内容同向。"
      />

      <Section
        title="数字与标识对齐"
        description="新页必须遵守。金额、数量、单价、百分比右对齐；工号、日期、时间、电话、邮编、订单号和业务 ID 左对齐。列头与该列内容同向。"
      >
        <SubSection title="定义" stack>
          <div className="flex max-w-3xl flex-col gap-3 text-sm leading-7 text-fg-grey-900">
            <p>
              右对齐数字：金额、数量、单价、百分比，以及同类可比较数值。单元格使用 <code>CellNumber</code>，默认 <code>text-align: right</code>（token <code>--forge-table-align-number</code>）。列上写 <code>valueKind: &quot;number&quot;</code> 时，省略 <code>align</code> 即右对齐，列头一并靠右。
            </p>
            <p>
              左对齐标识：工号、日期、时间、电话、邮编、订单号、业务 ID，以及同类标识符。列上写 <code>valueKind: &quot;identifier&quot;</code>，或省略语义，默认左对齐（token <code>--forge-table-align-identifier</code>）。列头一并靠左。
            </p>
            <p>
              列头与列内容同向。数字列若必须左对齐，同时写 <code>align: &quot;left&quot;</code> 与非空 <code>alignOverrideReason</code>，单元格再显式传 <code>align=&quot;left&quot;</code>。只改样式、不写原因，会在控制台警告，并标上 <code>data-forge-align-violation</code>。把 <code>CellNumber</code> 放进未声明 <code>valueKind: &quot;number&quot;</code> 的列，列头仍靠左，运行时同样会警告。
            </p>
            <p>
              本批只交付 core 对齐 API、<code>/cases/table</code> 和本页说明。存量模板页与 AideUI Starter <code>/ref</code> 留到下一批，不在本页扫改。图表轴、KPI 大数字、表单控件内的数字不套用这条规则。
            </p>
          </div>
        </SubSection>
        <SubSection title="列定义" stack>
          <CodeBlock code={CODE_COLUMN_ALIGN} />
        </SubSection>
      </Section>

      <Section title="用法" description="从一张带勾选和分页的订单表开始。">
        <SubSection title="导入" stack>
          <CodeBlock code={CODE_IMPORT} />
        </SubSection>
        <SubSection title="最小示例" stack>
          <DocExample
            id="datatable"
            title="DataTable"
            summary="勾选订单后排序、翻页，选中状态跟随订单号。下方代码保留选择和分页的最小实现。"
            code={CODE_DATATABLE_USAGE}
            minHeight={480}
          >
            <div className="w-full overflow-x-auto">
              <OrderTableDemo />
            </div>
          </DocExample>
        </SubSection>
      </Section>

      <Section title="电子表格" description="拖动或按住 Shift 配合方向键选区，双击或按 Enter 编辑，Esc 取消。支持复制和粘贴多行多列，Ctrl 或 ⌘ 加 Z 撤销，再按住 Shift 可重做。">
        <DocExample id="spreadsheettable" title="SpreadsheetTable" summary="在列标题上排序，勾选跟随原行。粘贴从选区左上角开始，自动补行，超出列数的内容会忽略。"
          code={CODE_SHEET} minHeight={450}>
          <SpreadsheetDemo />
        </DocExample>
        <p className="text-sm text-fg-grey-800">headers 定义固定列，defaultRows 仅在初始化时读取。renderCell 可定制展示内容，复制时保留原文。onChange 返回最新的二维文本数组。最多可撤销 50 次操作。</p>
      </Section>

      <Section title="例子" description="表头、十四种单元格和宽表各留一个。">
        <ExampleGrid>
          <DocExample id="headercell" title="Header Cell" summary="表头同时放勾选框、前置图标、列名和排序。" code={CODE_HEADER_CELL} minHeight={120}>
            <div className="w-56">
              <TableCell
                variant="header"
                checkbox
                leadIcon={<CardBold size={20} color="var(--fg-grey-500)" />}
                sortable
              >
                商品
              </TableCell>
            </div>
          </DocExample>

          <DocExample id="regtext" title="1 · Reg Text" summary="主文本、辅助说明和带副标题的两行文字。" code={CODE_REG_TEXT} minHeight={220}>
            <div className="flex flex-col items-stretch gap-3 w-full max-w-md">
              <CellPreviewRow><CellText>项目概览</CellText></CellPreviewRow>
              <CellPreviewRow><CellMuted>补充说明</CellMuted></CellPreviewRow>
              <CellPreviewRow><CellTextSubtitle title="项目概览" subtitle="补充说明" /></CellPreviewRow>
            </div>
          </DocExample>

          <DocExample id="squareimg" title="2 · Square Img" summary="方形缩略图配标题和副标题，适合商品和封面。" code={CODE_SQUARE_IMG} minHeight={140}>
            <div className="flex flex-col items-stretch gap-3 w-full max-w-md">
              <CellPreviewRow>
                <CellImageText src={asset("/images/stat-card.png")} title="手工收纳包" subtitle="另有 3 件商品" />
              </CellPreviewRow>
            </div>
          </DocExample>

          <DocExample id="circleimg" apiId="squareimg" title="3 · Circle Img" summary="圆形缩略图配标题和副标题，适合国旗和头像。" code={CODE_CIRCLE_IMG} minHeight={140}>
            <div className="flex flex-col items-stretch gap-3 w-full max-w-md">
              <CellPreviewRow>
                <CellImageText src={asset("/images/stat-card.png")} title="澳大利亚" subtitle="ilahmbudi@mail.co..." rounded="full" />
              </CellPreviewRow>
            </div>
          </DocExample>

          <DocExample id="user" apiId="datatable" title="4 · User" summary="头像、姓名和邮箱排成成员列。" code={CODE_USER} minHeight={140}>
            <div className="flex flex-col items-stretch gap-3 w-full max-w-md">
              <CellPreviewRow>
                <div className="flex items-center gap-2">
                  <Avatar initials="IB" color="blue" size="md" />
                  <div className="flex flex-col">
                    <span className="text-fg-black text-sm font-semibold">李文</span>
                    <span className="text-fg-grey-700 text-xs">ilahmbudi@mail.co...</span>
                  </div>
                </div>
              </CellPreviewRow>
            </div>
          </DocExample>

          <DocExample id="usergroup" title="5 · User Group" summary="头像组末尾标出其余人数。成员用状态点，助手用像素标记，工作区用圆角方形。" code={CODE_USER_GROUP} minHeight={140}>
            <div className="w-full max-w-sm space-y-3 text-sm text-fg-black">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fg-grey-100 pb-3">
                <strong>发布 4.2</strong>
                <AvatarGroup max={3} overflowCount={125}>
                  <Avatar src="/images/blocks/people/lin-yue.jpg" alt="林悦" size="sm" />
                  <Avatar mark="101111101" alt="分诊助手" size="sm" />
                  <Avatar initials="JW" color="purple" size="sm" />
                  <Avatar initials="PR" color="red" size="sm" />
                </AvatarGroup>
              </div>
              <div className="flex items-center gap-3">
                <Avatar src="/images/blocks/people/lin-yue.jpg" status="online" size="sm" />
                <div>林悦<p className="text-xs text-fg-grey-800">在线 · 设计负责人</p></div>
              </div>
              <div className="flex items-center gap-3">
                <Avatar initials="JW" status="away" color="purple" size="sm" />
                <div>Jonas Weber<p className="text-xs text-fg-grey-800">暂离 · 评审 #482</p></div>
              </div>
              <div className="flex items-center gap-3">
                <Avatar initials="PR" status="busy" color="red" size="sm" />
                <div>Priya Raman<p className="text-xs text-fg-grey-800">忙碌 · 通话中</p></div>
              </div>
              <div className="flex items-center gap-3">
                <Avatar initials="CM" status="offline" size="sm" />
                <div>Chris Moore<p className="text-xs text-fg-grey-800">离线 · 昨日加入</p></div>
              </div>
              <div className="flex items-center gap-3">
                <Avatar mark="101111101" size="sm" />
                <div>分诊助手<p className="text-xs text-fg-grey-800">正在汇总 54 条工单</p></div>
              </div>
              <div className="flex items-center gap-3">
                <Avatar initials="N" shape="square" color="blue" size="sm" />
                <div>Northwind<p className="text-xs text-fg-grey-800">工作区 · 24 位成员</p></div>
              </div>
            </div>
          </DocExample>

          <DocExample id="badge" apiId="datatable" title="6 · Badge (Circle Icon + Text)" summary="圆形图标配分类名称和说明。" code={CODE_BADGE} minHeight={140}>
            <div className="flex flex-col items-stretch gap-3 w-full max-w-md">
              <CellPreviewRow>
                <div className="flex items-center gap-2">
                  <CircleIcon color="green" size="sm"><CheckCircleLinear size={14} color="var(--fg-green-500)" /></CircleIcon>
                  <div className="flex flex-col">
                    <span className="text-fg-black text-sm font-semibold">项目名称</span>
                    <span className="text-fg-grey-700 text-xs">ilahmbudi@mail.co...</span>
                  </div>
                </div>
              </CellPreviewRow>
            </div>
          </DocExample>

          <DocExample id="files" title="7 · Files" summary="按扩展名显示文件图标、文件名和大小。" code={CODE_FILES} minHeight={220}>
            <div className="flex flex-col items-stretch gap-3 w-full max-w-md">
              <CellPreviewRow><CellFile name="annual-report.xlsx" size="400 kb" /></CellPreviewRow>
              <CellPreviewRow><CellFile name="deck.pptx" size="400 kb" /></CellPreviewRow>
              <CellPreviewRow><CellFile name="cover.png" /></CellPreviewRow>
            </div>
          </DocExample>

          <DocExample
            id="numbers"
            title="8 · Numbers"
            summary="金额、数量、单价、百分比默认右对齐，可带方向箭头或涨跌徽章。"
            code={`${CODE_NUMBERS}\n\n${CODE_PROGRESS_USAGE}`}
            minHeight={260}
          >
            <div className="flex flex-col items-stretch gap-3 w-full max-w-md">
              <CellPreviewRow><CellNumber value="$400" trend="up" /></CellPreviewRow>
              <CellPreviewRow><CellNumber value="$400" badge="+10%" badgeColor="green" /></CellPreviewRow>
              <div className="flex flex-wrap items-center gap-2">
                <ProgressBadge label="+12%" color="green" />
                <ProgressBadge label="-5%" color="red" />
                <ProgressBadge label="0%" color="grey" />
              </div>
            </div>
          </DocExample>

          <DocExample id="label" title="9 · Label Badge" summary="浅底描边的状态标签，实心样式用白字胶囊。" code={CODE_LABEL_BADGE} minHeight={120}>
            <StatusBadge label="示例文本" color="blue" />
          </DocExample>

          <DocExample id="statusdot" title="10 · Status Dot" summary="圆点和文字表示在线、审核这类状态。" code={CODE_STATUS_DOT} minHeight={120}>
            <div className="flex flex-col items-stretch gap-3 w-full max-w-md">
              <CellPreviewRow><CellStatusDot label="Text" color="blue" /></CellPreviewRow>
            </div>
          </DocExample>

          <DocExample id="progressbar" title="11 · Progress Bar" summary="数值、进度条和百分比放在同一格。" code={CODE_PROGRESS_BAR} minHeight={120}>
            <div className="flex flex-col items-stretch gap-3 w-full max-w-sm">
              <CellPreviewRow><CellProgressBar value="$400" percent={45} color="blue" /></CellPreviewRow>
            </div>
          </DocExample>

          <DocExample id="codecell" title="12 · Code" summary="用单行编号显示订单或记录号。" code={CODE_CODE_CELL} minHeight={120}>
            <div className="flex flex-col items-stretch gap-3 w-full max-w-md">
              <CellPreviewRow><CellCode code="#302012" /></CellPreviewRow>
            </div>
          </DocExample>

          <DocExample id="action" title="13 · Action" summary="图标按钮、更多菜单和行内链接都能放进行末。" code={CODE_ACTION} minHeight={260}>
            <div className="flex flex-col items-stretch gap-3 w-full max-w-lg">
              <CellPreviewRow>
                <CellActions actions={["mail", "phone", "chat", "eye", "pen", "trash"]} />
              </CellPreviewRow>
              <CellPreviewRow><CellKebabMenu /></CellPreviewRow>
              <CellPreviewRow>
                <div className="flex items-center gap-3">
                  <CellLink label="链接" color="green" />
                  <CellLink label="链接" color="red" />
                </div>
              </CellPreviewRow>
            </div>
          </DocExample>

          <DocExample id="rating" title="14 · Rating" summary="星星和分值组成评分列。" code={CODE_RATING} minHeight={120}>
            <div className="flex flex-col items-stretch gap-3 w-full max-w-md">
              <CellPreviewRow><CellRating score="5.0" /></CellPreviewRow>
            </div>
          </DocExample>
        </ExampleGrid>

        <DocExample
          id="fullwidthtable"
          title="FullWidthTable"
          summary="在表头切换每页行数，页码随之重置。示例代码聚焦行数切换、选择和分页。"
          code={CODE_FULLWIDTH_USAGE}
          minHeight={520}
        >
          <div className="w-full overflow-x-auto">
            <OrderTableDemo wide />
          </div>
        </DocExample>
      </Section>

      <TableKitExamples />

      <Section title="API" description="有独立字段的单元格单独列表。">
        <ApiBlock id="columndef" title="ColumnDef" rows={COLUMN_DEF_PROPS} />
        <ApiBlock id="datatable" title="DataTable" rows={DATATABLE_PROPS} />
        <ApiBlock id="spreadsheettable" title="SpreadsheetTable" rows={[
          { attr: "title", type: "string", defaultValue: "—", description: "表格标题。" },
          { attr: "headers", type: "readonly string[]", defaultValue: "—", description: "固定的列标题，按数组顺序排列。" },
          { attr: "defaultRows", type: "readonly (readonly string[])[]", defaultValue: "—", description: "初始文本数据。缺失的单元格填为空字符串。" },
          { attr: "onChange", type: "(rows: string[][]) => void", defaultValue: "—", description: "编辑、排序、增行、撤销或重做后返回全部行。" },
          { attr: "renderCell", type: "(value: string, column: number) => ReactNode", defaultValue: "—", description: "自定义非空单元格的展示，列下标从 0 开始。" },
          { attr: "locale", type: "'zh' | 'en'", defaultValue: "'zh'", description: "设置操作文案与排序语言。" },
        ]} />
        <ApiBlock id="fullwidthtable" title="FullWidthTable" rows={FULLWIDTH_PROPS} />
        <ApiBlock id="headercell" title="Header Cell" rows={HEADER_CELL_PROPS} />
        <ApiBlock id="regtext" title="1 · Reg Text" rows={REGTEXT_PROPS} />
        <ApiBlock id="squareimg" title="方形与圆形缩略图" rows={IMAGETEXT_PROPS} />
        <ApiBlock id="usergroup" title="5 · User Group" rows={USERGROUP_PROPS} />
        <ApiBlock id="files" title="7 · Files" rows={FILE_PROPS} />
        <ApiBlock id="numbers" title="8 · Numbers" rows={NUMBER_PROPS} />
        <ApiBlock id="progressbadge" title="涨跌徽章（ProgressBadge）" rows={PROGRESS_PROPS} />
        <ApiBlock id="label" title="9 · Label Badge" rows={STATUS_PROPS} />
        <ApiBlock id="statusdot" title="10 · Status Dot" rows={STATUS_DOT_PROPS} />
        <ApiBlock id="progressbar" title="11 · Progress Bar" rows={PROGRESS_BAR_PROPS} />
        <ApiBlock id="codecell" title="12 · Code" rows={CODE_CELL_PROPS} />
        <ApiBlock id="action" title="13 · Action" rows={ACTIONS_PROPS} />
        <ApiBlock id="rating" title="14 · Rating" rows={RATING_PROPS} />
      </Section>
    </div>
  );
}
