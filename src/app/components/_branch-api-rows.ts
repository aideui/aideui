import data from "./_api-branches.json";
import type { ApiTableRow } from "./_api-table";

type Branch = {
  label: string;
  props: { name: string; optional: boolean; forbidden?: boolean }[];
};

function requirement(name: string, branches: Branch[]) {
  const required: string[] = [];
  const optional: string[] = [];
  for (const branch of branches) {
    const prop = branch.props.find(item => item.name === name);
    if (!prop || prop.forbidden) continue;
    // The variant column already lists the literal values. Keep repeated conditions short.
    const mode = /^variant="([^"]+)"/.exec(branch.label)?.[1] ?? branch.label;
    (prop.optional ? optional : required).push(mode);
  }
  if (required.length === branches.length) return "必填。";
  if (optional.length === branches.length) return "选填。";
  if (!required.length && !optional.length) return "不可传入。";
  const conditions = [
    required.length ? required.join("、") + " 时必填" : "",
    optional.length ? optional.join("、") + " 时选填" : "",
    required.length + optional.length < branches.length ? "其余模式不传" : "",
  ];
  return conditions.filter(Boolean).join("，") + "。";
}

export function branchApiRows(
  name: keyof typeof data,
  descriptions: Record<string, string>,
  defaults: Record<string, string> = {},
): ApiTableRow[] {
  const { props, branches } = data[name];
  return props.map(prop => ({
    attr: prop.name,
    type: prop.type,
    defaultValue: defaults[prop.name] ?? "—",
    description: requirement(prop.name, branches) + (descriptions[prop.name] ?? prop.description),
  }));
}
