"use client";

import { useState, type Key } from "react";
import {
  Button,
  Grid,
  GridItem,
  DataTable,
  StreamingAnswer,
  ChatInputBar,
  OtpInput,
  CalendarCard,
  type ComposerStatus,
  type ColumnDef,
  type AppLayoutMenuSection,
} from "@aideui/core";
import { AppLayout } from "@aideui/core/components/layouts/app-layout";
import { BellBoldDuotone } from "@aideui/core/icons";
import { PageHeader } from "@aideui/core/components/ui/page-header";
import { LiquidTabs } from "@aideui/core/components/ui/liquid-tabs";
import { AddMember } from "@aideui/core/components/ui/add-member";
import { AgentTree, AgentLanes } from "@aideui/core/components/ui/agent/agent-observe";
import { DecisionPipeline, DecisionTable } from "@aideui/core/components/ui/agent/decision-playback";

type Row = {
  id: string;
  name: string;
};

const rows: Row[] = [
  { id: "dataset-a", name: "客服知识库" },
  { id: "dataset-b", name: "信贷制度评测集" },
];

const columns: ColumnDef<Row>[] = [
  {
    key: "name",
    header: "数据集",
    render: (row) => <span>{row.name}</span>,
  },
];

const menuSections: AppLayoutMenuSection[] = [
  { label: "工作区", items: [{ label: "数据集", href: "/" }] },
  { label: "智能体", items: [{ label: "智能体", href: "/agents" }] },
  { label: "平台", items: [{ label: "设置", href: "/settings" }] },
];

export default function Home() {
  const [selectedRowKeys, setSelectedRowKeys] = useState<Set<Key>>(new Set());
  const [promptStatus, setPromptStatus] = useState<ComposerStatus>("running");

  return (
    <AppLayout
      profilePosition="sidebar"
      pageTitle="真实包消费"
      menuSections={menuSections}
      hideSidebarWidgets
    >
      <main className="min-h-screen bg-fg-grey-50 p-6">
        <div className="mx-auto flex max-w-4xl flex-col gap-5 rounded-card bg-white p-5">
          <PageHeader
            variant="title"
            title="AideUI Core tarball consumer"
            showBackButton={false}
            showDatePicker={false}
            showFilters={false}
            showKebab={false}
            showFavorite={false}
            askAi={{ onSend: async () => ({ text: "Ask AI consumer response", links: [{ label: "返回首页", href: "/" }] }) }}
            primaryAction={{ label: "新建" }}
          />
          <AgentTree root={{ id: "review", name: "Consumer reviewer", status: "done" }} />
          <AgentLanes
            title="Consumer lanes"
            lanes={[{ id: "review", name: "Review" }]}
            blocks={[{ id: "check", laneId: "review", title: "Check", status: "done", start: 0, end: 100 }]}
            now={100}
          />
          <DecisionPipeline
            title="Consumer pipeline"
            autoPlay={false}
            runs={[{ input: "Request", calls: [{ label: "Review", question: "Ready?", value: "Yes", durationMs: 100, costUsd: 0 }], result: "Ready" }]}
          />
          <DecisionTable
            title="Consumer rules"
            request="Review"
            showResult
            inputs={[{ label: "State", value: "ready" }]}
            rules={[{ conditions: [["ready"]], output: "Pass", next: "Complete" }]}
          />
          <Grid columns={{ base: 1, md: 12 }} gap={{ base: 8, lg: 24 }}>
            <GridItem span={{ base: "full", md: 8 }}><Button color="purple" iconLeft={<BellBoldDuotone aria-label="AideUI Solar icon" />}>根入口组件</Button></GridItem>
            <GridItem span={{ base: "full", md: 4 }}>Grid consumer</GridItem>
          </Grid>
          <DataTable
            columns={columns}
            rows={rows}
            showCheckbox
            getRowKey={(row) => row.id}
            selectedRowKeys={selectedRowKeys}
            onSelectedRowKeysChange={setSelectedRowKeys}
          />
          <StreamingAnswer text={"## Streaming consumer\n\n中文与 **Markdown** 随 Core 安装。"} format="markdown" />
          <ChatInputBar multiline sendOnEnter status={promptStatus} onStop={() => setPromptStatus("idle")} stopLabel="Stop consumer task" />
          <OtpInput inputLabel="Consumer passcode" />
          <CalendarCard defaultDate={new Date(2026, 9, 12)} />
          <CalendarCard size="compact" variant="plain" color="blue" defaultDate={new Date(2026, 9, 12)} />
          <LiquidTabs tabs={[{ id: "consumer", label: "Consumer notifications", items: [] }]} />
          <AddMember members={[{ id: "member", name: "Consumer member" }]} defaultOpen />
        </div>
      </main>
    </AppLayout>
  );
}
