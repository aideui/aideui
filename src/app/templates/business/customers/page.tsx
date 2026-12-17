"use client";

import { downloadCsv } from "../../_shared/download-csv";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Avatar,
  AvatarGroup,
  Button,
  CellActions,
  ConfirmationDialog,
  CellImageText,
  DataTable,
  DonutChart,
  Grid,
  Modal,
  SmoothLineChart,
  StatusBadge,
  TextField,
  Toolbar,
  ToolbarActions,
  ToolbarPillTabs,
  ToolbarSearchInput,
  useToast,
  ToastProvider,
  type ColumnDef,
} from "@aideui/core";
import { CheckCircleBoldDuotone, UserBoldDuotone, WalletMoneyBoldDuotone } from "@aideui/core/icons";
import { CrmMetricCard } from "@/blocks/crm-summary/crm-summary";
import { useLocalList } from "../../_shared/use-local-list";
import { BASE, BusinessShell } from "../_chrome";
import { CUSTOMERS, stageColor, wan, type CustomerStage } from "../_data";
import { createCustomer, customerNameError, deleteCustomer, phoneError, useCustomerRecords, type CustomerRecord } from "../_records";

const STAGES: Array<CustomerStage | "全部"> = ["全部", "签约", "续约中", "试用", "流失风险"];
const EMPTY_DRAFT = { name: "", contact: "", phone: "" };

export default function CustomersPage() {
  return (
    <ToastProvider>
      <CustomersContent />
    </ToastProvider>
  );
}

function CustomersContent() {
  const router = useRouter();
  const { toast } = useToast();
  const rows = useCustomerRecords();
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<(typeof STAGES)[number]>("全部");
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const deleting = rows.find(row => row.id === deletingId);
  const [draft, setDraft] = useState(EMPTY_DRAFT);

  const { table, filtered, selectedItems, size, resetFilters } = useLocalList(rows, {
    sortBy: {},
    filter: (row) => (stage === "全部" || row.stage === stage) && (!query || `${row.name}${row.contact.name ?? ""}${row.industry ?? ""}`.includes(query)),
  });
  // Retain visible IDs only, even when their positions change.
  const changeQuery = (update: () => void) => {
    update();
    table.onPageChange(1);
  };
  const pageStart = (table.currentPage - 1) * size;
  const paginationLabel = filtered.length ? `第 ${pageStart + 1}-${pageStart + table.rows.length} 家，共 ${filtered.length} 家客户` : "共 0 家客户";

  const exportRows = selectedItems.length ? selectedItems : filtered;
  const exportAction = exportRows.length ? {
    label: selectedItems.length ? `导出选中（${selectedItems.length}）` : "导出筛选结果",
    onClick: () => downloadCsv("customers.csv", exportRows.map(row => ({
      编号: row.id, 客户: row.name, 行业: row.industry, 地区: row.region, 联系人: row.contact.name,
      手机: row.contact.phone, 邮箱: row.contact.email, 方案: row.plan, 年费: row.annualFee, 阶段: row.stage, 负责人: row.owner.name,
    }))),
  } : undefined;

  const columns: ColumnDef<CustomerRecord>[] = [
    {
      key: "name",
      header: "客户",
      minWidth: 220,
      render: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-fg-black">{row.name}</span>
          <span className="text-xs text-fg-grey-700">{[row.industry, row.region].filter(Boolean).join(" · ") || "行业、地区待补充"}</span>
        </div>
      ),
    },
    {
      key: "contact",
      header: "联系人",
      minWidth: 200,
      render: (row) =>
        row.contact.avatar && row.contact.name ? (
          <CellImageText src={row.contact.avatar} title={row.contact.name} subtitle={row.contact.title ?? undefined} rounded="full" />
        ) : (
          <div className="flex items-center gap-2">
            <Avatar alt={row.contact.name ?? ""} initials={row.contact.name ? undefined : "?"} size="md" />
            <div className="flex flex-col">
              <span className={row.contact.name ? "text-fg-black" : "text-fg-grey-700"}>{row.contact.name ?? "联系人待补充"}</span>
              {row.contact.phone && <span className="text-xs text-fg-grey-700">{row.contact.phone}</span>}
            </div>
          </div>
        ),
    },
    { key: "plan", header: "方案", minWidth: 160, render: (row) => row.plan ?? <span className="text-fg-grey-700">待定</span> },
    { key: "fee", header: "年费", valueKind: "number", render: (row) => (row.annualFee === null ? <span className="text-fg-grey-700">—</span> : wan(row.annualFee)) },
    {
      key: "health",
      header: "健康度",
      valueKind: "number",
      render: (row) =>
        row.health === null ? (
          <span className="text-fg-grey-700">—</span>
        ) : (
          <span className={row.health < 60 ? "font-medium text-fg-red" : "text-fg-black"}>{row.health}</span>
        ),
    },
    { key: "owner", header: "负责人", minWidth: 120, render: (row) => <CellImageText src={row.owner.avatar} title={row.owner.name} rounded="full" /> },
    { key: "stage", header: "阶段", width: "w-[110px]", render: (row) => <StatusBadge label={row.stage} color={stageColor[row.stage]} /> },
    {
      key: "actions",
      header: "",
      width: "w-[96px]",
      hideable: false,
      render: (row) => (
        <CellActions showKebab={false}
          actions={["eye", "trash"]}
          onAction={(action) => {
            if (action === "eye") router.push(`${BASE}/customers/${row.id}`);
            if (action === "trash") setDeletingId(row.id);
          }}
        />
      ),
    },
  ];

  const nameError = draft.name.trim() ? customerNameError(draft.name) : null;
  const draftPhoneError = phoneError(draft.phone);
  const canCreate = Boolean(draft.name.trim()) && !nameError && !draftPhoneError;

  const create = () => {
    const result = createCustomer(draft);
    if (!result.ok) {
      toast({ title: result.error, status: "error" });
      return;
    }
    setCreating(false);
    setDraft(EMPTY_DRAFT);
    setQuery("");
    setStage("全部");
    resetFilters();
    toast({ title: `客户 ${result.value.name} 已创建`, status: "success" });
  };

  return (
    <BusinessShell title="客户" secondaryAction={exportAction} primaryAction={{ label: "新建客户", onClick: () => { setDraft(EMPTY_DRAFT); setCreating(true); } }}>
      <div className="flex flex-col gap-5">
        <Grid columns={{ base: 1, lg: 3 }}>
          <CrmMetricCard
            title="客户总数"
            date="截至今天"
            value={String(rows.length + 1634)}
            trend="3.1%"
            note="本月新增 48 家"
            icon={<UserBoldDuotone size={20} />}
            iconClassName="bg-fg-blue-100 text-fg-blue-500"
            footer={
              <AvatarGroup>
                {CUSTOMERS.slice(0, 4).map((customer) => (
                  <Avatar key={customer.id} src={customer.contact.avatar} alt={customer.contact.name} size="md" />
                ))}
              </AvatarGroup>
            }
          />
          <CrmMetricCard
            title="年度合同额"
            date="2026 年"
            value="¥1,042 万"
            trend="24.5%"
            note="较去年同期"
            icon={<WalletMoneyBoldDuotone size={20} />}
            iconClassName="bg-fg-green-100 text-fg-green-500"
            footer={<SmoothLineChart series={[{ data: [62, 68, 71, 69, 78, 84, 88, 86, 95, 101, 112, 128], color: "var(--fg-green-500)", fillArea: true }]} height="h-16" yDomain={[50, 135]} />}
          />
          <CrmMetricCard
            title="续约率"
            date="近 12 个月"
            value="94.6%"
            trend="0.4%"
            trendDirection="down"
            note="3 家待续约"
            icon={<CheckCircleBoldDuotone size={20} />}
            iconClassName="bg-fg-yellow-50 text-fg-yellow-700"
            footer={
              <div className="w-20">
                <DonutChart segments={[{ value: 94.6, color: "var(--fg-blue-500)" }]} trackColor="var(--fg-grey-200)" size="sm" />
              </div>
            }
          />
        </Grid>
        <Toolbar
          className="flex-col gap-4 lg:flex-row lg:items-center"
          left={<ToolbarSearchInput placeholder="搜索客户、联系人或行业" value={query} onChange={(value) => changeQuery(() => setQuery(value))} />}
          right={
            <ToolbarActions>
              <ToolbarPillTabs color="blue" tabs={STAGES.map((item) => ({ label: item, active: item === stage }))} onChange={(index) => changeQuery(() => setStage(STAGES[index]))} />
            </ToolbarActions>
          }
        />
        <DataTable<CustomerRecord>
          columns={columns}
          {...table}
          color="blue"
          paginationLabel={paginationLabel}
          emptyState={
            <div className="flex flex-col items-center gap-3 py-10 text-sm text-fg-grey-700">
              没有符合条件的客户
              <Button size="sm" variant="tertiary" onClick={() => { setQuery(""); setStage("全部"); resetFilters(); }}>
                清空条件
              </Button>
            </div>
          }
        />
      </div>
      <ConfirmationDialog
        open={!!deleting}
        onOpenChange={open => { if (!open) setDeletingId(null); }}
        title="删除客户？"
        description={deleting ? `将删除「${deleting.name}」。相关合同和工单将保留，客户会显示为已删除。` : ""}
        color="red"
        confirmLabel="删除"
        cancelLabel="取消"
        onCancel={() => setDeletingId(null)}
        onConfirm={() => {
          if (deleting && deleteCustomer(deleting.id)) toast({ title: `已删除 ${deleting.name}`, status: "success" });
          setDeletingId(null);
        }}
      />
      <Modal
        open={creating}
        onOpenChange={setCreating}
        title="新建客户"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="tertiary" onClick={() => setCreating(false)}>
              取消
            </Button>
            <Button onClick={create} disabled={!canCreate}>
              创建
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <TextField
            label="客户名称"
            placeholder="例如：华东电网研究院"
            value={draft.name}
            state={nameError ? "error" : undefined}
            errorMessage={nameError ?? undefined}
            onChange={(value) => setDraft((previous) => ({ ...previous, name: value }))}
          />
          <TextField label="联系人" placeholder="姓名（可稍后补充）" value={draft.contact} onChange={(value) => setDraft((previous) => ({ ...previous, contact: value }))} />
          <TextField
            label="联系电话"
            placeholder="手机号（可稍后补充）"
            value={draft.phone}
            state={draftPhoneError ? "error" : undefined}
            errorMessage={draftPhoneError ?? undefined}
            onChange={(value) => setDraft((previous) => ({ ...previous, phone: value }))}
          />
        </div>
      </Modal>
    </BusinessShell>
  );
}
