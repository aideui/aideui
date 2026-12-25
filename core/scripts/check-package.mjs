import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { gzipSync } from "node:zlib";
import {
  collectPublicApi,
  collectWildcardApi,
  collectWildcardExportEntries,
} from "./package-contract.mjs";
import { iconModules } from "./icon-modules.mjs";
import * as packageApiSnapshot from "./package-api-snapshot.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "..");
const packageJsonPath = path.join(root, "package.json");
const pkg = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
const { expectedPublicApi, expectedWildcardApi = [] } = packageApiSnapshot;
const [pack] = JSON.parse(
  execFileSync("npm", ["pack", "--dry-run", "--ignore-scripts", "--json"], {
    cwd: root,
    encoding: "utf8",
  }),
);

// 0.7.0 raised the budgets for the agent conversation kit (Conversation, AgentMessage, AgentParts…);
// 0.9.0 for the agent run and governance kit (Reasoning, ToolCall, Question, Approval, AgentPlan…);
// 0.11.0 for the floating and input primitives (Popover, DropdownMenu, Combobox, NumberField, Slider…)
// and the admin kit (Alert, Tree, Cascader, TimePicker, TagInput, Transfer, Splitter…),
// DataTable admin features, DateTimePicker, PeriodPicker and TreeSelect;
// 0.13.0 for the agent bridge in every value-bearing form component;
// 0.14.0 for the Splitter drag-collapse and the AideUI rename;
// 0.15.0 for SplitButton, Breadcrumbs collapse, stacked GroupedBarChart and Composer attachments and history.
// 0.16.0 adds 125 independently importable subpaths, each with JS, map and types.
// Release pack measured 1,857,825 compressed, 6,560,656 excluding icons,
// including 3,887,076 bytes of maps. Keep individual JS/CSS and route budgets.
// Since 0.16.0: 12 new public Agent subpaths and four internal modules
// (tool-call-lens, tool-call-lens-plot, agent-topology, decision-players).
// Count JS, map and declaration for each. Do not derive this cap from dist.
const limits = {
  // Separate budgets for the per-icon modules and their maps/declarations.
  // Packed size is measured across the whole tarball (gzip is not additive).
  packed: 1_880_000,
  iconFiles: 200_000,
  unpacked: 6_620_000,
  entries: 1_076 + (12 + 4) * 3,
  sourceMaps: 3_925_000,
  normalJsRaw: 41_000,
  normalJsGzip: 20_000,
  inlinedRaw: 90_000,
  inlinedGzip: 20_000,
  mapDataRaw: 205_000,
  mapDataGzip: 75_000,
  // Includes optional core effects, with all website-only scenes kept outside npm.
  stylesRaw: 114_000,
};

const expectedExports = {
  ".": {
    types: "./dist/index.d.ts",
    import: "./dist/index.js",
  },
  "./icons": {
    types: "./dist/icons.d.ts",
    import: "./dist/icons.js",
  },
  "./components/ui/*": {
    types: "./dist/components/ui/*.d.ts",
    import: "./dist/components/ui/*.js",
  },
  "./components/layouts/*": {
    types: "./dist/components/layouts/*.d.ts",
    import: "./dist/components/layouts/*.js",
  },
  "./styles.css": "./dist/styles.css",
  "./package.json": "./package.json",
};
const expectedManifestFields = {
  main: "./dist/index.js",
  module: "./dist/index.js",
  types: "./dist/index.d.ts",
  sideEffects: ["**/*.css"],
  peerDependencies: {
    "@solar-icons/react": "^2.3.2",
    next: ">=15",
    react: ">=19",
    "react-dom": ">=19",
    tailwindcss: "^4",
  },
  peerDependenciesMeta: undefined,
};

const errors = [];
const packedPaths = new Set(pack.files.map((file) => file.path));

function checkLimit(label, actual, limit) {
  if (actual > limit) errors.push(`${label}: ${actual} B > ${limit} B`);
}

checkLimit("packed size", pack.size, limits.packed);
const { modules } = iconModules(fs.readFileSync(path.join(root, "src/icons.tsx"), "utf8"));
const expectedIcons = new Set();
for (const source of modules.keys()) {
  const stem = "dist/icons/" + source.replace(/\.tsx?$/, "");
  for (const suffix of [".js", ".js.map", ".d.ts"]) expectedIcons.add(stem + suffix);
}
const iconFiles = pack.files.filter(file => file.path.startsWith("dist/icons/"));
for (const file of iconFiles) {
  if (!expectedIcons.delete(file.path)) errors.push("unexpected icon file: " + file.path);
}
for (const file of expectedIcons) errors.push("missing icon file: " + file);
const iconBytes = iconFiles.reduce((total, file) => total + file.size, 0);
checkLimit("generated icons", iconBytes, limits.iconFiles);
checkLimit("unpacked size excluding generated icons", pack.unpackedSize - iconBytes, limits.unpacked);
const normalEntries = pack.entryCount - iconFiles.length;
if (normalEntries > limits.entries) {
  errors.push(`non-icon entry count: ${normalEntries} > ${limits.entries}`);
}
if (pack.entryCount !== pack.files.length) {
  errors.push(`entryCount (${pack.entryCount}) does not match files.length (${pack.files.length})`);
}

const allowedPathPattern = /^(?:README\.md|LICENSE(?:\.md)?|THIRD_PARTY_NOTICES\.md|package\.json|dist\/(?:styles\.css|.+\.(?:js|js\.map|d\.ts)))$/;
for (const file of pack.files) {
  if (!allowedPathPattern.test(file.path)) {
    errors.push(`unexpected packed file: ${file.path}`);
  }
}

if (!isDeepStrictEqual(pkg.exports, expectedExports)) {
  errors.push("package exports changed; update the compatibility snapshot deliberately");
}
if (!isDeepStrictEqual(pkg.files, ["dist", "LICENSE", "THIRD_PARTY_NOTICES.md"])) {
  errors.push(
    `package files must include dist and legal notices, received ${JSON.stringify(pkg.files)}`,
  );
}
for (const [field, expected] of Object.entries(expectedManifestFields)) {
  if (!isDeepStrictEqual(pkg[field], expected)) {
    errors.push(
      `package ${field} changed: expected ${JSON.stringify(expected)}, received ${JSON.stringify(pkg[field])}`,
    );
  }
}

const actualPublicApi = collectPublicApi(path.join(root, "dist/index.d.ts"));
if (!isDeepStrictEqual(actualPublicApi, expectedPublicApi)) {
  const expectedSet = new Set(expectedPublicApi);
  const actualSet = new Set(actualPublicApi);
  const added = actualPublicApi.filter((entry) => !expectedSet.has(entry));
  const removed = expectedPublicApi.filter((entry) => !actualSet.has(entry));
  errors.push(
    `public API changed; added=${JSON.stringify(added)}, removed=${JSON.stringify(removed)}. Update package-api-snapshot.mjs deliberately`,
  );
}

function collectExportTargets(value, targets = []) {
  if (typeof value === "string") targets.push(value);
  else if (value && typeof value === "object") {
    for (const nested of Object.values(value)) collectExportTargets(nested, targets);
  }
  return targets;
}

for (const target of collectExportTargets(pkg.exports)) {
  if (!target.startsWith("./") || target.split("/").includes("..")) {
    errors.push(`unsafe export target: ${target}`);
    continue;
  }
  const packedTarget = target.slice(2);
  if (!target.includes("*") && !packedPaths.has(packedTarget)) {
    errors.push(`export target is missing from tarball: ${target}`);
  }
}

const wildcardExports = collectWildcardExportEntries(pkg.exports, packedPaths);
errors.push(...wildcardExports.errors);
const actualWildcardApi = collectWildcardApi(root, wildcardExports.entries);
if (!isDeepStrictEqual(actualWildcardApi, expectedWildcardApi)) {
  const expectedSet = new Set(expectedWildcardApi);
  const actualSet = new Set(actualWildcardApi);
  const added = actualWildcardApi.filter((entry) => !expectedSet.has(entry));
  const removed = expectedWildcardApi.filter((entry) => !actualSet.has(entry));
  errors.push(
    `wildcard declaration API changed; added=${JSON.stringify(added)}, removed=${JSON.stringify(removed)}. Update package-api-snapshot.mjs deliberately`,
  );
}

for (const requiredPath of [
  "LICENSE",
  "THIRD_PARTY_NOTICES.md",
  "dist/icons.js",
  "dist/icons.d.ts",
  "dist/components/layouts/app-layout.js",
  "dist/components/layouts/app-layout.d.ts",
  "dist/components/layouts/sidebar-popovers.js",
  "dist/components/layouts/sidebar-popovers.d.ts",
  "dist/components/ui/page-header.js",
  "dist/components/ui/page-header.d.ts",
  "dist/internal/app-layout-sidebar.js",
  "dist/internal/app-layout-sidebar.d.ts",
  "dist/internal/page-header-variants.js",
  "dist/internal/page-header-variants.d.ts",
  "dist/internal/sidebar-popover-data.js",
  "dist/internal/sidebar-popover-data.d.ts",
]) {
  if (!packedPaths.has(requiredPath)) {
    errors.push(`required split layout entry is missing from tarball: ${requiredPath}`);
  }
}

const jsFiles = pack.files.filter((file) => file.path.endsWith(".js"));
for (const file of jsFiles) {
  const declaration = file.path.replace(/\.js$/, ".d.ts");
  const sourceMap = `${file.path}.map`;
  if (!packedPaths.has(declaration)) errors.push(`missing declaration for ${file.path}`);
  if (!packedPaths.has(sourceMap)) errors.push(`missing sourcemap for ${file.path}`);

  const absolutePath = path.join(root, file.path);
  const contents = fs.readFileSync(absolutePath);
  if (packedPaths.has(sourceMap)) {
    const map = JSON.parse(fs.readFileSync(path.join(root, sourceMap), "utf8"));
    if (map.sourcesContent?.some(source => source != null)) {
      errors.push(`embedded source in ${sourceMap}`);
    }
    const reference = `//# sourceMappingURL=${path.basename(sourceMap)}`;
    const code = contents.toString("utf8").trimEnd();
    // Type-only entries emit only the sourceMappingURL comment.
    if (!code.endsWith(reference) || map.version !== 3 ||
        (code !== reference && (!map.sources?.length || !map.mappings))) {
      errors.push(`invalid or unlinked sourcemap for ${file.path}`);
    }
  }
  const raw = contents.byteLength;
  const gzip = gzipSync(contents, { level: 9 }).byteLength;

  if (file.path === "dist/components/ui/map-data.js") {
    checkLimit(`${file.path} raw`, raw, limits.mapDataRaw);
    checkLimit(`${file.path} gzip`, gzip, limits.mapDataGzip);
  } else if (file.path === "dist/assets/_inlined.js") {
    checkLimit(`${file.path} raw`, raw, limits.inlinedRaw);
    checkLimit(`${file.path} gzip`, gzip, limits.inlinedGzip);
  } else {
    checkLimit(`${file.path} raw`, raw, limits.normalJsRaw);
    checkLimit(`${file.path} gzip`, gzip, limits.normalJsGzip);
  }
}

const sourceMapBytes = pack.files
  .filter((file) => file.path.endsWith(".js.map"))
  .reduce((total, file) => total + file.size, 0);
const iconMapBytes = iconFiles.filter(file => file.path.endsWith(".js.map")).reduce((sum, file) => sum + file.size, 0);
checkLimit("non-icon JavaScript sourcemaps", sourceMapBytes - iconMapBytes, limits.sourceMaps);

const styles = pack.files.find((file) => file.path === "dist/styles.css");
if (!styles) errors.push("dist/styles.css is missing from tarball");
else {
  checkLimit("dist/styles.css raw", styles.size, limits.stylesRaw);
  const stylesContents = fs.readFileSync(path.join(root, styles.path), "utf8");
  // The workspace's PostCSS configuration must not consume the theme before publishing.
  const themeVariables = css => {
    const body = /@theme\s+inline\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    return [...body.matchAll(/(--[\w-]+)\s*:/g)].map(match => match[1]).sort();
  };
  const sourceTheme = themeVariables(fs.readFileSync(path.join(root, "src/styles/tokens.css"), "utf8"));
  if (!sourceTheme.length || !isDeepStrictEqual(themeVariables(stylesContents), sourceTheme)) {
    errors.push("dist/styles.css must preserve all @theme inline tokens for Tailwind consumers");
  }
  const requiredTypographyVariables = [
    "--forge-typography-contract-version",
    "--forge-font-sans-family",
    "--forge-font-display-family",
    "--forge-text-2xs-size",
    "--forge-text-display-l-size",
    "--forge-font-normal-weight",
    "--forge-font-medium-weight",
    "--forge-font-semibold-weight",
    "--forge-font-bold-weight",
    "--forge-leading-tight-factor",
    "--forge-tracking-fg",
    "--forge-tracking-tight-factor",
    "--forge-tracking-wide-factor",
  ];
  for (const variable of requiredTypographyVariables) {
    if (!stylesContents.includes(`${variable}:`)) {
      errors.push(`dist/styles.css is missing AideUI typography contract variable ${variable}`);
    }
  }
}

if (errors.length > 0) {
  console.error("AideUI package check failed:\n");
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `AideUI package check passed: ${pack.size} B packed, ${pack.unpackedSize} B unpacked, ${pack.entryCount} files, ${sourceMapBytes} B sourcemaps.`,
  );
}
