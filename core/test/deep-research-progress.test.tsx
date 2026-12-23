import assert from "node:assert/strict";
import { act } from "react";
import { DeepResearchProgress } from "../src/components/ui/agent/deep-research-progress";
import { setup, click, press } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("DeepResearchProgress limits discovery without completing a chapter early or citing skipped sources", async () => {
  const env = setup();
  let opens = 0;
  const sources = ["first", "second", "third", "fourth"].map(id => ({
    id, title: id, sectionId: "one", skipped: id === "second",
  }));
  const render = (completed: number, discovered: number, stopped = false) => act(async () => env.root.render(
    <DeepResearchProgress completed={completed} discovered={discovered} stopped={stopped} sources={sources}
      sections={[{ id: "one", title: "Chapter", summary: "Final finding", words: 98 }]} onOpen={() => opens++} />
  ));
  try {
    await render(1, 2);
    const options = document.querySelectorAll('[role="option"]');
    assert.equal(options.length, 2);
    await press(options[0], "End");
    assert.equal(document.activeElement, options[1]);
    await render(2, 1);
    assert.equal(document.querySelectorAll('[role="option"]').length, 3);
    assert.equal(document.querySelector('[role="option"][aria-current]')?.textContent?.includes("third"), true);
    await render(2, 3, true);
    assert.equal(document.querySelector("li[aria-current]"), null);
    assert.doesNotMatch(document.body.textContent!, /Final finding/);
    await render(4, 4);
    assert.match(document.body.textContent!, /Final finding/);
    assert.match(document.body.textContent!, /引用 3字数 98/);
    await click(document.querySelector("button")!);
    assert.equal(opens, 1);
  } finally { await env.cleanup(); }
});

test("DeepResearchProgress reuses read references without finishing another chapter or including skipped material", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<DeepResearchProgress completed={2} motion="none"
      sources={[{ id: "a", title: "A", sectionId: "one" }, { id: "b", title: "B", sectionId: "one", skipped: true }, { id: "c", title: "C", sectionId: "two" }]}
      sections={[{ id: "one", title: "第一章", words: 580 }, { id: "two", title: "第二章", draftWords: 170, referenceIds: ["a", "a", "b", "c"] }]} />));
    const section = document.querySelector('ol:not([role]) li[aria-current]')!;
    assert.equal(section.querySelector('[role="img"]')?.getAttribute("title"), "A");
    assert.match(section.textContent!, /170 字/);
    assert.match(document.body.textContent!, /来源 1\/2引用 1字数 750/);
    assert.match(document.body.textContent!, /1\/2 章节/);
    assert.equal(document.querySelector("animateMotion, .forge-text-shimmer"), null);
    const option = document.querySelector('[role="option"]')!;
    await press(option, "Enter");
    assert.equal(document.getElementById(option.getAttribute("aria-describedby")!)?.getAttribute("role"), "status");
    await press(option, "Escape");
    assert.equal(option.hasAttribute("aria-describedby"), false);
  } finally { await env.cleanup(); }
});
