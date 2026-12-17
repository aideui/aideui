// Mounts the three Protask auth templates in jsdom and drives login, register,
// forgot-password and reset-password through real AideUI controls and a mocked Next router.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "url";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const esbuild = createRequire(path.join(root, "core/package.json"))("esbuild");

require(path.join(root, "core/test/setup/dom-globals.cjs"));

const groups = ["crm-template", "finance-template", "micellaneous-template"];
const modes = [
  { mode: "login", file: "page.tsx", suffix: "" },
  { mode: "register", file: "register/page.tsx", suffix: "/register" },
  { mode: "forgot", file: "forgot-password/page.tsx", suffix: "/forgot-password" },
  { mode: "reset", file: "reset-password/page.tsx", suffix: "/reset-password" },
];

const targets = groups.flatMap(group => modes.map(item => {
  const basePath = `/templates/${group}`;
  const destination = {
    "crm-template": "customers",
    "finance-template": item.mode === "login" ? "wealth" : "overview",
    "micellaneous-template": "calendar",
  }[group];
  return {
    group,
    mode: item.mode,
    route: basePath + item.suffix,
    enterPath: `${basePath}/${destination}`,
    basePath,
    file: `${group}/${item.file.replace(/\.tsx$/, "")}`,
  };
}));

assert.equal(targets.length, 12);
assert.deepEqual([...new Set(targets.map(item => item.group))], groups);

const navigationMock = `
import { useSyncExternalStore } from "react";
let params = {}, search = new URLSearchParams(), pathname = "/templates";
const listeners = new Set();
export const history = [];
export const push = input => {
  const [route, query] = String(input).split("?");
  history.push(route);
  pathname = route;
  search = new URLSearchParams(query);
  listeners.forEach(listener => listener());
};
export const usePath = () => useSyncExternalStore(listener => (listeners.add(listener), () => listeners.delete(listener)), () => pathname);
const router = { push, replace: push, back() {}, forward() {}, refresh() {}, prefetch() {} };
export const useParams = () => params, useRouter = () => router, useSearchParams = () => search, usePathname = () => pathname;
export const useSelectedLayoutSegment = () => null, useSelectedLayoutSegments = () => [];
export const notFound = () => { throw new Error("notFound() for " + pathname); };
export const redirect = push, permanentRedirect = push;
`;

const imageMock = `
import { createElement } from "react";
export default function Image({ src, alt, fill, priority, quality, placeholder, blurDataURL, loader, unoptimized, ...props }) {
  return createElement("img", { ...props, alt, src: typeof src === "string" ? src : src?.src });
}
`;

const entry = [
  `import { createElement } from "react";`,
  `import { usePath } from "next/navigation";`,
  `export { act, createElement } from "react";`,
  `export { setup, click, flush, press, type } from "./core/test/helpers/dom";`,
  `export { push, history } from "next/navigation";`,
  ...targets.map((target, index) => `import Page${index} from "./src/app/templates/${target.file}";`),
  `const table = [${targets.map((target, index) => `[${JSON.stringify(target.route)}, Page${index}]`).join(", ")}];`,
  `function Router() {`,
  `  const pathname = usePath();`,
  `  const match = table.find(([route]) => route === pathname);`,
  `  if (!match) return createElement("p", null, "left-auth:" + pathname);`,
  `  return createElement(match[1], { key: pathname });`,
  `}`,
  `export const App = () => createElement(Router);`,
].join("\n");

const tmpRoot = path.join(root, "core/tmp");
fs.mkdirSync(tmpRoot, { recursive: true });
const buildDir = fs.mkdtempSync(path.join(tmpRoot, "template-auth-"));
test.after(() => {
  fs.rmSync(buildDir, { recursive: true, force: true });
});
const outfile = path.join(buildDir, "auth.cjs");

await esbuild.build({
  stdin: { contents: entry, resolveDir: root, sourcefile: "template-auth-entry.ts", loader: "ts" },
  bundle: true, platform: "node", format: "cjs", target: "node22", outfile, logLevel: "error",
  plugins: [{
    name: "template-auth-environment",
    setup(build) {
      build.onResolve({ filter: /^next\/(navigation|image)$/ }, args => ({ path: args.path, namespace: "mock" }));
      build.onLoad({ filter: /.*/, namespace: "mock" }, args => ({
        contents: args.path === "next/image" ? imageMock : navigationMock,
        loader: "js",
        resolveDir: root,
      }));
      build.onResolve({ filter: /^(?:react|react-dom|jsdom|motion|next|@base-ui\/[^/]+)(?:\/.*)?$/ }, args => ({ path: args.path, external: true }));
    },
  }],
});

const runtime = require(outfile);
const { act, createElement, setup, click, flush, press, type, push, history, App } = runtime;

const body = () => document.body.textContent.replace(/\s+/g, " ").trim();
const currentPath = () => history.at(-1);
const primary = () => [...document.querySelectorAll("button")].find(node =>
  /^(Log in|Register|Send Reset Instructions|Reset Password)$/.test(node.textContent.trim()) && !node.disabled);
const footer = () => [...document.querySelectorAll('button[type="button"]')].find(node =>
  /^(Register now|Log in|Back now)$/.test(node.textContent.trim()));
const labeled = label => {
  const node = [...document.querySelectorAll("label")].find(item => item.textContent.trim() === label);
  assert.ok(node, `missing label ${label}`);
  const input = document.getElementById(node.getAttribute("for"));
  assert.ok(input, `missing input for ${label}`);
  return input;
};
const fill = async (label, value) => { await type(labeled(label), value); };
const englishErrors = () => [...document.querySelectorAll("[id$='-error'], [role=alert]")]
  .map(node => node.textContent.replace(/\s+/g, " ").trim())
  .filter(Boolean);

async function mount(route) {
  const env = setup();
  Object.assign(globalThis, {
    localStorage: window.localStorage, sessionStorage: window.sessionStorage, location: window.location,
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
  });
  window.HTMLElement.prototype.animate = () => ({ cancel() {}, finished: Promise.resolve() });
  window.HTMLElement.prototype.scrollTo = () => {};
  window.scrollTo = () => {};
  history.length = 0;
  window.localStorage.clear();
  window.sessionStorage.clear();
  push(route);
  await act(async () => env.root.render(createElement(App)));
  await flush();
  return env;
}

async function stay(route) {
  const start = history.length;
  const before = currentPath();
  await click(primary());
  assert.equal(history.length, start, `${route}: invalid submit navigated`);
  assert.equal(currentPath(), before, `${route}: invalid submit changed path`);
  const messages = englishErrors();
  assert.ok(messages.length, `${route}: expected English validation, got "${body()}"`);
  for (const message of messages) {
    assert.match(message, /^[A-Za-z].*[.]$/, `${route}: non-English or unclear error "${message}"`);
    assert.equal(/[㐀-鿿]/.test(message), false, `${route}: Chinese error "${message}"`);
  }
  return messages;
}

function sample(mode) {
  if (mode === "login") return [["Username/email", "demo.user@example.com"], ["Password", "sample-pass-1"]];
  if (mode === "register") return [
    ["Name", "Demo User"], ["Username", "demo.user"], ["Email", "demo.user@example.com"], ["Password", "sample-pass-1"],
  ];
  if (mode === "forgot") return [["Email", "demo.user@example.com"]];
  return [["New Password", "sample-pass-1"], ["Confirm Password", "sample-pass-1"]];
}

async function complete(mode) {
  for (const [label, value] of sample(mode)) await fill(label, value);
  if (mode === "register") {
    const box = document.querySelector("[aria-label='Agree to the terms and privacy policy']");
    assert.ok(box, "register agreement checkbox missing");
    await click(box);
  }
}

function successPath(target) {
  return target.mode === "forgot" ? `${target.basePath}/reset-password` : target.enterPath;
}

for (const target of targets) {
  test(`${target.group} ${target.mode}`, async () => {
    const env = await mount(target.route);
    try {
      assert.match(body(), /Demo only\. No account is created and no email is sent/);
      const form = document.querySelector("form");
      assert.equal(form?.getAttribute("autocomplete"), "off");
      for (const input of document.querySelectorAll('form input:not([type="checkbox"]):not([type="hidden"])')) {
        assert.equal(input.autocomplete, "off");
        assert.equal(input.name, "", "never serialize demo fields into a URL");
      }

      const empty = await stay(target.route);
      assert.ok(empty.some(message => /enter/i.test(message)), `${target.route}: empty form had no required-field error`);

      if (target.mode === "login" || target.mode === "register" || target.mode === "forgot") {
        const emailLabel = target.mode === "login" ? "Username/email" : "Email";
        await fill(emailLabel, target.mode === "login" ? "not-an-email@" : "not-an-email");
        if (target.mode === "login") await fill("Password", "sample-pass-1");
        const invalid = await stay(target.route);
        assert.ok(invalid.some(message => /valid email/i.test(message)), `${target.route}: invalid email was accepted`);
        await fill(emailLabel, "demo.user@example.com");
      }

      if (target.mode === "reset") {
        await fill("New Password", "sample-pass-1");
        await fill("Confirm Password", "sample-pass-2");
        const mismatch = await stay(target.route);
        assert.ok(mismatch.some(message => /match/i.test(message)), `${target.route}: password mismatch was accepted`);
        await fill("Confirm Password", "sample-pass-1");
      }

      if (target.mode === "register") {
        for (const [label, value] of sample("register")) await fill(label, value);
        const agreement = await stay(target.route);
        assert.ok(agreement.some(message => /agree|terms|privacy/i.test(message)), `${target.route}: register without agreement navigated`);
        await click(document.querySelector("[aria-label='Agree to the terms and privacy policy']"));
      } else if (target.mode !== "reset") {
        await complete(target.mode);
      }

      const before = history.length;
      if (target.mode === "forgot") {
        await press(labeled("Email"), "Enter");
      } else {
        await click(primary());
      }
      assert.equal(currentPath(), successPath(target), `${target.route}: valid submit missed ${successPath(target)}`);
      assert.ok(history.length > before);
      assert.equal(window.localStorage.length, 0, `${target.route}: stored input`);
      assert.equal(window.sessionStorage.length, 0, `${target.route}: stored session input`);
    } finally {
      await env.cleanup();
    }
  });
}

test("keyboard submit, footer return and mode switch drop drafts", async () => {
  const login = targets.find(item => item.group === "crm-template" && item.mode === "login");
  const env = await mount(login.route);
  try {
    await fill("Username/email", "draft.user@example.com");
    await fill("Password", "draft-pass");
    await click(footer());
    assert.equal(currentPath(), "/templates/crm-template/register");
    assert.equal(labeled("Email").value, "", "register leaked login draft");
    assert.equal(labeled("Name").value, "", "register kept a name draft");
    await fill("Name", "Leaked");
    await fill("Username", "leaked");
    await fill("Email", "leaked@example.com");
    await fill("Password", "leaked-pass");
    await click(footer());
    assert.equal(currentPath(), "/templates/crm-template");
    assert.equal(labeled("Username/email").value, "", "login leaked register draft");
    assert.equal(labeled("Password").value, "", "login leaked password draft");

    await complete("login");
    await press(labeled("Password"), "Enter");
    assert.equal(currentPath(), login.enterPath);
  } finally {
    await env.cleanup();
  }
});
