// Run against an extracted, installed template directory. Test tooling stays in the repo.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const host = fs.realpathSync(process.argv[2]);
const manifest = JSON.parse(fs.readFileSync(path.join(host, "template-manifest.json"), "utf8"));
const project = manifest.project;
const pages = {
  "crm-template": "customers", ecommerce: "orders", "finance-template": "invoices",
  "project-template": "overview", business: "customers", "micellaneous-template": "files",
  "task-board": "projects", "ai-chat": "projects/[id]",
};
const route = project + "/" + pages[project];
const page = manifest.routes.find(item => item.route === route);
assert.ok(page, route);
const core = createRequire(path.resolve("core/package.json"));
const local = createRequire(path.resolve(host, "package.json"));
const installed = fs.realpathSync(local.resolve("@aideui/core/package.json"));
assert.ok(installed.startsWith(host + path.sep));
assert.equal(JSON.parse(fs.readFileSync(installed, "utf8")).version, manifest.dependencies["@aideui/core"]);
for (const file of [...manifest.assets, ...manifest.files]) {
  assert.deepEqual(fs.readFileSync(path.join(host, file)), fs.readFileSync(file), file);
}

const layouts = manifest.files.filter(file => file.endsWith("/layout.tsx") && page.file.startsWith(path.dirname(file) + "/")).sort((a,b) => a.length-b.length);
const nav = `
  let url = "/templates/${route.replace("[id]", "website")}";
  const push = next => { url = next; };
  export const useParams = () => ({ id: url.split("/")[4] });
  export const notFound = () => { throw Error("Unexpected missing route " + url); };
  const router = { push, replace: push, back() {}, refresh() {}, prefetch() {} };
  export const useRouter = () => router;
  export const usePathname = () => url.split("?")[0];
  export const useSearchParams = () => new URLSearchParams(url.split("?")[1]);
  export const current = () => url;
  export const redirect = push;
`;
const entry = `
  import Page from "./${page.file}";
  ${layouts.map((file,i) => 'import L'+i+' from "./'+file+'";').join("\n")}
  ${project === "ecommerce" ? 'import Order from "./src/app/templates/(dashboard)/ecommerce/orders/[id]/_content"; import Invoice from "./src/app/templates/(dashboard)/ecommerce/orders/[id]/invoice/_content"; export {Order, Invoice};' : ""}
  export {current, useRouter} from "next/navigation";
  export {act, createElement} from "react";
  export function App({Content=Page}) {return ${layouts.reduceRight((body,_,i)=>"<L"+i+">"+body+"</L"+i+">", "<Content />")};}
`;
const { build } = core("esbuild");
const runtime = await build({
  absWorkingDir: host, stdin: {contents:entry,resolveDir:host,loader:"tsx"}, bundle:true,
  jsx:"automatic",platform:"node",format:"cjs",write:false,metafile:true,loader:{".css":"empty"},external:["react","react-dom","next/link","next/image"],
  plugins:[{name:"template-routing",setup(builder) {
    builder.onResolve({filter:/^next\/navigation$/},()=>({path:"navigation",namespace:"stub"}));
    builder.onLoad({filter:/.*/,namespace:"stub"},()=>({contents:nav}));
  }}],
});
assert.ok(Object.keys(runtime.metafile.inputs).every(file => !file.startsWith("../")));
core("./test/setup/dom-globals.cjs");
const runtimeModule = {exports:{}};
new Function("exports","module","require",runtime.outputFiles[0].text)(runtimeModule.exports,runtimeModule,local);
const helpers = await build({entryPoints:["core/test/helpers/dom.tsx"],bundle:true,platform:"node",format:"cjs",write:false,external:["react","react-dom","jsdom"]});
const helperModule = {exports:{}};
new Function("module","require",helpers.outputFiles[0].text)(helperModule, key=>key==="jsdom"?core(key):local(key));
const {setup,click,flush,type} = helperModule.exports;
const {root,cleanup} = setup();
Object.assign(globalThis, { history:window.history, localStorage:window.localStorage, sessionStorage:window.sessionStorage, location:window.location });
globalThis.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
const {App,act,createElement,current} = runtimeModule.exports;
const text = ()=>document.body.textContent;
const field = selector => {
  const input=document.querySelector(selector);
  assert.ok(input,selector);
  return input;
};
async function tap(label) {
  const node=[...document.querySelectorAll("button")].find(b=>b.textContent.trim()===label||b.getAttribute("aria-label")===label);
  assert.ok(node,label);
  await click(node);
}
try {
  await act(async()=>root.render(createElement(App)));
  await flush();
  if(project==="ai-chat") {
    await tap("编辑项目说明");
    const input=field('[aria-label="项目说明"]');
    await act(async()=>{
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype,"value").set.call(input,"template instructions");
      input.dispatchEvent(new window.Event("input",{bubbles:true}));
    });
    await tap("保存");
    assert.ok(text().includes("template instructions"));
  } else if(project==="task-board") {
    const input=field('[placeholder="搜索项目"]');
    await type(input,"missing-project");
    assert.ok(text().includes("没有匹配的项目"));
    await type(input,"");
    await tap("打开项目 →");
    assert.match(current(),/\/projects\//);
  } else if(project==="project-template") {
    await tap("New Project");
    await tap("Add Project");
    assert.match(text(),/Project Name is required/);
    await tap("Cancel");
    assert.doesNotMatch(text(),/Project Name is required/);
  } else if(project==="micellaneous-template") {
    await tap("Folders");
    await type(field('[aria-label="Search files"]'),"nothing-found");
    assert.ok(text().includes("No folders match"));
    await tap("Add File");
    const input=field('input[type="file"]');
    Object.defineProperty(input, "files", { value: [new window.File(["sample"], "report.pdf")] });
    await act(async () => input.dispatchEvent(new window.Event("change", { bubbles: true })));
    await tap("Add to List");
    assert.ok(field('[aria-label="Delete report.pdf"]'));
  } else if(project==="ecommerce") {
    await tap("Price");
    await type(field('[placeholder="No minimum"]'),"9999999");
    await type(field('[placeholder="No maximum"]'),"1");
    await tap("Apply");
    assert.match(text(),/Min cannot exceed Max/);
    const {Order,Invoice,useRouter:router} = runtimeModule.exports;
    const href = "/templates/ecommerce/orders/302012";
    router().push(href);
    await act(async()=>root.render(createElement(App,{Content:Order})));
    await tap("View invoice");
    assert.equal(current(),href+"/invoice");
    await act(async()=>root.render(createElement(App,{Content:Invoice})));
    assert.ok(text().includes("INV302012"));
    await tap("Back to order #302012");
    assert.equal(current(),href);
  } else {
    const search = {"crm-template":"Search…",business:"搜索客户、联系人或行业","finance-template":"Search. . ."}[project];
    const input=field('[placeholder="'+search+'"]');
    const keys=()=>[...document.querySelectorAll("tr[data-row-key]")].map(row=>row.dataset.rowKey);
    const before=keys();
    assert.ok(before.length);
    await type(input,"missing-customer-example");
    assert.deepEqual(keys(),[]);
    await type(input,"");
    assert.deepEqual(keys(),before);
    if(project==="crm-template") {
      await click(field('tr[data-row-key] button[aria-label^="View "]'));
      assert.match(current(), /customers\/[^/]+$/);
    } else if(project==="finance-template") {
      await tap("Add Invoice");
      assert.match(current(), /invoices\/new$/);
    } else {
      await click(field('tr[data-row-key] td[data-col-key="actions"] button'));
      assert.match(current(), /customers\/[^/]+$/);
    }
  }
  console.log("PASS",route,manifest.files.length,"source files",manifest.assets.length,"assets");
} finally {
  await cleanup();
}
