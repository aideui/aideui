"use client";

import type { ReactNode } from "react";
import { ChartSquareLinear, UserCheckLinear, WalletMoneyLinear } from "@aideui/core/icons";
import { Panel, ProgressBar, StatusBadge } from "@aideui/core";
import { CrmSurface, DetailLine } from "@/blocks/crm-summary/crm-summary";
import { saleStatusColor } from "../../_chrome";
import { SALE_PIPELINE as saleStages, type Sale } from "../../_data";
import { useCrmCollection } from "../../_records";
import { RecordDetailHeader, RecordDetailLayout, RecordNotFound, RecordNotes, useCrmRecord, useRecordDeletion } from "../../_record-detail";

export default function CrmSaleDetailPage() {
  const { rows, remove } = useCrmCollection("sales");
  const { id, record } = useCrmRecord(rows);
  if (!record) return <RecordNotFound kind="sales" id={id} />;
  return <SaleDetail key={record.id} sale={record} remove={remove} />;
}

function describeStage(stage: string | undefined) {
  const label = stage?.trim() ?? "";
  const index = saleStages.findIndex((item) => item.toLowerCase() === label.toLowerCase());
  if (!label) return { label: "Not set", index, progress: 0, next: "Set a stage" };
  if (label === "Lost") return { label, index, progress: 0, next: "Closed" };
  if (index < 0) return { label, index, progress: 0, next: "-" };
  return {
    label: saleStages[index],
    index,
    progress: Math.round(((index + 1) / saleStages.length) * 100),
    next: index === saleStages.length - 1 ? "Closed" : saleStages[index + 1],
  };
}

function SaleDetail({ sale, remove }: { sale: Sale; remove: (id: string) => void }) {
  const deletion = useRecordDeletion("sales", sale.id, sale.transaction, remove);
  const stage = describeStage(sale.stage);

  return (
    <RecordDetailLayout
      layout="side-end-wide"
      header={<RecordDetailHeader kind="sales" id={sale.id} editLabel="Edit Sales" onDelete={deletion.request} />}
      side={
        <aside className="flex min-w-0 flex-col gap-5">
          <CrmSurface title="Sales Information">
            <DetailLine label="Transaction" value={sale.transaction} />
            <DetailLine label="Invoice ID" value={sale.invoiceId} />
            <DetailLine label="Customer" value={sale.customer} />
            <DetailLine label="Client" value={`${sale.client} (${sale.clientCompany})`} />
            <DetailLine label="Product" value={sale.product} />
            <DetailLine label="Amount" value={sale.amount} />
            <DetailLine label="Total" value={sale.total} />
            <DetailLine label="Payment" value={sale.payment} />
            <DetailLine label="Close Date" value={sale.closeDate} />
            <DetailLine label="Owner" value={sale.owner} />
            <DetailLine label="Stage" value={stage.label} />
          </CrmSurface>
          <RecordNotes notes={sale.notes} />
        </aside>
      }
      dialogs={deletion.dialog}
    >
      <CrmSurface>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="break-all text-sm font-medium text-fg-grey-500">{sale.id}</p>
            <h2 className="mt-2 break-words text-2xl font-semibold tracking-fg text-fg-black">{sale.product}</h2>
            <p className="mt-2 break-words text-sm font-medium text-fg-grey-500">
              {sale.customer} - owned by {sale.owner}
            </p>
          </div>
          <div className="shrink-0">
            <StatusBadge label={sale.status} color={saleStatusColor[sale.status]} />
          </div>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Metric icon={<WalletMoneyLinear size={18} />} label="Amount" value={sale.amount} />
          <Metric icon={<ChartSquareLinear size={18} />} label="Stage" value={stage.label} />
          <Metric icon={<UserCheckLinear size={18} />} label="Next Step" value={stage.next} />
        </div>
      </CrmSurface>
      <CrmSurface title="Deal Progress">
        {stage.index >= 0 ? (
          <ProgressBar value={stage.progress} showPercentage />
        ) : (
          <p className="break-words text-sm font-medium text-fg-grey-700">
            {stage.label === "Lost" ? "Deal closed as lost." : stage.label === "Not set" ? "No stage recorded for this deal yet." : `"${stage.label}" is not one of the pipeline stages below.`}
          </p>
        )}
        <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs font-medium">
          {saleStages.map((item, index) => (
            <span key={item} className={index <= stage.index ? "text-fg-blue" : "text-fg-grey-500"}>
              {item}
            </span>
          ))}
        </div>
      </CrmSurface>
    </RecordDetailLayout>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <Panel variant="custom" className="min-w-0 rounded-card border border-fg-grey-200 p-4">
      <div className="flex items-center gap-2 text-fg-blue">
        {icon}
        <span className="text-xs font-medium text-fg-grey-500">{label}</span>
      </div>
      <p className="mt-3 break-words text-xl font-semibold text-fg-black">{value}</p>
    </Panel>
  );
}
