import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { iconModules } from "./icon-modules.mjs";

const source = fs.readFileSync(new URL("../src/icons.tsx", import.meta.url), "utf8");

test("the icon barrel reexports all existing names and each leaf imports only its own Solar icon", () => {
  const { modules, barrel } = iconModules(source);
  assert.deepEqual(iconModules(source), { modules, barrel });
  const exports = [...source.matchAll(/^export const (\w+) = createAideIcon\((\w+), "(\w+)"\);/gm)];
  assert.ok(exports.length > 0);
  assert.equal(modules.size, exports.length + 1);
  assert.equal(barrel.split("\n").length, exports.length);
  assert.doesNotMatch(barrel, /createAideIcon|solar-icons/);
  for (const [declaration, name, alias] of exports) {
    const leaf = modules.get(name + ".ts");
    assert.ok(barrel.includes(`export { ${name} } from "./icons/${name}.js";`), name);
    assert.ok(leaf.includes(declaration));
    assert.equal(leaf.match(/@solar-icons\/react\//g)?.length, 1);
    assert.ok(leaf.includes(` as ${alias} }`));
  }
  const factory = modules.get("factory.tsx");
  assert.match(factory, /export function createAideIcon/);
  assert.doesNotMatch(factory, / as Solar/);
});

test("unrecognized runtime exports fail the build instead of disappearing", () => {
  assert.throws(() => iconModules(source + "\nexport const other = 1;"), /Unsupported/);
  assert.throws(() => iconModules(source.replace("createAideIcon(SolarDeliveryLinear,", "createAideIcon(NoSuchIcon,")), /Unsupported/);
});
