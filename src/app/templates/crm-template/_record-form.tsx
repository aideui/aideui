"use client";

import { Suspense, useRef, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Fieldset, Form, FormField, SelectOption, SurfaceCard, TextArea, TextField } from "@aideui/core";
import { CrmSurface } from "@/blocks/crm-summary/crm-summary";
import { CrmPageHeader, CrmTemplateShell } from "./_chrome";
import { createRecordId, optionsWithValue, type DraftRules, type FieldRule, type Option } from "./_record-draft";
import type { CrmKind } from "./_records";
import { crmDetailHref, crmListHref } from "./_routes";

const asText = (value: unknown) => (typeof value === "string" ? value : "");

type Row = { id: string };
type Draft = Record<string, string> & { notes: string };
type FieldProps = Pick<CrmTextFieldProps, "name" | "value" | "onChange" | "rule">;

interface EditorProps<T extends Row, D extends Draft> {
  kind: CrmKind;
  entity: string;
  listLabel: string;
  notesLabel: string;
  collection: { rows: T[]; save: (row: T) => void };
  empty: D;
  preview: D;
  rules: DraftRules<D>;
  toDraft: (record: T) => D;
  build: (draft: D, record: T | undefined, id: string) => T | null;
  children: (field: (name: keyof D & string) => FieldProps) => ReactNode;
}

export function CrmRecordForm<T extends Row, D extends Draft>(props: EditorProps<T, D>) {
  return <Suspense fallback={null}><FormRoute {...props} /></Suspense>;
}

function FormRoute<T extends Row, D extends Draft>(props: EditorProps<T, D>) {
  const query = useSearchParams();
  const editIds = query.getAll("edit");
  const editId = editIds[0] ?? null;
  const { collection, kind, entity, listLabel, empty, preview, toDraft } = props;
  const record = editIds.length !== 1 ? undefined : collection.rows.find(row => row.id === editId);
  if (editId !== null && !record) {
    return <CrmRecordNotFound title={`Edit ${entity}`} entity={entity} id={editIds.join(", ")} listHref={crmListHref(kind)} listLabel={listLabel} />;
  }
  const filled = query.get("mode") === "filled" || query.get("state") === "filled";
  const suffix = query.get("variant") === "2" && kind !== "sales" ? " ver 2" : "";
  return (
    <Editor
      {...props}
      key={record ? `edit:${record.id}` : `new:${filled}`}
      record={record}
      initial={record ? toDraft(record) : filled ? preview : empty}
      title={record ? `Edit ${entity}` : `Add ${kind === "customers" ? entity : listLabel}${suffix}`}
    />
  );
}

function Editor<T extends Row, D extends Draft>({
  kind, collection, record, initial, title, listLabel, entity, build, rules, children, notesLabel,
}: EditorProps<T, D> & { record?: T; initial: D; title: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const submitted = useRef(false);
  const dirty = Object.keys(initial).some(key => draft[key] !== initial[key]);
  const listHref = crmListHref(kind);
  const returnHref = record ? crmDetailHref(kind, record.id) : listHref;
  const saveLabel = `Save ${entity}`;
  const field = (name: keyof D & string): FieldProps => ({
    name, value: draft[name], rule: rules[name],
    onChange: value => setDraft(previous => ({ ...previous, [name]: value })),
  });

  function submit() {
    if (submitted.current) return;
    const id = record?.id ?? createRecordId(kind, collection.rows.map(row => row.id));
    const next = build(draft, record, id);
    if (!next) return;
    submitted.current = true;
    collection.save(next);
    router.replace(returnHref);
  }
  const cancel = () => router.push(returnHref);

  return (
    <CrmTemplateShell>
      <Form onSubmit={submit} className="gap-6">
        <CrmPageHeader
          variant="detail"
          title={title}
          current={title}
          parents={[{ label: listLabel, href: listHref }]}
        />
        <SurfaceCard
          contentClassName="flex flex-col gap-5 p-4 sm:p-6"
          footerClassName="px-4 sm:px-6"
          footer={
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <span role="status" className="text-sm text-fg-grey-700 empty:hidden">
                {dirty ? "Unsaved changes" : null}
              </span>
              <div className="flex flex-col-reverse gap-3 sm:ml-auto sm:flex-row">
                <Button type="button" color="grey" variant="tertiary" onClick={cancel}>Cancel</Button>
                <Button type="submit">{saveLabel}</Button>
              </div>
            </div>
          }
        >
          {children(field)}
          <FormField name="notes" label={notesLabel} validate={value => rules.notes(asText(value))}>
            <TextArea value={draft.notes} onChange={field("notes").onChange} rows={3} />
          </FormField>
        </SurfaceCard>
      </Form>
    </CrmTemplateShell>
  );
}

export function CrmFieldGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Fieldset legend={title} className="@container min-w-0 gap-2 not-first:border-t not-first:border-fg-grey-200 not-first:pt-5">
      <div className="grid grid-cols-1 gap-x-6 gap-y-4 @min-[32rem]:grid-cols-2">{children}</div>
    </Fieldset>
  );
}

interface CrmTextFieldProps {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  rule: FieldRule;
  type?: "text" | "email" | "tel";
  inputMode?: "text" | "email" | "tel" | "decimal";
  autoComplete?: string;
  placeholder?: string;
}

export function CrmTextField({ name, label, value, onChange, rule, type = "text", inputMode, autoComplete, placeholder }: CrmTextFieldProps) {
  return (
    <FormField name={name} label={label} validate={(next) => rule(asText(next))} className="min-w-0">
      <TextField value={value} onChange={onChange} type={type} inputMode={inputMode} autoComplete={autoComplete} placeholder={placeholder} />
    </FormField>
  );
}

interface CrmSelectFieldProps {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  rule: FieldRule;
}

export function CrmSelectField({ name, label, value, onChange, options, rule }: CrmSelectFieldProps) {
  return (
    <FormField name={name} label={label} validate={(next) => rule(asText(next))} className="min-w-0">
      <SelectOption
        value={value}
        onChange={onChange}
        options={optionsWithValue(options, value)}
        placeholder={`Select ${label.toLowerCase()}`}
        width="100%"
      />
    </FormField>
  );
}

interface CrmRecordNotFoundProps {
  title: string;
  entity: string;
  id: string;
  listHref: string;
  listLabel: string;
}

/** Shown for ?edit=<unknown id>; deliberately offers no form so nothing is created instead. */
export function CrmRecordNotFound({ title, entity, id, listHref, listLabel }: CrmRecordNotFoundProps) {
  const router = useRouter();
  return (
    <CrmTemplateShell>
      <div className="flex flex-col gap-6">
        <CrmPageHeader variant="detail" title={title} current={title} parents={[{ label: listLabel, href: listHref }]} />
        <CrmSurface>
          <div role="alert" className="flex flex-col items-start gap-3">
            <p className="text-base font-semibold leading-6 tracking-fg text-fg-black">{entity} not found</p>
            <p className="max-w-full text-sm leading-5 tracking-fg text-fg-grey-700 [overflow-wrap:anywhere]">
              No {entity.toLowerCase()} exists with ID &ldquo;{id}&rdquo;. It may have been deleted, so there is nothing to edit.
            </p>
            <Button type="button" color="grey" variant="tertiary" onClick={() => router.push(listHref)}>
              Back to {listLabel}
            </Button>
          </div>
        </CrmSurface>
      </div>
    </CrmTemplateShell>
  );
}
