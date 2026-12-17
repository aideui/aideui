"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useCrmCollection } from "../../_records";
import {
  buildSale,
  emptySaleDraft,
  previewSaleDraft,
  salePaymentOptions,
  saleRules,
  saleStageOptions,
  saleStatusOptions,
  saleToDraft,
} from "../../_record-draft";
import { CrmRecordNotFound, CrmFieldGroup, CrmRecordForm, CrmSelectField, CrmTextField } from "../../_record-form";

export default function CrmSaleFormPage() {
  return <Suspense fallback={null}><SaleForm /></Suspense>;
}

function SaleForm() {
  const params = useSearchParams();
  const collection = useCrmCollection("sales");
  const customers = useCrmCollection("customers");
  const ids = params.getAll("customerId");
  const target = ids.length === 1 && !params.has("edit") ? customers.rows.find(row => row.id === ids[0]) : undefined;
  if (ids.length && !target) {
    return <CrmRecordNotFound title="Add transaction" entity="Customer" id={ids.join(", ")} listHref="/templates/crm-template/customers" listLabel="Customers" />;
  }
  const initial = target ? { ...emptySaleDraft, customer: target.name } : emptySaleDraft;
  return (
    <CrmRecordForm
      key={target?.id}
      kind="sales"
      entity="Sales"
      listLabel="Sales"
      notesLabel="Deal Notes"
      collection={collection}
      empty={initial}
      preview={target ? initial : previewSaleDraft}
      rules={saleRules}
      toDraft={saleToDraft}
      build={(draft, record, id) => {
        const row = buildSale(draft, record, id);
        if (!row) return null;
        if (target) return { ...row, customerId: target.id, client: target.name, customer: target.name, clientCompany: target.company, clientAvatar: target.avatar };
        if (record && row.customer !== record.customer) return { ...row, customerId: undefined, clientCompany: "—", clientAvatar: "" };
        return row;
      }}
    >
      {field => (
        <>
          <CrmFieldGroup title="Deal details">
            {target ? (
              <CrmSelectField {...field("customer")} label="Customer" options={[{ label: target.name, value: target.name }]} />
            ) : <CrmTextField {...field("customer")} label="Customer" />}
            <CrmTextField {...field("product")} label="Product" />
            <CrmTextField {...field("amount")} label="Amount" inputMode="decimal" placeholder="$12,500.00" />
            <CrmTextField {...field("closeDate")} label="Close Date" placeholder="24 Jan 2025" />
          </CrmFieldGroup>
          <CrmFieldGroup title="Ownership and status">
            <CrmTextField {...field("owner")} label="Owner" />
            <CrmSelectField {...field("payment")} label="Payment" options={salePaymentOptions} />
            <CrmSelectField {...field("stage")} label="Stage" options={saleStageOptions} />
            <CrmSelectField {...field("status")} label="Status" options={saleStatusOptions} />
          </CrmFieldGroup>
        </>
      )}
    </CrmRecordForm>
  );
}
