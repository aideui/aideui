"use client";

import { useMemo, useState } from "react";
import {
  Avatar,
  AvatarGroup,
  Button,
  CellActions,
  Combobox,
  Drawer,
  Modal,
  ProgressBar,
  StatusBadge,
  TextArea,
  TextField,
  ToastProvider,
  Toolbar,
  ToolbarActions,
  ToolbarPillTabs,
  ToolbarSearchInput,
  useToast,
} from "@aideui/core";
import { AddCircleLinear } from "@aideui/core/icons";
import { BusinessShell } from "../_chrome";
import { ticketStatusOrder, type Ticket, type TicketPriority, type TicketStatus } from "../_data";
import { addTicket, updateTicket, useTicketRecords, findCustomer, useCustomerRecords, type CustomerRecord } from "../_records";

const MAX_TICKET_TITLE = 60;
const STATUS_OPTIONS = ticketStatusOrder.map((status) => ({ value: status, label: status }));
const DEFAULT_SUMMARY = "新建工单，等待跟进处理。";

type TicketDraft = { title: string; customerId: string | null; status: TicketStatus };

const emptyDraft = (status: TicketStatus = "待处理"): TicketDraft => ({ title: "", customerId: null, status });

function nextTicketId(tickets: readonly Ticket[]) {
  const highest = Math.max(0, ...tickets.map((ticket) => Number(ticket.id.replace(/^GD-/, "")) || 0));
  return `GD-${highest + 1}`;
}

const PRIORITY_FILTERS: Array<TicketPriority | "全部"> = ["全部", "紧急", "高", "普通"];

const PROGRESS: Record<TicketStatus, number> = { 待处理: 10, 处理中: 50, 待确认: 85, 已关闭: 100 };

const PRIORITY_COLOR = { 紧急: "red", 高: "yellow", 普通: "green" } as const;

const SUMMARY: Record<string, string> = {
  "GD-3108": "开启单点登录后，部分账号登录成功却跳到空白页，需要排查回调地址。",
  "GD-3107": "导出 CSV 时缺少标注人和审核时间两列，影响客户月底对账。",
  "GD-3105": "新增的两个科室没有套用脱敏规则，病历号直接显示了出来。",
  "GD-3102": "客户希望按部门查看调用量和费用，用于内部分摊。",
  "GD-3099": "每天 8 点的定时任务偶尔不触发，日志里没有报错记录。",
  "GD-3094": "团队版追加 10 个席位，已开通并同步到账单。",
  "GD-3090": "扫描版 PDF 上传到知识库后，解析出来的文字是乱码。",
  "GD-3086": "试用期将满，客户申请再延长 14 天完成内部评估。",
};

export default function TicketsPage() {
  return (
    <ToastProvider>
      <TicketsBoard />
    </ToastProvider>
  );
}

function TicketsBoard() {
  const { toast } = useToast();
  const customers = useCustomerRecords();
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<TicketDraft>(emptyDraft);
  const [attempted, setAttempted] = useState(false);
  const tickets = useTicketRecords();
  const [priority, setPriority] = useState<(typeof PRIORITY_FILTERS)[number]>("全部");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [dragging, setDragging] = useState<string | null>(null);
  const visible = useMemo(() => tickets.filter((ticket) => (priority === "全部" || ticket.priority === priority) && (!query || `${ticket.id}${ticket.title}${findCustomer(customers, ticket.customerId)?.name ?? ""}`.includes(query))), [tickets, priority, query, customers]);
  const open = tickets.find((ticket) => ticket.id === openId);
  const openCustomer = open ? findCustomer(customers, open.customerId) : undefined;

  const selectedCustomerId = draft.customerId && findCustomer(customers, draft.customerId) ? draft.customerId : null;
  const trimmedTitle = draft.title.trim().replace(/\s+/g, " ");
  const titleError = !attempted ? undefined : !trimmedTitle ? "请输入工单标题" : trimmedTitle.length > MAX_TICKET_TITLE ? `标题不能超过 ${MAX_TICKET_TITLE} 个字` : undefined;
  const customerError = attempted && !selectedCustomerId ? "请选择客户" : undefined;
  const customerOptions = customers.map((customer) => ({ value: customer.id, label: customer.name, description: [customer.industry, customer.region].filter(Boolean).join(" · ") || undefined }));

  const openCreate = (status: TicketStatus = "待处理") => {
    setDraft(emptyDraft(status));
    setAttempted(false);
    setCreating(true);
  };

  const create = () => {
    setAttempted(true);
    const customer = selectedCustomerId ? findCustomer(customers, selectedCustomerId) : undefined;
    if (!customer || !trimmedTitle || trimmedTitle.length > MAX_TICKET_TITLE) return;
    const ticket: Ticket = { id: nextTicketId(tickets), customerId: customer.id, title: trimmedTitle, priority: "普通", status: draft.status, assignee: customer.owner, createdAt: "11-25 09:30" };
    if (!addTicket(ticket)) return;
    setReply("");
    setQuery("");
    setPriority("全部");
    setCreating(false);
    setOpenId(ticket.id);
    toast({ title: `工单 ${ticket.id} 已创建`, status: "success" });
  };

  const move = (id: string, status: TicketStatus) => {
    updateTicket(id, status);
  };

  return (
    <BusinessShell title="工单" primaryAction={{ label: "新建工单", onClick: () => openCreate() }}>
      <div className="flex flex-col gap-5">
        <Toolbar
          className="flex-col gap-4 lg:flex-row lg:items-center"
          left={<ToolbarSearchInput placeholder="搜索工单号、标题或客户" value={query} onChange={setQuery} />}
          right={
            <ToolbarActions>
              <ToolbarPillTabs color="blue" tabs={PRIORITY_FILTERS.map((item) => ({ label: item, active: item === priority }))} onChange={(index) => setPriority(PRIORITY_FILTERS[index])} />
            </ToolbarActions>
          }
        />
        {!visible.length && (query || priority !== "全部") && (
          <div className="flex items-center justify-center gap-3 text-sm text-fg-grey-700">
            没有匹配的工单
            <Button variant="tertiary" onClick={() => { setQuery(""); setPriority("全部"); }}>清空筛选</Button>
          </div>
        )}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4" onDragEnd={() => setDragging(null)}>
          {ticketStatusOrder.map((status) => {
            const items = visible.filter((ticket) => ticket.status === status);
            return (
              <section
                key={status}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => {
                  if (dragging && visible.some(ticket => ticket.id === dragging)) move(dragging, status);
                  setDragging(null);
                }}
                className="flex min-h-[420px] flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-fg-black">
                    {status} ({items.length})
                  </h3>
                  <Button variant="tertiary" aria-label={`在${status}里新建工单`} onClick={() => openCreate(status)}>
                    <AddCircleLinear size={18} />
                  </Button>
                </div>
                {items.map((ticket) => (
                  <TicketCard key={ticket.id} ticket={ticket} customer={findCustomer(customers, ticket.customerId)} onOpen={() => { setReply(""); setOpenId(ticket.id); }} onDragStart={() => setDragging(ticket.id)} />
                ))}
                {items.length === 0 && <p className="rounded-[20px] border border-dashed border-fg-grey-300 py-8 text-center text-sm text-fg-grey-500">拖动工单到这里</p>}
              </section>
            );
          })}
        </div>
      </div>
      <Drawer
        open={!!open}
        onOpenChange={(value) => !value && setOpenId(null)}
        title={open ? `${open.id} ${open.title}` : ""}
        footer={
          open && open.status !== "已关闭" ? (
            <div className="flex justify-end gap-3">
              <Button variant="tertiary" onClick={() => { move(open.id, "已关闭"); toast({ title: "工单已关闭", status: "success" }); setOpenId(null); }}>
                关闭工单
              </Button>
              <Button disabled={!reply.trim() || !openCustomer} onClick={() => { if (!updateTicket(open.id, "待确认", reply)) return; setReply(""); toast({ title: "已在演示中记录回复，未向外部发送", status: "success" }); }}>
                记录回复并转待确认
              </Button>
            </div>
          ) : undefined
        }
      >
        {open && (
          <div className="flex flex-col gap-5">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex flex-col gap-1"><dt className="text-xs text-fg-grey-700">客户</dt><dd className="font-medium">{openCustomer?.name ?? "客户已删除"}</dd></div>
              <div className="flex flex-col gap-1"><dt className="text-xs text-fg-grey-700">状态</dt><dd className="font-medium">{open.status}</dd></div>
              <div className="flex flex-col gap-1"><dt className="text-xs text-fg-grey-700">优先级</dt><dd className="font-medium">{open.priority}</dd></div>
              <div className="flex flex-col gap-1"><dt className="text-xs text-fg-grey-700">提交时间</dt><dd className="font-medium">{open.createdAt}</dd></div>
            </dl>
            <div className="flex flex-col gap-3 rounded-2xl bg-fg-grey-50 p-4 text-sm">
              <div className="flex items-center gap-2">
                <Avatar src={openCustomer?.contact.avatar ?? undefined} alt="" initials={openCustomer?.contact.name ? undefined : "?"} size="xs" />
                <span className="font-medium">{openCustomer ? (openCustomer.contact.name ?? "联系人待补充") : "客户已删除"}</span>
                <span className="text-xs text-fg-grey-700">{open.createdAt}</span>
              </div>
              <p className="text-fg-grey-900">{SUMMARY[open.id] ?? open.title}</p>
            </div>
            {open.replies?.map((value, index) => (
              <p className="whitespace-pre-wrap break-words rounded-xl bg-fg-blue-50 p-3 text-sm" key={index}>{value}</p>
            ))}
            {openCustomer && open.status !== "已关闭" && <TextArea label="回复记录（本地演示）" placeholder="说明原因和处理进展…" value={reply} onChange={setReply} rows={4} />}
          </div>
        )}
      </Drawer>
      <Modal
        open={creating}
        onOpenChange={setCreating}
        title="新建工单"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="tertiary" onClick={() => setCreating(false)}>
              取消
            </Button>
            <Button onClick={create}>创建工单</Button>
          </div>
        }
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            create();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing && event.target instanceof HTMLElement && event.target.closest("[data-ticket-title]")) {
              event.preventDefault();
              create();
            }
          }}
        >
          <div data-ticket-title>
            <TextField
              label="工单标题"
              placeholder="例如：导出报表缺少字段"
              value={draft.title}
              onChange={(value) => setDraft((previous) => ({ ...previous, title: value }))}
              state={titleError ? "error" : undefined}
              errorMessage={titleError}
            />
          </div>
          <Combobox
            label="客户"
            placeholder="搜索并选择客户"
            emptyText="没有匹配的客户"
            locale="zh"
            color="blue"
            options={customerOptions}
            value={selectedCustomerId}
            onChange={(value) => setDraft((previous) => ({ ...previous, customerId: value }))}
            state={customerError ? "error" : undefined}
            errorMessage={customerError}
          />
          <Combobox
            label="目标状态"
            locale="zh"
            color="blue"
            options={STATUS_OPTIONS}
            value={draft.status}
            onChange={(value) => value && setDraft((previous) => ({ ...previous, status: value as TicketStatus }))}
          />
        </form>
      </Modal>
    </BusinessShell>
  );
}

function TicketCard({ ticket, customer, onOpen, onDragStart }: { ticket: Ticket; customer: CustomerRecord | undefined; onOpen: () => void; onDragStart: () => void }) {
  const progress = PROGRESS[ticket.status];
  const color = ticket.overdue ? "red" : ticket.status === "已关闭" ? "green" : ticket.status === "待确认" ? "blue" : "yellow";
  return (
    <article draggable onDragStart={onDragStart} className="cursor-grab rounded-[20px] border border-fg-grey-200 bg-background p-4 active:cursor-grabbing">
      <div className="flex items-start justify-between">
        <StatusBadge label={ticket.priority} color={PRIORITY_COLOR[ticket.priority]} />
        <CellActions showKebab={false} actions={["pen"]} onAction={onOpen} />
      </div>
      <Button variant="unstyled" type="button" className="mt-3 text-left" onClick={onOpen}>
        <span className="text-xs text-fg-grey-500">{ticket.id}</span>
        <h4 className="text-lg font-semibold leading-6 text-fg-black">{ticket.title}</h4>
        <p className="mt-1 text-sm leading-5 text-fg-grey-500">{SUMMARY[ticket.id] ?? DEFAULT_SUMMARY}</p>
      </Button>
      <div className="mt-3">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="text-fg-grey-500">处理进度</span>
          <span className={`font-semibold ${ticket.overdue ? "text-fg-red" : ticket.status === "已关闭" ? "text-fg-green-500" : "text-fg-yellow-700"}`}>{ticket.overdue ? "已超时" : `${progress}%`}</span>
        </div>
        <ProgressBar value={progress} color={color} />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <AvatarGroup>
          <Avatar src={ticket.assignee.avatar} alt={ticket.assignee.name} size="sm" />
          {customer?.contact.avatar && <Avatar src={customer.contact.avatar} alt={customer.contact.name ?? ""} size="sm" />}
        </AvatarGroup>
        <span className="truncate pl-3 text-sm text-fg-grey-500">
          {customer?.name ?? "客户已删除"} · {ticket.createdAt}
        </span>
      </div>
    </article>
  );
}
