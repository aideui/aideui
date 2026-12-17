"use client";

import { useCrmCollection } from "../../_records";
import {
  buildLead,
  emptyLeadDraft,
  leadRules,
  leadSourceOptions,
  leadStatusOptions,
  leadToDraft,
  previewLeadDraft,
} from "../../_record-draft";
import { CrmFieldGroup, CrmRecordForm, CrmSelectField, CrmTextField } from "../../_record-form";

export default function CrmLeadFormPage() {
  const collection = useCrmCollection("leads");
  return (
    <CrmRecordForm
      kind="leads"
      entity="Lead"
      listLabel="Leads"
      notesLabel="Qualification Notes"
      collection={collection}
      empty={emptyLeadDraft}
      preview={previewLeadDraft}
      rules={leadRules}
      toDraft={leadToDraft}
      build={buildLead}
    >
      {field => (
        <>
          <CrmFieldGroup title="Contact information">
            <CrmTextField {...field("name")} label="Full Name" autoComplete="name" />
            <CrmTextField {...field("email")} label="Email" type="email" inputMode="email" autoComplete="email" />
            <CrmTextField {...field("phone")} label="Phone" type="tel" inputMode="tel" autoComplete="tel" />
            <CrmTextField {...field("company")} label="Company" autoComplete="organization" />
          </CrmFieldGroup>
          <CrmFieldGroup title="Lead details">
            <CrmSelectField {...field("source")} label="Source" options={leadSourceOptions} />
            <CrmSelectField {...field("status")} label="Status" options={leadStatusOptions} />
          </CrmFieldGroup>
        </>
      )}
    </CrmRecordForm>
  );
}
