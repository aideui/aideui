import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { wcagContrast } from "culori";
import { COLOR_PRESETS, darkColorScale, generateScale, normalizeHex, parseScale, previewVariables, radiusValues, SCALE_STEPS, themeCss } from "../src/lib/theme.mjs";

const tokens = fs.readFileSync(new URL("../core/src/styles/tokens.css", import.meta.url), "utf8");
const blue = parseScale(tokens);
const distance = (left, right) => Math.max(...[0, 2, 4].map(index => Math.abs(parseInt(left.slice(1 + index, 3 + index), 16) - parseInt(right.slice(1 + index, 3 + index), 16))));

test("the reference scale is the light primitives, not the generated dark palette", () => {
  assert.equal(blue[50], "#EBEEFF");
  assert.equal(blue[500], "#3553FF");
  assert.equal(blue[900], "#16236B");
});

test("the AideUI blue reproduces its own scale exactly", () => {
  assert.deepEqual(generateScale("#3553FF", blue), blue);
});

test("another hue follows the same curve as the hand-tuned core scale", () => {
  const violet = parseScale(tokens, "violet");
  const generated = generateScale(violet[500], blue);
  for (const step of SCALE_STEPS) assert.ok(distance(generated[step], violet[step]) <= 6, `${step}: ${generated[step]} vs ${violet[step]}`);
});

test("scales stay ordered from light to dark and in sRGB", () => {
  for (const color of ["#16A34A", "#EAB308", "#111827", "#E11D48"]) {
    const scale = generateScale(color, blue);
    const lightness = SCALE_STEPS.map(step => [0, 2, 4].reduce((sum, index) => sum + parseInt(scale[step].slice(1 + index, 3 + index), 16), 0));
    for (let index = 1; index < lightness.length; index++) assert.ok(lightness[index] <= lightness[index - 1], `${color} ${SCALE_STEPS[index]}`);
    for (const value of Object.values(scale)) assert.match(value, /^#[0-9A-F]{6}$/);
  }
});

test("css only overrides what changed; the default theme needs nothing", () => {
  assert.match(themeCss({ color: "#3553FF", radius: "default", font: "default" }, blue), /不需要额外 CSS/);
  const css = themeCss({ color: "#16a34a", radius: "compact", font: "system" }, blue);
  assert.match(css, /--fg-blue-500: #16A34A;/);
  assert.match(css, /--radius-xl: 6px;/);
  assert.match(css, /\.rounded-card \{ border-radius: 10px; \}/);
  assert.match(css, /--font-inter: system-ui/);
  assert.doesNotMatch(themeCss({ color: "#3553FF", radius: "round", font: "default" }, blue), /--fg-blue|--font/);
});

test("preview variables restate values tokens.css derives on :root", () => {
  const variables = previewVariables({ color: "#16A34A", radius: "default", font: "default" }, blue);
  for (const name of ["--fg-blue", "--accent", "--accent-soft", "--focus"]) assert.ok(variables[name], name);
  assert.equal(radiusValues("none").card, 0);
  assert.equal(normalizeHex("abc"), "#AABBCC");
  assert.equal(normalizeHex("blue"), null);
});

// Include shared selector lists, but never borrow already-resolved aliases from an outer theme.
function palette(scope) {
  // White is an invariant primitive declared only on :root.
  const vars = new Map([["--fg-white", tokens.match(/--fg-white:\s*(#[\da-f]{6});/i)?.[1]]]);
  const css = tokens.replace(/\/\*[\s\S]*?\*\//g, "").replaceAll("'", '"');
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selectors.trim().split(/\s*,\s*/).includes(scope)) continue;
    for (const [, key, value] of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) vars.set(key, value.trim());
  }
  return vars;
}

function checkContrast(vars, context, text, background) {
  function resolve(name, seen = new Set()) {
    assert.ok(!seen.has(name), `${context}: circular reference ${name}`);
    const value = vars.get(name);
    const alias = value?.match(/^var\((--[\w-]+)\)$/);
    if (alias) return resolve(alias[1], seen.add(name));
    assert.match(value ?? "", /^#[a-f\d]{6}$/i, `${context}: missing or invalid ${name}`);
    return value;
  }
  const ratio = wcagContrast(resolve(text), resolve(background));
  assert.ok(ratio >= 4.5, `${context}: ${text} on ${background} has contrast ${ratio.toFixed(3)}`);
}

test("AideUI danger keeps its reference red independently of soft status labels", () => {
  for (const scope of [":root", '[data-theme="light"]', '[data-theme="dark"]']) {
    const vars = palette(scope);
    assert.equal(vars.get("--fg-red-500"), "#FE4A23");
    assert.equal(vars.get("--fg-red"), "var(--fg-red-500)");
    assert.equal(vars.get("--danger"), "var(--fg-red)");
  }
  assert.equal(palette('[data-theme="dark"]').get("--fg-red-text"), "#FE866C");
});

test("soft status labels, supporting text and invalid field values keep 4.5:1 contrast in each theme scope", () => {
  for (const scope of [":root", '[data-theme="light"]', '[data-theme="dark"]']) {
    const vars = palette(scope);
    for (const color of ["purple", "blue", "yellow", "cyan", "green", "red", "grey"]) {
      checkContrast(vars, scope, `--status-${color}-fg`, `--status-${color}-bg`);
    }
    for (const bg of ["--background", "--surface"]) {
      checkContrast(vars, scope, "--text-muted", bg);
      checkContrast(vars, scope, "--status-red-fg", bg);
    }
    checkContrast(vars, scope, "--text-primary", "--status-red-bg");
    checkContrast(vars, scope, "--fg-grey-800", "--status-red-bg");
  }
});

test("blue status text stays readable with all built-in theme presets", () => {
  for (const { id, value } of COLOR_PRESETS) {
    const light = generateScale(value, blue);
    for (const [scope, scale] of [[":root", light], ['[data-theme="dark"]', darkColorScale(light)]]) {
      const vars = palette(scope);
      for (const step of SCALE_STEPS) vars.set(`--fg-blue-${step}`, scale[step]);
      checkContrast(vars, `${scope} ${id}`, "--status-blue-fg", "--status-blue-bg");
    }
  }
});
