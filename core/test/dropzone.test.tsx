import assert from "node:assert/strict";
import { act } from "react";
import { FileUpload } from "../src/components/ui/forms/file-upload";
import { setup, click } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("Dropzone previews are inert and real file drags override the count", async () => {
  const env = setup();
  const files: string[] = [];
  const render = (previewCount: number) => act(async () => env.root.render(
    <FileUpload dropzone previewCount={previewCount} onUpload={list => files.push(list[0].name)} />));
  try {
    await render(4);
    const target = document.querySelector("[data-dropzone] button")!;
    assert.match(target.textContent!, /松开以上传 4 个文件/);
    const drag = (name: string) => act(async () => {
      const event = new Event(name, { bubbles: true, cancelable: true });
      Object.defineProperty(event, "dataTransfer", { value: {
        items: [{kind: "file"}, {kind: "string"}],
        files: name === "drop" ? [new File(["x"],"月报.pdf")] : [],
      } });
      target.dispatchEvent(event);
    });
    await drag("dragover");
    assert.match(target.textContent!, /松开以上传 1 个文件/);
    await render(0);
    await drag("dragleave");
    assert.match(target.textContent!, /浏览文件/);
    assert.deepEqual(files, []);
    await drag("drop");
    assert.deepEqual(files, ["月报.pdf"]);
  } finally { await env.cleanup(); }
});

test("Dropzone clear resets rejected files and delegates list clearing to the host", async () => {
  const env = setup();
  let clears = 0;
  try {
    await act(async () => env.root.render(<FileUpload dropzone accept={["pdf"]} onUpload={() => assert.fail()} onClear={() => clears++} />));
    await act(async () => {
      const event = new Event("drop", { bubbles: true, cancelable: true });
      Object.defineProperty(event, "dataTransfer", { value: { files: [new File(["text"],"bad.txt")] } });
      document.querySelector("button")!.dispatchEvent(event);
    });
    assert.match(document.body.textContent!, /不支持此格式/);
    await click([...document.querySelectorAll("button")].find(button => button.textContent === "清空")!);
    assert.equal(clears, 1);
    assert.match(document.body.textContent!, /暂无文件/);
    assert.doesNotMatch(document.body.textContent!, /bad.txt/);
    await act(async () => env.root.render(<FileUpload previewCount={4} />));
    assert.equal(document.querySelector("[data-dropzone]"), null);
    assert.match(document.body.textContent!, /添加文件/);
  } finally { await env.cleanup(); }
});

test("Dropzone distinguishes permanent errors from retryable transfers", async () => {
  const env = setup();
  const retries: string[] = [];
  try {
    await act(async () => env.root.render(<FileUpload dropzone files={[
      { id: "a", name: "计划.xlsx", size: "2 MB", state: "error", progress: 62, errorMessage: "连接中断" },
      { id: "b", name: "展示.mp4", size: "32 MB", state: "error", retryable: false, errorMessage: "文件过大" },
    ]} onRetry={id => retries.push(id)} />));
    assert.equal(document.querySelectorAll("button[aria-label^=重试上传]").length, 1);
    assert.equal(document.querySelector("[role=progressbar]")!.getAttribute("aria-valuenow"), "62");
    await click(document.querySelector("button[aria-label^=重试上传]")!);
    assert.deepEqual(retries, ["a"]);
  } finally { await env.cleanup(); }
});

test("Dropzone completes a removal once even if the animation stalls", async () => {
  const env = setup();
  const removed: string[] = [];
  let finish!: () => void;
  const finished = new Promise<void>(resolve => { finish = resolve; });
  try {
    await act(async () => env.root.render(<FileUpload dropzone files={[
      { id: "r", name: "report.pdf", size: "3 KB", state: "error" },
    ]} onUpload={() => {}} onRemove={id => removed.push(id)} />));
    const row = document.querySelector<HTMLElement>("[data-dropzone-row]")!;
    row.animate = () => ({ finished } as unknown as Animation);
    await click(row.querySelector("button[aria-label^=移除附件]")!);
    await new Promise(resolve => setTimeout(resolve, 360));
    assert.deepEqual(removed, ["r"]);
    finish();
    await finished;
    assert.deepEqual(removed, ["r"]);
  } finally { await env.cleanup(); }
});

test("Dropzone restores focus on retry, removal and clear and announces permanent failures", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<FileUpload dropzone files={[
      { id: "a", name: "a.pdf", size: "1 MB", state: "error", errorMessage: "连接中断" },
      { id: "b", name: "b.mp4", size: "32 MB", state: "error", errorMessage: "文件过大", retryable: false },
    ]} onUpload={() => {}} onRetry={() => {}} onRemove={() => {}} onClear={() => {}} />));
    assert.equal(document.querySelectorAll('ul[aria-label="上传列表"] li').length, 2);
    assert.equal(document.querySelectorAll('[role="progressbar"]')[1].getAttribute("aria-valuetext"), "文件过大");
    const remove = document.querySelectorAll<HTMLButtonElement>("[data-remove]");
    await click(document.querySelector('[aria-label="重试上传 a.pdf"]')!);
    assert.equal(document.activeElement, remove[0]);
    await click(remove[0]);
    assert.equal(document.activeElement, remove[1]);
    await click([...document.querySelectorAll("button")].find(button => button.textContent === "清空")!);
    assert.equal(document.activeElement, document.querySelector("[data-dropzone] button"));
  } finally { await env.cleanup(); }
});
