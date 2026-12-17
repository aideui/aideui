// Exercise the actual registry payloads against an installed consumer, outside the workspace.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const core = createRequire(path.resolve("core/package.json"));
const { build } = core("esbuild");
const host = fs.realpathSync(process.argv[2]);
assert(!host.startsWith(process.cwd() + path.sep));
const cases = {};
for (const file of fs.readdirSync("scripts/block-cases").filter(f=>f.endsWith(".mjs"))) {
  Object.assign(cases,(await import("./block-cases/"+file)).default);
}
const catalog = JSON.parse(fs.readFileSync("blocks/registry.json","utf8"));
const filter = new RegExp(process.argv[3] || ".");
assert.deepEqual(Object.keys(cases).sort(), catalog.map(x=>x.name).sort());
assert(catalog.some(x=>filter.test(x.name)), "No matching registry entries");
const consumer = createRequire(path.join(host, "package.json"));
const React = consumer("react");
const {act,createElement} = React;
core("./test/setup/dom-globals.cjs");
const {JSDOM} = core("jsdom");
const {createRoot} = consumer("react-dom/client");
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const flush = async () => { await act(async()=>{await new Promise(resolve=>setTimeout(resolve,25));}); };
async function click(node) {
  await act(async()=>{
    for(const type of ["pointerdown","mousedown","pointerup","mouseup"]) node.dispatchEvent(new window.MouseEvent(type,{bubbles:true,cancelable:true,button:0}));
    node.click();
  });
  await flush();
}
async function press(node,key) {
  await act(async()=>{node.dispatchEvent(new window.KeyboardEvent("keydown",{key,bubbles:true,cancelable:true}));});
  await flush();
}
async function type(node,value) {
  await act(async()=>{
    node.focus();
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node),"value").set.call(node,value);
    node.dispatchEvent(new window.InputEvent("input",{bubbles:true,inputType:"insertText",data:value}));
  });
  await flush();
}
for(const {name,component} of catalog.filter(x=>filter.test(x.name))){
  let root, dom;
  try {
    const item = JSON.parse(fs.readFileSync("public/r/"+name+".json","utf8"));
    const dir = path.join(host,"cases",name);
    fs.mkdirSync(path.join(dir,"components/blocks"),{recursive:true});
    assert.equal(item.files[0].target,"@components/blocks/"+name+".tsx");
    fs.writeFileSync(path.join(dir,"components/blocks",name+".tsx"),item.files[0].content);
    fs.writeFileSync(path.join(dir,"example.tsx"),item.meta.example);
    const output = await build({absWorkingDir:dir,entryPoints:["example.tsx"],alias:{"@":dir},jsx:"automatic",bundle:true,platform:"browser",format:"esm",minify:true,metafile:true,outfile:"client.js",logLevel:"silent"});
    for (const input of Object.keys(output.metafile.inputs)) {
      const resolved=path.resolve(dir,input);
      assert(resolved.startsWith(host + path.sep), "Dependency escaped consumer: " + resolved);
    }
    const outfile = path.join(dir,"block.cjs");
    await build({absWorkingDir:dir,stdin:{contents:'export {default as Example} from "./example";export { '+component+' as Block } from "./components/blocks/'+name+'";',resolveDir:dir,loader:"tsx"},alias:{"@":dir},jsx:"automatic",bundle:true,platform:"node",format:"cjs",external:["react","react-dom","next"],outfile,logLevel:"silent"});
    dom = new JSDOM('<div id="root"></div>',{url:"http://localhost/",pretendToBeVisual:true});
    const win = dom.window;
    const doc = win.document;
    Object.assign(globalThis,{window:win,self:win,document:doc,navigator:win.navigator});
    for(const key of ["Event","AbortController","AbortSignal","FormData","File","Blob","CustomEvent","localStorage","sessionStorage","location","history"]) globalThis[key]=win[key];
    win.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
    win.HTMLElement.prototype.getClientRects=()=>[{width:100,height:32}];
    win.scrollTo=win.HTMLElement.prototype.scrollTo=()=>{};
    win.HTMLElement.prototype.scrollIntoView=()=>{};
    win.Element.prototype.getAnimations=()=>[];
    const {Example,Block} = (await import(pathToFileURL(outfile))).default;
    const container=doc.getElementById("root");
    root=createRoot(container);
    async function render(C,props){
      await act(async()=>{root.render(createElement(C,props));});
      await flush();
      return container;
    }
    await render(Example,{});
    assert.ok(doc.body.textContent.trim() || doc.querySelector("input,svg,img"),"empty example");
    await act(async()=>root.render(null));
    const required = item.meta.props.find(p=>p.component===component).properties.some(p=>p.required);
    if (!required) {
      await render(Block,{});
      assert.ok(container.childElementCount || doc.querySelector('[role="dialog"]'), "empty default");
      await act(async()=>root.render(null));
    }
    await cases[name]({mount:(props={})=>render(Block,props),click,press,type,assert,doc,flush});
    console.log("PASS",name);
  } catch(error) {
    console.error("FAIL",name,error.stack);
    process.exitCode=1;
  } finally {
    if(root) await act(async()=>root.unmount());
    dom?.window.close();
  }
}
