import assert from "node:assert/strict";
import { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RunningNow } from "../src/components/ui/agent/agent-ops";
import { RecommendationCard } from "../src/components/ui/agent/recommendation-card";
import { click, setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("a fully paused queue remains reachable without inflating running counts", () => {
  const html = renderToStaticMarkup(<RunningNow tasks={[{ id: "t", title: "同步", status: "running", paused: true }]} />);
  assert.match(html, /1 个暂停/);
  assert.doesNotMatch(html, /运行中/);
});

test("compact recommendations close after selecting and support undo", async () => {
  const env = setup();
  try {
    const events: string[] = [];
    const render = (accepted: boolean) => act(async () => env.root.render(
      <RecommendationCard title="同步" body="说明" compact accepted={accepted}
        alternatives={[{ id: "full", label: "全量" }]} onSelectAlternative={id => events.push(id)}
        onAccept={() => events.push("accept")} onUndo={() => events.push("undo")} />
    ));
    await render(false);
    const details = document.querySelector("details")!;
    details.open = true;
    await click(details.querySelector("button")!);
    assert.equal(details.open, false);
    await click([...document.querySelectorAll("button")].find(b => b.textContent === "接受建议")!);
    await render(true);
    assert.equal(document.querySelector("details"), null);
    await click([...document.querySelectorAll("button")].find(b => b.textContent === "撤销")!);
    assert.deepEqual(events, ["full", "accept", "undo"]);
  } finally { await env.cleanup(); }
});
