// Use the same branch tables for the checked-in Skill and the site's Markdown API.
const cell = value => value.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
const code = value => value.includes("`") ? "`` " + cell(value) + " ``" : "`" + cell(value) + "`";

export function branchMarkdown(branches) {
  const sections = branches.map(branch => {
    const rows = branch.props.map(p => [
      code(p.name), p.forbidden ? "不传" : p.optional ? "选填" : "必填", code(p.type), cell(p.description),
    ]);
    return [
      "### " + code(branch.label), "", "| 属性 | 要求 | 类型 | 说明 |", "|---|---|---|---|",
      ...rows.map(row => "| " + row.join(" | ") + " |"),
    ].join("\n");
  });
  return ["按使用方式选择一组参数。每组只列出该分支声明的字段。", ...sections].join("\n\n");
}

// Preserve correlations (such as single vs. multiple callback signatures) in short responses.
export function branchSummary({ props, branches }) {
  const common = new Map(props.map(prop => [prop.name, prop.type]));
  return branches.map(({ label, props: fields }) => ({
    label,
    required: fields.filter(p => !p.optional).map(p => p.name),
    optional: fields.filter(p => p.optional && !p.forbidden).map(p => p.name),
    forbidden: fields.filter(p => p.forbidden).map(p => p.name),
    types: Object.fromEntries(fields.filter(p => !p.forbidden && common.get(p.name) !== p.type).map(p => [p.name, p.type])),
  }));
}
