import assert from "node:assert/strict";
import {createRequire} from "node:module";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import ts from "typescript";
import inventory from "../docs/for-agents/inventory.json" with {type:"json"};
import {act,createElement as h} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {collectFiles,publicRoute} from "../skills/aideui-skill/scripts/source-index.mjs";

const require=createRequire(path.resolve("core/package.json"));
require("./test/setup/dom-globals.cjs");
const {AppRouterContext}=require("next/dist/shared/lib/app-router-context.shared-runtime");
const {PathnameContext}=require("next/dist/shared/lib/hooks-client-context.shared-runtime");
const {createRoot}=require("react-dom/client");
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const {JSDOM}=require("jsdom");
const {build}=require("esbuild");
const pages=["components","cases"].flatMap(group=>collectFiles(process.cwd(),"src/app/"+group)
  .filter(file=>file.endsWith("/page.tsx") && publicRoute(file,group)!==null)
  .map(file=>({file,route:("/"+group+"/"+publicRoute(file,group)).replace(/\/$/,"")})));
const contents=pages.map(({file},i)=>`export {default as page${i}} from "./${file}";`).join("\n");
const out=path.resolve("core/tmp/doc-pages-"+process.pid+".cjs");
await build({stdin:{contents,resolveDir:process.cwd(),loader:"tsx"},outfile:out,bundle:true,platform:"node",format:"cjs",external:["react","react-dom","next"],jsx:"automatic",logLevel:"silent",loader:{".css":"empty"}});
const entries=require(out);
fs.unlinkSync(out);
const redirects=new Map([["/cases","/cases/button-link"],["/components","/cases/button-link"],["/components/folder","/components/file-type#folder"]]);
const snippets=new Map();
const api=(doc,id)=>Object.fromEntries([...doc.querySelectorAll("#api-"+id+" tbody tr")].map(row=>[row.cells[0].textContent,[...row.cells].slice(1).map(c=>c.textContent)]));
const click=async el=>{
  assert.ok(el);
  assert.ok(!el.disabled);
  await act(async()=>el.click());
};
function checkDocumentation(doc,route){
  const ids = {
    "/components/table": ["datatable", "fullwidthtable", "spreadsheettable"],
    "/components/button-link": ["button", "segments", "runactions"],
    "/components/pagination-stepper": ["setupform", "runpages"],
    "/components/tooltip": ["runtools"],
    "/components/tab": ["runfilters"],
    "/components/page-header": ["runpath"],
    "/components/input-field": ["alerts", "invitees", "contextnotes", "workfields", "agentfields", "modelselect", "preferences", "agentcolor", "scheduletime", "combobox", "datepicker", "daterangepicker", "numberfield", "otpcompact"],
    "/components/menu": ["contextmenu", "dropdownmenu", "filtermenu", "digest", "profilemenu"],
    "/components/modal": ["modal"],
    "/components/feedback": ["checkspin", "emptystate", "notificationstack", "recentruns"],
    "/components/other-widget": ["historylines", "hovercard", "kbd", "answerrating", "sources", "reviewcode"],
    "/components/calendar": ["fullcalendar"],
    "/components/card": ["surfacecard"],
  }[route] ?? [];
  for(const id of ids){
    const code=[...doc.querySelectorAll("#"+id+" pre code .whitespace-pre")].map(el=>el.textContent.trimEnd()).join("\n");
    assert.match(code,/export default function/);
    if (["fullcalendar", "surfacecard", "combobox", "contextmenu", "spreadsheettable", "datepicker", "daterangepicker", "modal", "dropdownmenu", "emptystate", "hovercard", "kbd", "filtermenu", "numberfield", "otpcompact", "notificationstack", "digest", "profilemenu", "answerrating", "segments", "sources", "recentruns", "setupform", "scheduletime", "runfilters", "runtools", "runpath", "preferences", "agentcolor", "reviewcode", "agentfields", "modelselect", "runactions", "runpages", "alerts", "invitees", "contextnotes", "workfields", "checkspin", "historylines"].includes(id)) {
      const source = fs.readFileSync(id === "runactions" ? "src/app/components/button-link/_run-actions.tsx" : id === "segments" ? "src/app/components/button-link/_segments.tsx" : ["checkspin", "invitees", "historylines", "emptystate", "hovercard", "kbd", "notificationstack", "recentruns", "scheduletime"].includes(id) ? "src/app/components/_admin-kit-examples.tsx" : "src/app" + route + "/page.tsx", "utf8");
      const example = code.slice(code.indexOf("export default function")).replace("export default ", "");
      assert.ok(source.includes((["segments", "runactions"].includes(id) ? "\nexport " : "\n") + example.trim() + "\n"), id + " example must match the rendered function");
    }
    snippets.set(path.resolve("core/tmp/doc-"+id+".tsx"),code);
  }
  if(route==="/components/table"){
    const data=api(doc,"datatable");
    const props=inventory.components.find(item=>item.name==="DataTable").props;
    assert.deepEqual(Object.keys(data).sort(),props.map(prop=>prop.name).sort());
    for(const prop of props){
      const [type]=data[prop.name];
      const callback=prop.type.includes("=>");
      assert.equal(type.includes("=>"),callback,prop.name);
      if(callback){
        const canonical=prop.type.replace(/\bT\b/g,"Row").replace(/^\((.*)\) \| undefined$/,"$1").replace(/; } \| undefined$/," }");
        assert.equal(type,canonical,prop.name);
      }
    }
    assert.match(data.selectedRows[2],/已弃用.*selectedRowKeys/);
    assert.match(data.locale[0],/zh.*en/);
    assert.match(api(doc,"fullwidthtable").onRowCountChange[0],/=> void/);
  }
  if(route==="/components/button-link"){
    const demos = [...doc.querySelectorAll("#styledlink a")].filter(link => !link.closest("h2,h3"));
    assert.ok(demos.length >= 5);
    for(const link of demos) assert.ok(doc.getElementById(link.hash.slice(1)), link.textContent);
    const variants=api(doc,"button").variant[0];
    for(const variant of ["primary","secondary","tertiary","hold","unstyled"])assert.ok(variants.includes("'"+variant+"'"));
    assert.ok(doc.querySelector("#button .forge-hold-trigger"));
    assert.ok([...doc.querySelectorAll("#button button")].some(button=>button.textContent==="自定义外观"));
  }
  if(route==="/components/page-header")assert.equal(doc.querySelector("#breadcrumbs-collapse a[href^='#api-']").hash,"#api-breadcrumbs");
  if(route==="/components/toolbar")assert.match(api(doc,"pagetitletoolbar").variant[2],/已弃用/);
  if(route==="/components/chart")assert.match(api(doc,"chartcard").size[2],/已废弃|已弃用/);
}
for(const [i,{route}] of pages.entries()){
  test(route,async ()=>{
    const tree=h(AppRouterContext.Provider,{value:{prefetch(){},push(){},replace(){}}},h(PathnameContext.Provider,{value:route.replace("[view]","projects")},h(entries["page"+i])));
    const render=()=>renderToStaticMarkup(tree);
    if(redirects.has(route)){
      assert.throws(render,err=>err.digest?.split(";")[2]===redirects.get(route));
      return;
    }
    const html=render();
    const dom=new JSDOM(html);
    try{
      const doc=dom.window.document;
      checkDocumentation(doc,route);
      const links=[...doc.querySelectorAll('a[href^="#api-"]')];
      const bad=links.filter(link=>doc.querySelectorAll(link.getAttribute("href")).length!==1);
      console.log(route,html.length,doc.querySelectorAll("button").length,links.length,bad.map(link=>link.hash).join(","));
      assert.ok(doc.body.textContent.trim(),route);
      assert.deepEqual(bad.map(link=>link.hash),[]);
    }finally{dom.window.close();}
    const client=new JSDOM('<div id="root"></div>',{url:"http://localhost"+route,pretendToBeVisual:true});
    globalThis.window=client.window;
    globalThis.document=window.document;
    globalThis.self=window;
    window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
    window.Element.prototype.getAnimations=()=>[];
    window.HTMLElement.prototype.scrollIntoView=()=>{};
    globalThis.IntersectionObserver=window.IntersectionObserver=class {observe(){} disconnect(){} unobserve(){}};
    const root=createRoot(document.querySelector("#root"));
    try {
      await act(async()=>root.render(tree));
      assert.ok(document.body.textContent.trim());
      const examples = {
        "/components/button-link": ["#iconbutton button", 7],
        "/components/tooltip": ["#tooltip button, #tooltipanchor button", 5],
        "/components/input-field": ["#textfield input, #textarea textarea", 15],
      }[route];
      if (examples) {
        const controls = [...document.querySelectorAll(examples[0])].filter(el => !el.textContent.trim());
        assert.ok(controls.length >= examples[1], route + " missing demo controls");
        for (const el of controls) {
          assert.ok(el.getAttribute("aria-label")?.trim() || el.labels?.length || el.getAttribute("aria-labelledby"),
            route + " unnamed control " + el.outerHTML.slice(0, 140));
        }
      }
      const toggle=[...document.querySelectorAll("button")].find(b=>b.textContent==="展开代码");
      if(toggle){
        const code = document.getElementById(toggle.getAttribute("aria-controls"));
        assert.equal(code?.tagName, "PRE", route);
        assert.ok(code.parentElement.classList.contains("motion-reduce:transition-none"));
        assert.equal(toggle.getAttribute("aria-expanded"), "false");
        toggle.focus();
        await click(toggle);
        assert.equal(toggle.getAttribute("aria-expanded"), "true");
        assert.equal(document.activeElement, toggle);
        assert.equal(toggle.textContent,"收起代码");
        await click(toggle);
        assert.equal(toggle.textContent,"展开代码");
        assert.equal(toggle.getAttribute("aria-expanded"), "false");
        assert.equal(document.activeElement, toggle);
      }
      if(route==="/components/button-link"){
        const button=document.querySelector("#button .forge-hold-trigger");
        const key=event=>button.dispatchEvent(new window.KeyboardEvent(event,{key:"Enter",bubbles:true}));
        await act(async()=>key("keydown"));
        assert.ok(button.parentElement.hasAttribute("data-holding"));
        await act(async()=>key("keyup"));
        assert.ok(!button.parentElement.hasAttribute("data-holding"));
      }
      if(route==="/components/page-header"){
        const button=document.querySelector('#breadcrumbs-collapse button[aria-label="显示更多路径"]');
        await click(button);
        assert.equal(button.getAttribute("aria-expanded"),"true");
        await click(button);
      }
      if (route==="/components/table") {
        for(const id of ["datatable","fullwidthtable"]){
          const demo=document.getElementById(id);
          const control=label=>demo.querySelector('[aria-label="'+label+'"]');
          await click(control("选择第 1 行"));
          assert.equal(control("选择第 1 行").getAttribute("aria-checked"),"true");
          await click(control("下一页"));
          assert.equal(control("选择第 1 行").getAttribute("aria-checked"),"false");
          assert.ok(control("下一页").disabled);
          await click(control("按订单号排序"));
          assert.ok(control("上一页").disabled);
          await click(control("下一页"));
          assert.equal(control("选择第 1 行").getAttribute("aria-checked"),"true");
          if(id==="fullwidthtable"){
            const select=demo.querySelector("select");
            await act(async()=>{
              select.value="3";
              select.dispatchEvent(new window.Event("change",{bubbles:true}));
            });
            assert.equal(select.value,"3");
            assert.ok(control("选择第 3 行"));
            assert.equal(control("选择第 3 行").getAttribute("aria-checked"),"true");
          }
        }
      }
    } finally {
      await act(async()=>root.unmount());
      client.window.close();
    }
  });
}

test("the displayed interactive examples compile as separate consumer modules",()=>{
  assert.equal(snippets.size,43);
  const options={strict:true,noEmit:true,skipLibCheck:true,types:[],jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler};
  const host=ts.createCompilerHost(options);
  const read=host.readFile;
  host.readFile=file=>snippets.get(file)??read(file);
  const program=ts.createProgram([...snippets.keys()],options,host);
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(e=>ts.flattenDiagnosticMessageText(e.messageText," ")),[]);
});
