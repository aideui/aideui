import ts from "typescript";

const flags = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;
const parts = type => type.isUnion() ? type.types : [type];
const literal = ts.TypeFlags.StringLiteral | ts.TypeFlags.NumberLiteral | ts.TypeFlags.BooleanLiteral;
const optional = symbol => Boolean(symbol.flags & ts.SymbolFlags.Optional);

// Use a discriminator only when each branch has a distinct set of literal values.
// Optional never means "omit this key", unlike an optional literal with a default.
function labels(checker, union, declaration) {
  for (const key of checker.getPropertiesOfType(union)) {
    const seen = new Set();
    const names = union.types.map(branch => {
      const prop = branch.getProperty(key.name);
      if (!prop) return;
      const values = parts(checker.getTypeOfSymbolAtLocation(prop, declaration))
        .filter(value => !(value.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Never)));
      if (values.some(value => !(value.flags & literal))) return;
      const tokens = values.map(value => checker.typeToString(value));
      const accepted = optional(prop) ? [...tokens, "undefined"] : tokens;
      if (!accepted.length || accepted.some(token => seen.has(token))) return;
      accepted.forEach(token => seen.add(token));
      if (!tokens.length) return "省略 " + key.name;
      return key.name + "=" + tokens.join(" / ") + (optional(prop) ? "（可省略）" : "");
    });
    if (names.every(Boolean)) return names;
  }
  return union.types.map((branch, i) => {
    const distinctive = branch.getProperties().filter(prop => !optional(prop) && !union.getProperty(prop.name));
    return distinctive.length ? "分支 " + (i+1) + "（" + distinctive.map(p => p.name).join("、") + "）" : "分支 " + (i+1);
  });
}

function fields(checker, type, declaration) {
  return checker.getPropertiesOfType(type).map(property => {
    const location = property.valueDeclaration ?? property.declarations?.[0] ?? declaration;
    const value = checker.getTypeOfSymbolAtLocation(property, location);
    const forbidden = optional(property) && location.type && checker.getTypeFromTypeNode(location.type).flags & ts.TypeFlags.Never;
    return {
      name: property.name,
      optional: optional(property),
      type: forbidden ? "never" : checker.typeToString(value, location, flags),
      description: ts.displayPartsToString(property.getDocumentationComment(checker)),
      ...(forbidden ? { forbidden: true } : {}),
    };
  });
}

// Split only outer unions. A "|" inside a callback parameter or literal belongs to that type.
function combinedType(entries) {
  const types = [...new Set(entries.map(p => p.type))];
  if (types.length < 2) return types[0] ?? "never";
  const members = new Set();
  for (const text of types) {
    const source = ts.createSourceFile("field.ts", "type Field = " + text, ts.ScriptTarget.Latest, true);
    const node = source.statements[0].type;
    for (const part of ts.isUnionTypeNode(node) ? node.types : [node]) {
      const value = part.getText(source);
      members.add(ts.isFunctionTypeNode(part) || ts.isConstructorTypeNode(part) ? "(" + value + ")" : value);
    }
  }
  return [...members].join(" | ");
}

export function componentContract(checker, symbol, declaration, kind) {
  const type = kind === "type" ? checker.getDeclaredTypeOfSymbol(symbol) : checker.getTypeOfSymbolAtLocation(symbol, declaration);
  const parameter = type.getCallSignatures()[0]?.parameters[0];
  const input = kind === "type" ? type : parameter && checker.getTypeOfSymbolAtLocation(parameter, declaration);
  if (!input) return { props: [] };
  const objects = parts(input).every(t => (t.flags & ts.TypeFlags.Object || t.isIntersection()) && !checker.isArrayType(t));
  if (!input.isUnion() || !objects) {
    // Positional helpers should not list array or string methods as React props.
    const hasProps = kind === "value" && parts(input).some(t => !(t.flags & ts.TypeFlags.StringLike) && !checker.isArrayType(t));
    return { props: hasProps ? fields(checker, input, declaration) : [] };
  }
  const names = labels(checker, input, declaration);
  const branches = input.types.map((branch, i) => ({ label: names[i], props: fields(checker, branch, declaration) }));
  // Preserve the flat lookup for consumers. Only unconditional requirements are
  // required here; the exact correlated types and restrictions live in branches.
  const groups = new Map();
  for (const { props } of branches) for (const prop of props) {
    if (!groups.has(prop.name)) groups.set(prop.name, []);
    if (!prop.forbidden) groups.get(prop.name).push(prop);
  }
  const props = [...groups].map(([name, entries]) => {
    const type = combinedType(entries);
    return { name, optional: entries.length !== branches.length || entries.some(p => p.optional), type,
      description: entries.find(p => p.description)?.description ?? "" };
  });
  return { props, branches };
}
