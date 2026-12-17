import type { CrmKind } from "./_records";

export const crmListHref = (kind: CrmKind) => `/templates/crm-template/${kind}`;
export const crmDetailHref = (kind: CrmKind, id: string) => `${crmListHref(kind)}/${encodeURIComponent(id)}`;
export const crmEditHref = (kind: CrmKind, id: string) => `${crmListHref(kind)}/new?edit=${encodeURIComponent(id)}`;
