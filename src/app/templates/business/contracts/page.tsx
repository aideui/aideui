"use client";

import { downloadCsv } from "../../_shared/download-csv";

import { Suspense, useState, type Key } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Button,
  CellActions,
  CellImageText,
  Combobox,
  DataTable,
  Grid,
  Modal,
  StatCard,
  StatusBadge,
  TextField,
  ToastProvider,
  Toolbar,
  ToolbarActions,
  ToolbarPillTabs,
  ToolbarSearchInput,
  useToast,
  type ColumnDef,
} from "@aideui/core";
import { BillCheckBoldDuotone, ClockCircleBoldDuotone, DocumentBoldDuotone, WalletMoneyBoldDuotone } from "@aideui/core/icons";
import { useLocalList } from "../../_shared/use-local-list";
import { BASE, BusinessShell } from "../_chrome";
import { contractStatusColor, wan, yuan, type ContractStatus } from "../_data";
import { createContract, findCustomer, parseAmount, useContractRecords, useCustomerRecords, type ContractRecord } from "../_records";

const FILTERS: Array<ContractStatus | "全部"> = ["全部", "审批中", "执行中", "待回款", "已完成", "已退回"];

export default function ContractsPage() {
  return (
    <ToastProvider>
      <Suspense fallback={null}>
        <ContractsContent />
      </Suspense>
    </ToastProvider>
  );
}

function ContractsContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();
  const rows = useContractRecords();
  const customers = useCustomerRecords();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("全部");
  const [creating, setCreating] = useState(params.get("new") === "1");
  const [draft, setDraft] = useState(() => {
    const ids = params.getAll("customer");
    const requested = ids.length === 1 ? ids[0] : null;
    return { customerId: requested && findCustomer(customers, requested) ? requested : null, title: "", amount: "" };
  });

  const customerName = (row: ContractRecord) => findCustomer(customers, row.customerId)?.name;
  const { table, filtered, selectedItems, size, clearSelection, resetFilters } = useLocalList(rows, {
    sortBy: {},
    filter: (row) => (filter === "全部" || row.status === filter) && (!query || `${row.id}${row.title}${customerName(row) ?? ""}`.includes(query)),
  });
  // Selection is dropped whenever the query changes, so hidden rows can never come back selected.
  const changeQuery = (update: () => void) => {
    update();
    resetFilters();
  };
  const selectedOnPage = table.rows.filter((row) => table.selectedRowKeys.has(row.id));
  const pageStart = (table.currentPage - 1) * size;
  const paginationLabel = filtered.length ? `第 ${pageStart + 1}-${pageStart + table.rows.length} 份，共 ${filtered.length} 份` : "共 0 份";
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  const received = rows.reduce((sum, row) => sum + row.received, 0);

  const completed = rows.filter(row => row.status === "已完成");
  const exportRows = selectedItems.length ? selectedItems : filtered;
  const exportAction = exportRows.length ? {
    label: selectedItems.length ? `导出选中（${selectedItems.length}）` : "导出筛选结果",
    onClick: () => downloadCsv("contracts.csv", exportRows.map(row => ({
      合同编号: row.id, 合同: row.title, 客户: findCustomer(customers, row.customerId)?.name ?? "客户已删除",
      金额: row.amount, 已回款: row.received, 负责人: row.owner.name, 签订日期: row.signedAt, 状态: row.status,
    }))),
  } : undefined;

  const columns: ColumnDef<ContractRecord>[] = [
    { key: "id", header: "合同编号", valueKind: "identifier", width: "w-[140px]", render: (row) => <span className="text-fg-grey-700">{row.id}</span> },
    {
      key: "title",
      header: "合同",
      minWidth: 240,
      render: (row) => {
        const name = customerName(row);
        return (
          <div className="flex flex-col">
            <span className="font-medium text-fg-black">{row.title}</span>
            <span className={name ? "text-xs text-fg-grey-700" : "text-xs text-fg-yellow-700"}>{name ?? "客户已删除"}</span>
          </div>
        );
      },
    },
    { key: "owner", header: "负责人", minWidth: 120, render: (row) => <CellImageText src={row.owner.avatar} title={row.owner.name} rounded="full" /> },
    { key: "signed", header: "签订日期", valueKind: "identifier", render: (row) => row.signedAt },
    { key: "amount", header: "金额", valueKind: "number", render: (row) => yuan(row.amount) },
    {
      key: "progress",
      header: "回款进度",
      minWidth: 160,
      render: (row) => {
        const percent = row.amount > 0 ? Math.round((row.received / row.amount) * 100) : 0;
        return (
          <div className="flex items-center gap-3">
            <span className="h-1.5 w-24 overflow-hidden rounded-full bg-fg-grey-100">
              <span className="block h-full rounded-full bg-fg-blue-500" style={{ width: `${percent}%` }} />
            </span>
            <span className="text-xs tabular-nums text-fg-grey-700">{percent}%</span>
          </div>
        );
      },
    },
    { key: "status", header: "状态", width: "w-[110px]", render: (row) => <StatusBadge label={row.status} color={contractStatusColor[row.status]} /> },
    { key: "actions", header: "", width: "w-[72px]", hideable: false, render: (row) => <CellActions showKebab={false} actions={["eye"]} onAction={() => router.push(`${BASE}/contracts/${row.id}`)} /> },
  ];

  const customerOptions = customers.map((customer) => ({
    value: customer.id,
    label: customer.name,
    description: [customer.industry, customer.region].filter(Boolean).join(" · ") || undefined,
  }));
  const selectedCustomerId = draft.customerId && findCustomer(customers, draft.customerId) ? draft.customerId : null;
  const amountValue = parseAmount(draft.amount);
  const canCreate = Boolean(selectedCustomerId) && Boolean(draft.title.trim()) && amountValue !== null;

  const create = () => {
    const result = createContract({ ...draft, customerId: selectedCustomerId });
    if (!result.ok) {
      toast({ title: result.error, status: "error" });
      return;
    }
    setCreating(false);
    changeQuery(() => { setQuery(""); setFilter("全部"); });
    setDraft({ customerId: null, title: "", amount: "" });
    toast({ title: `合同 ${result.value.id} 已加入演示审批列表`, status: "success" });
  };

  return (
    <BusinessShell title="合同" secondaryAction={exportAction} primaryAction={{ label: "新建合同", onClick: () => { setDraft({ customerId: null, title: "", amount: "" }); setCreating(true); } }}>
      <div className="flex flex-col gap-5">
        <Grid columns={{ base: 1, sm: 2, lg: 4 }}>
          <StatCard width="full" density="compact" theme="white" size="wide" title="合同总额" value={wan(total)} trend="24.5%" subtitle={`${rows.length} 份合同`} icon={<DocumentBoldDuotone size={18} />} />
          <StatCard width="full" density="compact" theme="white" size="wide" title="已回款" value={wan(received)} trend="18.1%" subtitle={`回款率 ${total > 0 ? Math.round((received / total) * 100) : 0}%`} icon={<WalletMoneyBoldDuotone size={18} />} />
          <StatCard width="full" density="compact" theme="white" size="wide" title="审批中" value={String(rows.filter((row) => row.status === "审批中").length)} subtitle="平均审批 1.6 天" icon={<ClockCircleBoldDuotone size={18} />} />
          <StatCard width="full" density="compact" theme="white" size="wide" title="已完成" value={String(completed.length)} subtitle={`合计 ${wan(completed.reduce((sum, row) => sum + row.amount, 0))}`} icon={<BillCheckBoldDuotone size={18} />} />
        </Grid>
        <Toolbar
          className="flex-col gap-4 lg:flex-row lg:items-center"
          left={<ToolbarSearchInput placeholder="搜索合同编号、名称或客户" value={query} onChange={(value) => changeQuery(() => setQuery(value))} />}
          right={
            <ToolbarActions>
              <ToolbarPillTabs color="blue" tabs={FILTERS.map((item) => ({ label: item, active: item === filter }))} onChange={(index) => changeQuery(() => setFilter(FILTERS[index]))} />
            </ToolbarActions>
          }
        />
        {selectedItems.length > 0 && (
          <div className="flex items-center justify-between rounded-2xl bg-fg-blue-50 px-4 py-3 text-sm">
            <span className="text-fg-black">已选 {selectedItems.length} 份合同（本页 {selectedOnPage.length} 份）</span>
            <div className="flex gap-2">
              <Button size="sm" variant="tertiary" onClick={clearSelection}>
                取消选择
              </Button>
              <Button
                size="sm"
                disabled={selectedOnPage.length === 0}
                onClick={() => {
                  const sentIds = new Set<Key>(selectedOnPage.map((row) => row.id));
                  toast({ title: `已模拟 ${sentIds.size} 份回款提醒，未实际发送`, status: "success" });
                  table.onSelectedRowKeysChange(new Set([...table.selectedRowKeys].filter((id) => !sentIds.has(id))));
                }}
              >
                模拟本页 {selectedOnPage.length} 份回款提醒
              </Button>
            </div>
          </div>
        )}
        <DataTable<ContractRecord>
          {...table}
          columns={columns}
          color="blue"
          paginationLabel={paginationLabel}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-10 text-sm text-fg-grey-700">
              没有符合条件的合同
              <Button size="sm" variant="tertiary" onClick={() => { setQuery(""); setFilter("全部"); resetFilters(); }}>
                清空条件
              </Button>
            </div>
          }
        />
      </div>
      <Modal
        open={creating}
        onOpenChange={setCreating}
        title="新建合同"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="tertiary" onClick={() => setCreating(false)}>
              取消
            </Button>
            <Button onClick={create} disabled={!canCreate}>
              提交审批
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <Combobox
            label="客户"
            placeholder="搜索并选择客户"
            emptyText="没有匹配的客户，请先在客户列表中新建"
            locale="zh"
            color="blue"
            options={customerOptions}
            value={selectedCustomerId}
            onChange={(value) => setDraft((previous) => ({ ...previous, customerId: value }))}
          />
          <TextField label="合同名称" placeholder="例如：数据集开发平台四期" value={draft.title} onChange={(value) => setDraft((previous) => ({ ...previous, title: value }))} />
          <TextField
            label="合同金额（元）"
            placeholder="0"
            inputMode="numeric"
            value={draft.amount}
            onChange={(value) => setDraft((previous) => ({ ...previous, amount: value }))}
          />
        </div>
      </Modal>
    </BusinessShell>
  );
}
