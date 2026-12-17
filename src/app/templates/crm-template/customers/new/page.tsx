"use client";

import { useCrmCollection } from "../../_records";
import {
  buildCustomer,
  customerRules,
  customerStatusOptions,
  customerToDraft,
  emptyCustomerDraft,
  previewCustomerDraft,
} from "../../_record-draft";
import { CrmFieldGroup, CrmRecordForm, CrmSelectField, CrmTextField } from "../../_record-form";

export default function CrmCustomerFormPage() {
  const collection = useCrmCollection("customers");
  return (
    <CrmRecordForm
      kind="customers"
      entity="Customer"
      listLabel="Customers"
      notesLabel="Notes"
      collection={collection}
      empty={emptyCustomerDraft}
      preview={previewCustomerDraft}
      rules={customerRules}
      toDraft={customerToDraft}
      build={buildCustomer}
    >
      {field => (
        <>
          <CrmFieldGroup title="Contact information">
            <CrmTextField {...field("name")} label="Full Name" autoComplete="name" />
            <CrmTextField {...field("email")} label="Email" type="email" inputMode="email" autoComplete="email" />
            <CrmTextField {...field("phone")} label="Phone" type="tel" inputMode="tel" autoComplete="tel" />
            <CrmTextField {...field("location")} label="Location" />
          </CrmFieldGroup>
          <CrmFieldGroup title="Company and status">
            <CrmTextField {...field("company")} label="Company" autoComplete="organization" />
            <CrmSelectField {...field("status")} label="Status" options={customerStatusOptions} />
          </CrmFieldGroup>
        </>
      )}
    </CrmRecordForm>
  );
}
