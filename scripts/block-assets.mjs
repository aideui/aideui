import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

// The copied file has no public/ directory. Store each demo image once,
// preserving the client directive, imports, and JSX attribute syntax.
const mime = { ".jpg": "jpeg", ".png": "png", ".webp": "webp", ".svg": "svg+xml" };
export function inlineBlockAssets(root, source) {
  if (!source.includes("/images/")) return source;
  const file = ts.createSourceFile("block.tsx", source, ts.ScriptTarget.Latest, true);
  const imports = file.statements.filter(ts.isImportDeclaration);
  const start = imports.at(-1)?.end;
  if (!start) throw new Error("Expected block imports");
  const images = new Map();
  const edits = [];
  function visit(node) {
    if (ts.isStringLiteral(node) && node.text.startsWith("/images/")) {
      const url = node.text;
      const type = mime[path.extname(url)];
      if (!type || url.includes("..")) throw new Error("Unsupported block asset " + url);
      if (!images.has(url)) {
        const bytes = fs.readFileSync(path.join(root, "public", url));
        images.set(url, { id: "demoImage" + images.size, value: "data:image/" + type + ";base64," + bytes.toString("base64") });
      }
      const { id } = images.get(url);
      edits.push([node.getStart(), node.end, ts.isJsxAttribute(node.parent) ? "{" + id + "}" : id]);
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  for (const [from, to, text] of edits.reverse()) source = source.slice(0, from) + text + source.slice(to);
  if (/["'`]\/images\//.test(source)) throw new Error("Block assets must use static paths");
  const declarations = [...images.values()].map(({ id, value }) => `const ${id}: string = "${value}";`).join("\n");
  return source.slice(0, start) + "\n\n" + declarations + source.slice(start);
}
